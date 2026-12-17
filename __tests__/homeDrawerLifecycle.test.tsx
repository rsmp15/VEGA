import React from 'react';
import {Dimensions, Platform} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import Home from '../src/screens/home/Home';
import type {Catalog} from '../src/lib/providers/types';

let mockShowContinueWatching = false;
let mockGlassEnabled = false;
let mockInstalledProviders = [{}];
let mockProvider = {value: 'test', display_name: 'Test'};
let mockCatalog: Catalog[] = [];
let mockHomeData: any[] = [];
const mockGetGenres = jest.fn();
jest.mock('../src/lib/services/ProviderManager', () => ({
  providerManager: {getGenres: (...args: unknown[]) => mockGetGenres(...args)},
}));
jest.mock('../src/components/ui/AppIcon', () => 'AppIcon');
jest.mock('react-native', () => {
  const rn = jest.requireActual('react-native');
  Object.defineProperty(rn, 'Pressable', {value: 'CategoryPressable'});
  return rn;
});

jest.mock('@react-navigation/native', () => ({useIsFocused: () => true, useFocusEffect: jest.fn()}));
jest.mock('../src/lib/zustand/contentStore', () => ({__esModule: true, default: (select: any) => select({provider: mockProvider, installedProviders: mockInstalledProviders})}));
jest.mock('../src/lib/zustand/herostore', () => ({__esModule: true, default: (select: any) => select({setHeroes: jest.fn()})}));
jest.mock('../src/lib/zustand/navigationPreferencesStore', () => ({__esModule: true, default: (select: any) => select({showContinueWatching: mockShowContinueWatching, glassTabBar: mockGlassEnabled})}));
jest.mock('../src/lib/hooks/useHomePageData', () => ({useHomePageData: () => ({data: mockHomeData, catalog: mockCatalog, isLoading: false}), getRandomHeroPosts: () => [], clearHeroCache: jest.fn()}));
jest.mock('../src/lib/hooks/useStagedHomeRows', () => ({useStagedHomeRows: (rows: any) => ({rows})}));
jest.mock('../src/lib/storage', () => ({mainStorage: {getBool: () => false}}));
jest.mock('../src/lib/sync/syncService', () => ({syncFromSharedFolder: jest.fn(), syncFromSharedFolderIfDue: jest.fn()}));
jest.mock('../src/theme/M3PaletteContext', () => ({useM3Colors: () => ({})}));
jest.mock('../src/lib/tv/constants', () => ({isTV: false}));
jest.mock('react-native-drawer-layout', () => ({Drawer: 'Drawer'}));
jest.mock('react-native-gesture-handler', () => ({GestureHandlerRootView: require('react-native').View}));
jest.mock('@shopify/flash-list', () => ({FlashList: (props: any) => require('react').createElement('List', props, props.ListHeaderComponent)}));
jest.mock('react-native-linear-gradient', () => 'LinearGradient');
jest.mock('../src/components/ui/SoftTopBlur', () => 'SoftTopBlur');
jest.mock('../src/components/HomeProviderSearch', () => 'HomeProviderSearch');
jest.mock('react-native-safe-area-context', () => ({useSafeAreaInsets: () => ({top: 0, right: 0, bottom: 0, left: 0})}));
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: {View: require('react-native').View},
  useSharedValue: (v: number) => ({value: v}),
  useAnimatedStyle: () => ({}),
}));
jest.mock('../src/lib/zustand/titlePreviewStore', () => ({
  __esModule: true,
  default: (select: (state: object) => unknown) => select({activePreview: null}),
}));
jest.mock('../src/components/Hero', () => ({__esModule: true, default: 'Hero', HeroTopButton: 'HeroTopButton', HeroWordmark: 'HeroWordmark'}));
jest.mock('../src/components/Slider', () => 'Slider');
jest.mock('../src/components/ProviderDrawer', () => 'ProviderDrawer');
jest.mock('../src/components/ContinueWatching', () => 'ContinueWatching');
jest.mock('../src/components/ui/StatusBarScrim', () => 'Scrim');
jest.mock('../src/components/ui/Text', () => require('react-native').Text);
jest.mock('../src/components/Touturial', () => 'Tutorial');
jest.mock('../src/components/ErrorBoundary', () => ({QueryErrorBoundary: ({children}: any) => children}));
jest.mock('expo-status-bar', () => ({StatusBar: 'StatusBar'}));

