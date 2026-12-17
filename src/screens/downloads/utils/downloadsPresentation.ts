import {mainStorage} from '../../../lib/storage/StorageService';
import type {DownloadedMediaGroup} from '../../../lib/downloadLibrary';
import type {LocalTitle} from '../../../lib/localContent/model';

export type DownloadsLayout = 'list' | 'grid';
const LAYOUT_KEY = 'downloadsLibraryLayout';

export function getDownloadsLayout(isTV: boolean): DownloadsLayout {
  const stored = mainStorage.getString(LAYOUT_KEY);
  return stored === 'list' || stored === 'grid' ? stored : isTV ? 'grid' : 'list';
}

export function saveDownloadsLayout(layout: DownloadsLayout) {
  mainStorage.setString(LAYOUT_KEY, layout);
}

const countLabel = (count: number, label: string) =>
  count === 1 ? `1 ${label}` : `${count} ${label}s`;

export function downloadedCaption(group: DownloadedMediaGroup): string {
  const {items} = group;
  if (!items.length) return '';
  if (items.every(item => item.type === 'series')) {
    const identities = items.map(item => {
      // Don't call multiple saved qualities multiple episodes. If the provider
      // hasn't identified an episode, fall back to an accurate file count.
      const episode = item.episodeIndex ?? item.episodeName?.trim().toLowerCase();
      return episode || episode === 0 ? JSON.stringify([item.seasonTitle?.trim().toLowerCase() ?? '', episode]) : null;
    });
    if (identities.every(id => id !== null)) {
      return countLabel(new Set(identities).size, 'episode');
    }
  }
  if (items.length === 1 && items[0].type === 'movie') {
    return items[0].quality?.trim()
      ? `Movie · ${items[0].quality.trim()}`
      : 'Movie';
  }
  return countLabel(items.length, 'file');
}

export function localCaption(title: LocalTitle): string {
  const {metadata, episodes} = title;
  if (metadata?.type === 'movie') {
    return [metadata.year, metadata.runtime].filter(Boolean).join(' · ') || 'Local movie';
  }
  if (!episodes.length) return 'Local folder';
  const isSeries = metadata?.type === 'series' || episodes.every(item => item.episode !== undefined);
  if (isSeries && episodes.every(item => item.episode !== undefined)) {
    const distinct = new Set(episodes.map(item => JSON.stringify([item.season ?? item.folder, item.episode])));
    return countLabel(distinct.size, 'episode');
  }
  return episodes.length === 1 ? 'Local video' : countLabel(episodes.length, 'file');
}
