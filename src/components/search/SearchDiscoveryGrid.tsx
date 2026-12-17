import React, {useCallback} from 'react';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useQuery, useQueryClient} from '@tanstack/react-query';
import type {SearchStackParamList} from '../../App';
import {useBrowsingProvider, useVisibleInstalledProviders} from '../../lib/hooks/useVisibleProviders';
import type {HomePageData} from '../../lib/getHomepagedata';
import {toSearchGrid, type SearchGridItem} from '../../lib/search/searchGridData';
import SearchPosterGrid from './SearchPosterGrid';

const LIMIT = 36;
const EMPTY: SearchGridItem[] = [];
export default function SearchDiscoveryGrid({fallback, bottom}: {fallback: React.ReactElement; bottom: number}) {
  const provider = useBrowsingProvider();
  const installed = useVisibleInstalledProviders();
  const navigation = useNavigation<NativeStackNavigationProp<SearchStackParamList>>();
  const client = useQueryClient();
  const scope = [provider.source?.author || '', provider.source?.url || '', provider.value, provider.version];
  const cached = client.getQueryData<HomePageData[]>(['homePageData', ...scope]);
  const fromHome = toSearchGrid((Array.isArray(cached) ? cached : []).map(row => ({
    Posts: Array.isArray(row?.Posts) ? row.Posts : [], providerValue: provider.value, name: provider.display_name,
  })), true).slice(0, LIMIT);
  const ready = installed.some(candidate => candidate.value === provider.value);
  const {data = EMPTY} = useQuery({
    queryKey: ['search-discovery-art', ...scope],
    enabled: ready && !fromHome.length,
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: async ({signal}) => {
      const {providerManager} = require('../../lib/services/ProviderManager') as typeof import('../../lib/services/ProviderManager');
      const shelves = await providerManager.getCatalog({providerValue: provider.value, signal});
      const found: SearchGridItem[] = [];
      const seen = new Set<string>();
      // Use exact provider tokens for a small browse preview, not unbounded
      // metadata fan-out or an invented "trending" source.
      for (const shelf of (Array.isArray(shelves) ? shelves : []).slice(0, 3)) {
        if (signal.aborted) break;
        if (typeof shelf?.filter !== 'string') continue;
        const posts = await providerManager.getPosts({filter: shelf.filter, providerValue: provider.value, page: 1, signal}).catch(() => []);
        for (const item of toSearchGrid([{Posts: posts, providerValue: provider.value, name: provider.display_name}], true)) {
          if (seen.has(item.key)) continue;
          seen.add(item.key); found.push(item);
          if (found.length >= LIMIT) return found;
        }
        if (found.length >= 12) break;
      }
      return found;
    },
  });
  const choose = useCallback(({post, provider: source}: SearchGridItem) => {
    navigation.navigate('Info', {link: post.link, provider: source, poster: post.image});
  }, [navigation]);
  const items = ready ? fromHome.length ? fromHome : data : EMPTY;
  return items.length ? <SearchPosterGrid items={items} artOnly onChoose={choose} bottom={bottom} /> : fallback;
}