it('keeps hero controls paused through closing and enables reopening after completion', () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {tree = renderer.create(<Home {...({} as any)} />);});
  const hero = () => tree.root.findByType('Hero');
  const drawer = () => tree.root.findByType('Drawer');
  act(() => hero().props.onOpenDrawer());
  expect(drawer().props.open).toBe(true);
  expect(hero().props.isDrawerOpen).toBe(true);
  act(() => drawer().props.onClose());
  expect(drawer().props.open).toBe(false);
  expect(hero().props.isDrawerOpen).toBe(true);
  act(() => drawer().props.onTransitionEnd(true));
  expect(hero().props.isDrawerOpen).toBe(false);
  expect(drawer().props.open).toBe(false);
  act(() => hero().props.onOpenDrawer());
  expect(drawer().props.open).toBe(true);
  act(() => tree.unmount());
});

it('opts both Home shelves into full artwork and titles without changing their routes', () => {
  mockShowContinueWatching = true;
  let tree!: renderer.ReactTestRenderer;
  act(() => {tree = renderer.create(<Home {...({} as any)} />);});
  expect(tree.root.findByType('ContinueWatching').props.fullArtworkAndTitles).toBe(true);
  const item = {key: 'movies', title: 'Movies', filter: 'movies', posts: [], isLoading: false};
  const shelf = tree.root.findByType('List').props.renderItem({item});
  expect(shelf.props.fullArtworkAndTitles).toBe(true);
  expect(shelf.props.enableHoldPreview).toBe(true);
  expect(shelf.props.filter).toBe('movies');
  expect(shelf.props.providerValue).toBe('test');
  act(() => tree.unmount());
  mockShowContinueWatching = false;
});


function button(tree: renderer.ReactTestRenderer, label: string) {
  return tree.root.findAllByType('CategoryPressable' as never)
    .find(item => item.props.accessibilityLabel === label);
}

async function flushQuery() {
  await act(async () => {await new Promise(resolve => setTimeout(resolve, 25));});
}

