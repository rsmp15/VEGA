import React from 'react';
import {FlatList} from 'react-native';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import renderer, {act} from 'react-test-renderer';
import SearchDiscoveryGrid from '../src/components/search/SearchDiscoveryGrid';
import ProviderFilterGrid from '../src/components/search/ProviderFilterGrid';
import {collectGridOptions, toSearchGrid} from '../src/lib/search/searchGridData';
import {providerManager} from '../src/lib/services/ProviderManager';

jest.mock('nativewind/jsx-runtime', () => require('react/jsx-runtime'));
jest.mock('react-native', () => {
  const native = jest.requireActual('react-native');
  Object.defineProperty(native, 'Pressable', {value: 'TestPressable'});
  return native;
});
const mockNavigate = jest.fn();
const mockProvider = {value: 'a', display_name: 'First', version: '1', source: {author: 'origin', url: 'manifest'}};
jest.mock('@react-navigation/native', () => ({useNavigation: () => ({navigate: mockNavigate})}));
jest.mock('../src/lib/hooks/useVisibleProviders', () => ({
  useBrowsingProvider: () => mockProvider, useVisibleInstalledProviders: () => [mockProvider],
}));
jest.mock('../src/lib/services/ProviderManager', () => ({providerManager: {getCatalog: jest.fn(), getPosts: jest.fn()}}));
jest.mock('../src/components/ui/AppIcon', () => 'Glyph');
jest.mock('../src/components/ui/Text', () => require('react-native').Text);
jest.mock('../src/components/search/GlassSearchField', () => 'SearchField');

const fixture = [
  {providerValue: 'a', name: 'First', Posts: [
    {title: 'Zed title', link: '/z', image: 'https://example.test/z', type: 'movie', genres: ['Drama'], audioLanguages: ['Hindi'], releaseYear: 2025, previewVideo:'https://example.test/preview.mp4'},
    {title: 'Missing details', link: '/no', image: ''},
  ]},
  {providerValue: 'b', name: 'Second', Posts: [
    {title: 'A title', link: '/a', image: 'https://example.test/a', type: 'series', tag: 'English Sub', releaseYear: 2022},
  ]},
];
const flush = async () => act(async () => {await new Promise(resolve => setTimeout(resolve, 25));});
let tree: renderer.ReactTestRenderer;
function press(label: string) {
  const target = tree.root.findAllByType('TestPressable' as never).find(button => button.props.accessibilityLabel === label);
  expect(target).toBeDefined();
  act(() => target?.props.onPress());
}
function titles() {
  return tree.root.findByType(FlatList).props.data.map((item: any) => item.post.title);
}
afterEach(() => {
  act(() => tree?.unmount());
  jest.clearAllMocks();
});

it('renders a caption-free three-column discovery grid from real records and preserves provider navigation', async () => {
  const client = new QueryClient({defaultOptions: {queries: {gcTime: Infinity}}});
  client.setQueryData(['homePageData', 'origin', 'manifest', 'a', '1'], [
    {Posts: fixture[0].Posts},
  ]);
  act(() => {tree = renderer.create(
    <QueryClientProvider client={client}><SearchDiscoveryGrid bottom={16} fallback={<></>} /></QueryClientProvider>,
  );});
  const grid = tree.root.findByType(FlatList);
  expect(grid.props.testID).toBe('search-discovery-grid');
  expect(grid.props.numColumns).toBe(3);
  expect(titles()).toEqual(['Zed title']);
  expect(providerManager.getCatalog).not.toHaveBeenCalled();
  press('Zed title');
  expect(mockNavigate).toHaveBeenCalledWith('Info', {link: '/z', provider: 'a', poster: 'https://example.test/z'});
});

it('uses exact provider tokens if discovery has no cached artwork', async () => {
  const client = new QueryClient({defaultOptions: {queries: {gcTime: Infinity}}});
  jest.mocked(providerManager.getCatalog).mockResolvedValue([{title: 'Recently added', filter: '/fresh?sort=recent'}]);
  jest.mocked(providerManager.getPosts).mockResolvedValue(fixture[0].Posts);
  act(() => {tree = renderer.create(
    <QueryClientProvider client={client}><SearchDiscoveryGrid bottom={16} fallback={<></>} /></QueryClientProvider>,
  );});
  await flush();
  expect(providerManager.getPosts).toHaveBeenCalledWith(expect.objectContaining({
    filter:'/fresh?sort=recent', providerValue:'a', page:1,
  }));
  expect(titles()).toEqual(['Zed title']);
});

it('filters loaded titles by real type, source and optional metadata and restores all', () => {
  const choose = jest.fn(); const source = jest.fn();
  const onPreview = jest.fn(() => 1); const onRelease = jest.fn();
  act(() => {tree = renderer.create(
    <ProviderFilterGrid groups={fixture} editQuery="title" setEditQuery={jest.fn()}
      onSubmit={jest.fn()} onBack={jest.fn()} onChoose={choose} onOpenSource={source}
      tail={<></>} bottom={16} scrollEnabled onPreview={onPreview} onRelease={onRelease} />,
  );});
  expect(tree.root.findByType(FlatList).props.numColumns).toBe(3);
  expect(titles()).toEqual(['Zed title','Missing details','A title']);
  const poster = tree.root.findAllByType('TestPressable' as never).find(node => node.props.accessibilityLabel === 'Zed title');
  act(() => poster!.props.onLongPress());
  expect(onPreview).toHaveBeenCalledWith(expect.objectContaining({provider:'a'}), expect.objectContaining({url:'https://example.test/preview.mp4'}));
  act(() => poster!.props.onPressOut());
  expect(onRelease).toHaveBeenCalledWith(1);
  press('Filter Type: Movies');
  expect(titles()).toEqual(['Zed title']);
  press('Clear result filters');
  press('Filter Source: Second');
  expect(titles()).toEqual(['A title']);
  press('Clear result filters');
  press('More filters');
  expect(tree.root.findAllByProps({accessibilityLabel:'Filter Audio language: English Sub'})).toHaveLength(0);
  expect(tree.root.findAllByProps({testID:'search-facet-region'})).toHaveLength(0);
  press('Filter Audio language: Hindi');
  expect(titles()).toEqual(['Zed title']);
  press('Clear result filters');
  press('Sort results'); press('Sort: Title A–Z');
  expect(titles()).toEqual(['A title','Missing details','Zed title']);
  press('A title');
  expect(choose).toHaveBeenCalledWith(expect.objectContaining({provider:'b'}));
  press('Browse all results from Second');
  expect(source).toHaveBeenCalledWith('b');
});


it('does not expose fake facets or break on malformed provider metadata', () => {
  const items = toSearchGrid([
    {providerValue:'a', name:'First', Posts: {} as any},
    {providerValue:'b', name:'Second', Posts: [{title:'Odd title', link:'id', image:'',
      type:'__proto__', releaseYear:{toString:undefined}, genres:[null, {}, 7], tag:'Hindi Sub'} as any]},
  ]);
  expect(items).toHaveLength(1);
  const options = collectGridOptions(items);
  expect(options.type.size + options.genre.size + options.year.size + options.language.size).toBe(0);
  expect([...options.source.values()]).toEqual(['b']);
});
