import React from 'react';
import {FlatList, Pressable} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import Search from '../src/screens/Search';
import {searchOMDB} from '../src/lib/services/omdb';
import {fetchIMDbSuggestions} from '../src/lib/services/imdbSuggestions';
import {MMKV} from '../src/lib/Mmkv';

const mockNavigate = jest.fn();
let mockIsTV = false;
jest.mock('nativewind/jsx-runtime', () => require('react/jsx-runtime'));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({navigate: mockNavigate, getParent: () => undefined}),
}));
jest.mock('react-native', () => ({
  View: 'View',
  Image: 'Image',
  ScrollView: 'ScrollView',
  FlatList: 'TitleMatches',
  Keyboard: {dismiss: jest.fn()},
  Pressable: 'Pressable',
  findNodeHandle: (node: {tag: number}) => node.tag,
  StyleSheet: {create: (styles: unknown) => styles, hairlineWidth: 1},
}));
jest.mock('../src/lib/tv', () => ({
  get isTV() {
    return mockIsTV;
  },
}));
jest.mock('../src/components/tv', () => ({
  TVFocusGuide: 'Guide',
  TVFocusable: 'Focus',
}));
jest.mock('../src/components/ui/AppIcon', () => 'Icon');
jest.mock('../src/components/ui/IconButton', () => 'IconButton');
jest.mock('../src/components/ui/CinemaGlass', () => 'Glass');
jest.mock('../src/components/ui/ScreenSafeArea', () => 'Screen');
jest.mock('../src/components/ui/Text', () => 'Text');
jest.mock('../src/components/motion/StateAccentMotion', () => 'AccentMotion');
jest.mock('../src/components/search/GlassSearchField', () => 'SearchField');
jest.mock('../src/components/search/SearchDiscoveryGrid', () =>
  ({fallback}: any) => require('react').createElement('DiscoveryGrid', {}, fallback),
);
jest.mock('../src/components/search/SearchSuggestions', () => 'Suggestions');
jest.mock('../src/components/search/SearchHistory', () => 'History');
jest.mock('../src/components/navigation/FloatingTabBarInsetContext', () => ({
  useFloatingTabBarInset: () => 0,
}));
jest.mock('../src/lib/services/omdb', () => ({searchOMDB: jest.fn()}));
jest.mock('../src/lib/services/imdbSuggestions', () => ({
  fetchIMDbSuggestions: jest.fn(),
}));
jest.mock('../src/lib/Mmkv', () => ({
  MMKV: {getArray: jest.fn(() => ['Saved']), setArray: jest.fn()},
}));
jest.mock('../src/lib/utils/helpers', () => ({
  sanitizeSearchQuery: (title: string) => title.trim(),
}));
jest.mock('../src/lib/hooks/useAppReducedMotion', () => ({
  useAppReducedMotion: () => true,
}));
jest.mock('../src/theme/M3PaletteContext', () => ({
  useM3Colors: () => ({background: '#181825'}),
}));
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: {View: 'AnimatedView'},
  FadeInDown: {duration: jest.fn()},
}));

const rows = [
  {Type: 'movie', Title: 'Glass', imdbID: '1'},
  {Type: 'series', Title: 'Glass House', imdbID: '2'},
  {Type: 'episode', Title: 'Glassy', imdbID: '3'},
  {Title: 'Glass Unknown', imdbID: '4'},
  {Type: 'unrecognized', Title: 'Glass Other', imdbID: '5'},
];
const useOMDb = jest.mocked(searchOMDB);
const useIMDb = jest.mocked(fetchIMDbSuggestions);
const field = (tree: renderer.ReactTestRenderer) =>
  tree.root.findByType('SearchField' as any).props;
const findChip = (tree: renderer.ReactTestRenderer, label: string) =>
  tree.root
    .findAllByType(Pressable)
    .find(chip => chip.props.accessibilityLabel === label);
const chip = (tree: renderer.ReactTestRenderer, label: string) =>
  findChip(tree, `Filter title matches: ${label}`)!;
const titles = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findByType(FlatList)
    .props.data.map((item: (typeof rows)[number]) => item.Title);
const enter = async (tree: renderer.ReactTestRenderer, query: string) => {
  act(() => field(tree).onChangeText(query));
  await act(async () => {
    jest.advanceTimersByTime(300);
  });
};
let tree: renderer.ReactTestRenderer;
beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  useOMDb.mockResolvedValue(rows as any);
  useIMDb.mockResolvedValue([]);
});
afterEach(() => {
  if (tree) act(() => tree.unmount());
  jest.useRealTimers();
  mockIsTV = false;
});