describe('Home browse categories', () => {
  let tree: renderer.ReactTestRenderer;
  let client: QueryClient;
  const navigate = jest.fn();
  const screen = () => (
    <QueryClientProvider client={client}>
      <Home {...({navigation: {navigate}} as any)} />
    </QueryClientProvider>
  );

  beforeEach(() => {
    client = new QueryClient({defaultOptions: {queries: {gcTime: Infinity}}});
    mockProvider = {value: 'movies-src', display_name: 'Movies source'};
    mockCatalog = [{title: 'New arrivals', filter: ''}, {title: 'Popular', filter: 'popular'}];
    mockGetGenres.mockReset();
    navigate.mockReset();
  });

  afterEach(() => {
    act(() => tree.unmount());
    client.clear();
    mockProvider = {value: 'test', display_name: 'Test'};
    mockCatalog = [];
  });

  it('requests genres only when opened, then routes genre and existing shelf to the exact provider and filter', async () => {
    mockGetGenres.mockResolvedValue([
      {title: 'Science fiction', filter: '/genres/scifi?sort=oldest'},
      {title: 'Thrillers', filter: '/genres/thriller'},
      {title: 'Redundant genre', filter: 'popular'},
      {title: 'Bad filter', filter: null},
      null,
    ]);
    act(() => {tree = renderer.create(screen());});
    expect(mockGetGenres).not.toHaveBeenCalled();
    expect(button(tree, 'Browse by category')?.props.accessibilityState).toEqual({expanded: false});
    expect(button(tree, 'Popular')).toBeDefined();
    act(() => button(tree, 'New arrivals')!.props.onPress());
    expect(navigate).toHaveBeenLastCalledWith('ScrollList', {
      title: 'New arrivals', filter: '', providerValue: 'movies-src', isSearch: false,
    });

    act(() => button(tree, 'Browse by category')!.props.onPress());
    expect(button(tree, 'Popular')).toBeDefined();
    await flushQuery();
    expect(mockGetGenres).toHaveBeenCalledWith({
      providerValue: 'movies-src', signal: expect.anything(),
    });
    const labels = tree.root.findAllByType('CategoryPressable' as never).map(item => item.props.accessibilityLabel);
    expect(labels.filter(label => ['Science fiction', 'Thrillers', 'New arrivals', 'Popular'].includes(label)))
      .toEqual(['New arrivals', 'Popular', 'Science fiction', 'Thrillers']);
    expect(button(tree, 'Redundant genre')).toBeUndefined();
    expect(button(tree, 'Bad filter')).toBeUndefined();
    expect(button(tree, 'Science fiction')?.props.focusable).toBe(true);
    act(() => button(tree, 'Science fiction')!.props.onPress());
    expect(navigate).toHaveBeenLastCalledWith('ScrollList', {
      title: 'Science fiction',
      filter: '/genres/scifi?sort=oldest',
      providerValue: 'movies-src',
      isSearch: false,
    });
    act(() => button(tree, 'New arrivals')!.props.onPress());
    expect(navigate).toHaveBeenLastCalledWith('ScrollList', {
      title: 'New arrivals', filter: '', providerValue: 'movies-src', isSearch: false,
    });
  });

  it('retains shelf shortcuts if genres fail and retries without guessing any categories', async () => {
    mockGetGenres.mockRejectedValueOnce(new Error('unavailable')).mockResolvedValueOnce([]);
    act(() => {tree = renderer.create(screen());});
    act(() => button(tree, 'Browse by category')!.props.onPress());
    await flushQuery();
    expect(button(tree, 'Popular')).toBeDefined();
    act(() => button(tree, 'Retry genres')!.props.onPress());
    await flushQuery();
    expect(mockGetGenres).toHaveBeenCalledTimes(2);
    expect(button(tree, 'Retry genres')).toBeUndefined();
    expect(button(tree, 'Popular')).toBeDefined();
  });

  it('cancels the old provider request and resets the browse panel on provider switch', async () => {
    let oldSignal: AbortSignal | undefined;
    let completeOld: (value: Catalog[]) => void = () => {};
    mockGetGenres.mockImplementationOnce(({signal}) => {
      oldSignal = signal;
      return new Promise(resolve => {completeOld = resolve;});
    }).mockResolvedValueOnce([{title: 'New source genre', filter: 'new-source-genre'}]);
    act(() => {tree = renderer.create(screen());});
    act(() => button(tree, 'Browse by category')!.props.onPress());
    await flushQuery();
    expect(oldSignal?.aborted).toBe(false);

    mockProvider = {value: 'second-src', display_name: 'Second source'};
    mockCatalog = [{title: 'New source shelf', filter: 'new-source-shelf'}];
    act(() => tree.update(screen()));
    expect(oldSignal?.aborted).toBe(true);
    expect(button(tree, 'New source shelf')).toBeDefined();
    expect(button(tree, 'Browse by category')?.props.accessibilityState).toEqual({expanded: false});

    act(() => button(tree, 'Browse by category')!.props.onPress());
    completeOld([{title: 'Stale genre', filter: 'old'}]);
    await flushQuery();
    expect(button(tree, 'Stale genre')).toBeUndefined();
    expect(button(tree, 'New source genre')).toBeDefined();
    act(() => button(tree, 'New source genre')!.props.onPress());
    expect(navigate).toHaveBeenLastCalledWith('ScrollList', {
      title: 'New source genre', filter: 'new-source-genre', providerValue: 'second-src', isSearch: false,
    });
  });

  it('expands a long genre list without changing provider ordering or the home shelves', async () => {
    mockCatalog = Array.from({length: 5}, (_, index) => ({
      title: `Shelf ${index + 1}`, filter: `shelf-${index + 1}`,
    }));
    mockGetGenres.mockResolvedValue(Array.from({length: 8}, (_, index) => ({
      title: `Genre ${index + 1}`, filter: `genre-${index + 1}`,
    })));
    act(() => {tree = renderer.create(screen());});
    expect(button(tree, 'Shelf 4')).toBeDefined();
    expect(button(tree, 'Shelf 5')).toBeUndefined();
    act(() => button(tree, 'Browse by category')!.props.onPress());
    await flushQuery();
    expect(button(tree, 'Shelf 5')).toBeDefined();
    expect(button(tree, 'Genre 6')).toBeDefined();
    expect(button(tree, 'Genre 7')).toBeUndefined();
    act(() => button(tree, 'Show all genres')!.props.onPress());
    expect(button(tree, 'Genre 8')).toBeDefined();
    act(() => button(tree, 'Show fewer genres')!.props.onPress());
    expect(button(tree, 'Genre 7')).toBeUndefined();
    expect(button(tree, 'Shelf 1')).toBeDefined();
  });
});


it('opens the actual Settings stack from the Home header in split mode, including before providers are installed', () => {
  const originalWindow = Dimensions.get('window');
  const originalScreen = Dimensions.get('screen');
  const parent = {navigate: jest.fn()};
  const view = () => <Home navigation={{getParent: () => parent} as any} route={{} as any} />;
  const previousProvider = mockProvider;
  const previousInstalled = mockInstalledProviders;
  let tree!: renderer.ReactTestRenderer;
  try {
    mockGlassEnabled = true;
    Dimensions.set({window: {...originalWindow, width: 390, height: 844}, screen: {...originalScreen, width: 390, height: 844}});
    act(() => {tree = renderer.create(view());});
    act(() => tree.root.findByType('Hero' as any).props.onOpenSettings());
    expect(parent.navigate).toHaveBeenLastCalledWith('SettingsStack', {screen: 'Settings', initial: false, pop: true});

    mockInstalledProviders = [];
    mockProvider = {value: '', display_name: ''};
    act(() => tree.update(view()));
    const settings = tree.root.findAllByType('HeroTopButton' as any).find(node => node.props.label === 'Settings');
    expect(settings?.props.icon).toBe('cog-outline');
    act(() => settings?.props.onPress());
    expect(parent.navigate).toHaveBeenCalledTimes(2);

    mockGlassEnabled = false;
    act(() => tree.update(view()));
    expect(tree.root.findAllByType('HeroTopButton' as any)).toHaveLength(0);
  } finally {
    act(() => tree?.unmount());
    mockGlassEnabled = false;
    mockProvider = previousProvider;
    mockInstalledProviders = previousInstalled;
    Dimensions.set({window: originalWindow, screen: originalScreen});
  }
});


it('puts Settings in the pinned iOS Home header without replacing provider search', () => {
  const previousPlatform = Platform.OS;
  const originalWindow = Dimensions.get('window');
  const originalScreen = Dimensions.get('screen');
  const parent = {navigate: jest.fn()};
  let tree!: renderer.ReactTestRenderer;
  try {
    (Platform as any).OS = 'ios';
    mockGlassEnabled = true;
    Dimensions.set({window: {...originalWindow, width: 390, height: 844}, screen: {...originalScreen, width: 390, height: 844}});
    act(() => {tree = renderer.create(<Home navigation={{getParent: () => parent} as any} route={{} as any} />);});
    const buttons = tree.root.findAllByType('HeroTopButton' as any);
    expect(buttons.some(node => node.props.label === 'Search in Test')).toBe(true);
    act(() => buttons.find(node => node.props.label === 'Settings')!.props.onPress());
    expect(parent.navigate).toHaveBeenCalledWith('SettingsStack', {screen: 'Settings', initial: false, pop: true});
    expect(tree.root.findByType('Hero' as any).props.externalControls).toBe(true);
  } finally {
    act(() => tree?.unmount());
    (Platform as any).OS = previousPlatform;
    mockGlassEnabled = false;
    Dimensions.set({window: originalWindow, screen: originalScreen});
  }
});


it('puts the actual first provider shelf before the reusable category browser on portrait Home', () => {
  const originalWindow = Dimensions.get('window');
  const originalScreen = Dimensions.get('screen');
  const window = {...originalWindow, width: 393, height: 852};
  const screen = {...originalScreen, width: 393, height: 852};
  mockHomeData = [
    {title: 'Actual source shelf', filter: '/trending', Posts: [{title: 'Title A', image: 'art', link: 'movie'}]},
    {title: 'Second shelf', filter: '/recent', Posts: []},
  ];
  let tree!: renderer.ReactTestRenderer;
  try {
    Dimensions.set({window, screen});
    act(() => {tree = renderer.create(<Home navigation={{navigate: jest.fn()} as any} route={{} as any} />);});
    const list = tree.root.findByType('List' as any);
    expect(button(tree, 'Browse by category')).toBeUndefined();
    const row = list.props.data[0];
    const lead = list.props.renderItem({item: row, index: 0});
    expect(lead.props.testID).toBe('home-portrait-lead-shelf');
    expect(lead.props.children[0].props.title).toBe('Actual source shelf');
    expect(lead.props.children[0].props.providerValue).toBe('test');
    expect(lead.props.children[0].props.homeLead).toBe(true);
    expect(lead.props.children[1].props.providerValue).toBe('test');
    expect(list.props.renderItem({item: list.props.data[1], index: 1}).props).toMatchObject({title: 'Second shelf', homeLead: false});
  } finally {
    act(() => tree?.unmount());
    mockHomeData = [];
    Dimensions.set({window: originalWindow, screen: originalScreen});
  }
});