it('filters title results using only explicit types and preserves unknown matches under All', async () => {
  act(() => {
    tree = renderer.create(<Search />);
  });
  await enter(tree, 'Glass');
  expect(chip(tree, 'All').props.accessibilityState.selected).toBe(true);
  expect(titles(tree)).toEqual(rows.map(row => row.Title));
  act(() => chip(tree, 'TV Shows').props.onPress());
  expect(chip(tree, 'TV Shows').props.accessibilityState.selected).toBe(true);
  expect(titles(tree)).toEqual(['Glass House']);
  act(() => chip(tree, 'Episodes').props.onPress());
  expect(titles(tree)).toEqual(['Glassy']);
  act(() => chip(tree, 'All').props.onPress());
  expect(titles(tree)).toEqual(rows.map(row => row.Title));
  expect(field(tree).value).toBe('Glass');
  expect(MMKV.setArray).not.toHaveBeenCalled();
  expect(useOMDb).toHaveBeenCalledTimes(1);
  expect(useIMDb).toHaveBeenCalledTimes(1);
});

it('keeps IMDb suggestions separate and submits an untouched provider search query', async () => {
  useIMDb.mockResolvedValue([{title: 'The Glass', type: 'movie'}]);
  act(() => {
    tree = renderer.create(<Search />);
  });
  await enter(tree, 'Glass');
  expect(tree.root.findByType('Suggestions' as any).props.suggestions).toEqual([
    {title: 'The Glass', type: 'movie'},
  ]);
  act(() => chip(tree, 'Movies').props.onPress());
  expect(titles(tree)).toEqual(['Glass']);
  const suggestions = findChip(tree, 'Show suggestions')!;
  act(() => suggestions.props.onPress());
  expect(tree.root.findAllByType('Suggestions' as any)).toHaveLength(1);
  act(() => chip(tree, 'Movies').props.onPress());
  act(() => field(tree).onSubmit('Glass'));
  expect(mockNavigate).toHaveBeenCalledWith('SearchResults', {filter: 'Glass'});
  expect(MMKV.setArray).toHaveBeenCalledWith('searchHistory', [
    'Glass',
    'Saved',
  ]);
  expect(chip(tree, 'All').props.accessibilityState.selected).toBe(true);
});

it('resets filtering on a new query and clear, and never offers a category for unknown-only metadata', async () => {
  useOMDb
    .mockResolvedValueOnce(rows as any)
    .mockResolvedValueOnce([rows[3]] as any);
  act(() => {
    tree = renderer.create(<Search />);
  });
  await enter(tree, 'Glass');
  act(() => chip(tree, 'Movies').props.onPress());
  act(() => field(tree).onChangeText('Other'));
  expect(chip(tree, 'Movies')).toBeUndefined();
  await act(async () => {
    jest.advanceTimersByTime(300);
  });
  expect(chip(tree, 'All')).toBeUndefined();
  expect(titles(tree)).toEqual(['Glass Unknown']);
  act(() => field(tree).onClear());
  expect(field(tree).value).toBe('');
  expect(tree.root.findByType('History' as any).props.history).toEqual([
    'Saved',
  ]);
});

it('links the first category to the TV input and keeps the selected state accessible, without animation', async () => {
  mockIsTV = true;
  act(() => {
    tree = renderer.create(<Search />, {createNodeMock: () => ({tag: 42})});
  });
  await enter(tree, 'Glass');
  act(() => field(tree).onNodeHandle(24));
  expect(chip(tree, 'All').props.nextFocusUp).toBe(24);
  expect(chip(tree, 'All').props.focusable).toBe(true);
  act(() => chip(tree, 'All').props.onLayout());
  expect(field(tree).nextFocusDown).toBe(42);
  act(() => chip(tree, 'Movies').props.onPress());
  expect(chip(tree, 'Movies').props.accessibilityState.selected).toBe(true);
  expect(titles(tree)).toEqual(['Glass']);
});

it('centers fresh Search and keeps its accent static when the field is focused', () => {
  jest.mocked(MMKV.getArray).mockReturnValueOnce([]);
  act(() => {tree = renderer.create(<Search />);});
  const accent = () => tree.root.findByType('AccentMotion' as any).props;
  const viewport = () => tree.root.findByProps({testID: 'centered-state-viewport'}).props;
  expect(accent()).toMatchObject({accent: 'search', enabled: true, compact: false});
  expect(viewport().contentContainerStyle[0]).toMatchObject({
    flexGrow: 1, alignItems: 'center', justifyContent: 'center',
  });
  act(() => field(tree).onFocusChange(true));
  expect(accent()).toMatchObject({enabled: false, compact: true});
});


it('shows the separate poster discovery only while mobile Search is idle', () => {
  act(() => {tree = renderer.create(<Search />);});
  expect(tree.root.findByType('DiscoveryGrid' as any)).toBeDefined();
  expect(field(tree).presentation).toBe('apple');
  act(() => field(tree).onFocusChange(true));
  expect(tree.root.findAllByType('DiscoveryGrid' as any)).toHaveLength(0);
  expect(tree.root.findByType('History' as any)).toBeDefined();
});
