import React from 'react';
import {FlatList, Image, Linking, Modal, View} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import Info from '../src/screens/home/Info';
import {AppMotionContext} from '../src/lib/hooks/AppMotionContext';
import {useTmdbMovieTitleArt} from '../src/lib/hooks/useTmdbMovieTitleArt';
import AppIcon from '../src/components/ui/AppIcon';
import LibraryCollectionDialog from '../src/components/library/LibraryCollectionDialog';
import useWatchListStore from '../src/lib/zustand/watchListStore';
import useLocalContentStore from '../src/lib/zustand/localContentStore';
import {localContentLink} from '../src/lib/localContent/library';
import type {LocalTitle} from '../src/lib/localContent/model';
import {DEFAULT_COLLECTION_ID, WatchListKeys, watchListStorage} from '../src/lib/storage/WatchListStorage';

const mockNavigation = {goBack: jest.fn(), navigate: jest.fn()};
const mockPlay = jest.fn(() => true);
let mockInfo: any;
let mockMeta: any;
let mockIsTV = false;

jest.mock('@react-navigation/native', () => ({useIsFocused: () => true, useNavigation: () => mockNavigation, useFocusEffect: jest.fn()}));
jest.mock('react-native-safe-area-context', () => ({useSafeAreaInsets: () => ({top: 14})}));
jest.mock('expo-status-bar', () => ({StatusBar: 'StatusBar'}));
jest.mock('react-native-haptic-feedback', () => ({trigger: jest.fn()}));
jest.mock('react-native-linear-gradient', () => 'Gradient');
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: {View: require('react-native').View},
  useSharedValue: (value: unknown) => ({value}),
  useAnimatedStyle: () => ({}),
}));
jest.mock('../src/components/ui/SoftTopBlur', () => 'SoftTopBlur');
jest.mock('../src/components/ui/StatusBarScrim', () => 'StatusBarScrim');
jest.mock('../src/components/ui/CinemaGlass', () => 'CinemaGlass');
jest.mock('../src/components/ui/CinemaGlassButton', () => 'GlassButton');
jest.mock('../src/components/ui/Button', () => 'Button');
jest.mock('../src/components/ErrorBoundary', () => ({QueryErrorBoundary: ({children}: any) => children}));
jest.mock('../src/components/ScreenOverlayHost', () => ({children}: any) => children);
jest.mock('../src/components/Skeleton', () => () => null);
jest.mock('../src/screens/home/components/InfoSkeleton', () => 'InfoSkeleton');
jest.mock('../src/screens/home/components/InfoStoryModal', () => 'StoryDialog');
jest.mock('../src/components/metadata/ProviderMetadataDialog', () => 'ProviderDialog');
jest.mock('../src/components/metadata/LocalMetadataDialog', () => 'LocalDialog');
jest.mock('../src/components/FollowShowDialog', () => 'FollowDialog');
jest.mock('../src/components/local-content/LocalEpisodeList', () => 'LocalEpisodes');
jest.mock('../src/components/SeasonList', () => {
  const r = require('react');
  return (props: any) => {
    r.useImperativeHandle(props.moviePrimaryActionRef, () => mockPlay);
    return r.createElement('Seasons', props);
  };
});
jest.mock('../src/lib/hooks/useContentInfo', () => ({
  useContentDetails: (link: string) => {
    // Match the real Info subscription to the local title’s library state.
    const useLocal = require('../src/lib/zustand/localContentStore').default;
    const getId = require('../src/lib/localContent/library').localContentId;
    const localTitle = useLocal((state: any) => state.titles.find((title: any) => title.id === getId(link)));
    return {info: mockInfo, meta: mockMeta, refetch: jest.fn(), isMetaLoading: false, localTitle};
  },
}));
jest.mock('../src/lib/hooks/useTmdbMovieTitleArt', () => ({useTmdbMovieTitleArt: jest.fn()}), {virtual: true});
jest.mock('../src/lib/hooks/useHomePageData', () => ({useArtworkShape: () => ({ready: true, posterLike: false})}));
jest.mock('../src/lib/hooks/useInfoAccent', () => ({useInfoAccent: () => ({ready: true})}));
jest.mock('../src/lib/imageAccent', () => ({extractImageAmbientPalette: jest.fn(), getCachedAmbientPalette: jest.fn()}));
jest.mock('../src/theme/AmbientBackdrop', () => ({AmbientBackdrop: 'Ambient', AmbientHeroScrim: 'Scrim', AmbientSheetBackdrop: 'Sheet'}));
jest.mock('../src/lib/zustand/downloadsStore', () => ({getState: () => ({downloads: {}})}));
jest.mock('../src/lib/player/offlineContinueWatching', () => ({}));
jest.mock('../src/lib/downloadDestination', () => ({}));
jest.mock('../src/lib/storage', () => ({
  settingsStorage: {isDynamicInfoAccentEnabled: () => false, isHapticFeedbackEnabled: () => false, getExcludedQualities: () => []},
}));
jest.mock('../src/lib/storage/FollowedShowsStorage', () => ({createFollowedShowId: () => 'follow'}));
jest.mock('../src/lib/zustand/contentStore', () => (select: any) => select({provider: {value: 'test'}, installedProviders: []}));
jest.mock('../src/lib/zustand/followedShowsStore', () => Object.assign(
  (select: any) => select({shows: []}),
  {getState: () => ({unfollowRemovedShows: jest.fn()})},
));
jest.mock('../src/lib/storage/StorageService', () => {
  const persisted = new Map<string, unknown>();
  return {
    persisted,
    mainStorage: {
      getArray: (key: string) => persisted.get(key),
      setArray: (key: string, value: unknown) => persisted.set(key, value),
      getBool: (key: string, fallback: boolean) => persisted.get(key) ?? fallback,
      setBool: (key: string, value: boolean) => persisted.set(key, value),
    },
    createZustandStorage: () => ({
      getItem: (key: string) => persisted.get(key) ?? null,
      setItem: (key: string, value: string) => persisted.set(key, value),
      removeItem: (key: string) => persisted.delete(key),
    }),
  };
});
jest.mock('../src/lib/zustand/themeStore', () => (select: any) => select({backgroundStyle: 'default'}));
jest.mock('../src/lib/zustand/tvNavigationStore', () => ({getState: () => ({})}));
jest.mock('../src/lib/tv', () => ({get isTV() {return mockIsTV;}}));
jest.mock('../src/components/tv', () => ({TVFocusGuide: 'Guide', TVFocusable: 'TVFocusable'}));

const media = 'https://example.invalid';
const defaultLink = media + '/movie';
const makeView = (reduced = false, link = defaultLink, provider?: string) => (
  <AppMotionContext.Provider value={reduced}>
    <Info route={{params: {link, provider}} as any} navigation={mockNavigation as any} />
  </AppMotionContext.Provider>
);
const {persisted} = jest.requireMock('../src/lib/storage/StorageService') as {persisted: Map<string, unknown>};
let tree: renderer.ReactTestRenderer;
const render = (reduced = false, link = defaultLink, provider?: string) =>
  act(() => {tree = renderer.create(makeView(reduced, link, provider));});
const findByLabel = (label: string) =>
  tree.root.findAll(node => typeof node.props.onPress === 'function' && node.props.accessibilityLabel === label).at(-1)!;
const dialog = () => tree.root.findByType(LibraryCollectionDialog);
const libraryButton = () => tree.root.findAll(node => node.props.testID === 'movie-hero-library').at(-1)!;
const libraryGlyph = () => libraryButton().findByType(AppIcon);
const saveLabel = 'Save to library';
const editLabel = 'Saved to library. Edit collections';
const getSeasons = () => tree.root.findByType('Seasons' as any);
const getImage = (testID: string) => tree.root.findAllByType(Image).find(node => node.props.testID === testID)!;

beforeEach(() => {
  jest.clearAllMocks(); mockIsTV = false;
  persisted.clear();
  useWatchListStore.setState({watchList: [], collections: watchListStorage.getCollections()});
  useLocalContentStore.setState({titles: []});
  (useTmdbMovieTitleArt as jest.Mock).mockReturnValue(undefined);
  mockInfo = {
    type: 'movie', title: 'Ridge Run', poster: media + '/poster.jpg', logo: media + '/wordmark.png',
    trailerUrl: media + '/trailer', image: media + '/hero.jpg', synopsis: 'A real description.',
    linkList: [{title: 'English', directLinks: [{title: 'Play', link: media + '/play'}]}],
  };
  mockMeta = {year: '2026', runtime: '97 min', genres: ['Drama'], imdbRating: '7.4'};
});
afterEach(() => {act(() => tree?.unmount()); jest.restoreAllMocks();});

it('opens the phone Movie Info cinematic header with supplied title art and real existing actions', () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  render();
  expect(getImage('movie-hero-artwork').props.source.uri).toBe(media + '/hero.jpg');
  const logo = getImage('movie-title-artwork');
  expect(logo.props.source.uri).toBe(media + '/wordmark.png');
  expect(tree.root.findAll(node => node.props.accessibilityRole === 'header' && node.props.accessibilityLabel === 'Ridge Run').length).toBeGreaterThan(0);
  act(() => logo.props.onLoad());
  expect(tree.root.findAll(node => node.props.accessibilityLabel === 'Rating 7.4 out of 10').length).toBeGreaterThan(0);
  act(() => findByLabel('Play').props.onPress());
  expect(mockPlay).toHaveBeenCalledTimes(1);
  act(() => findByLabel('Download').props.onPress());
  expect(getSeasons().props.downloadGridVisible).toBe(true);
  act(() => findByLabel('Trailer').props.onPress());
  expect(open).toHaveBeenCalledWith(media + '/trailer');
  act(() => findByLabel('Go back').props.onPress());
  expect(mockNavigation.goBack).toHaveBeenCalled();
});

it('takes multiple-source movies to existing source controls, honoring reduced motion', () => {
  mockInfo.linkList[0].directLinks.push({title: 'Another', link: media + '/alternate'});
  const scroll = jest.spyOn(FlatList.prototype, 'scrollToOffset').mockImplementation(() => undefined);
  render(true);
  const sourceContainer = tree.root.findAllByType(View).find(node =>
    node.props.onLayout && node.props.style?.paddingTop === 24)!;
  act(() => sourceContainer.props.onLayout({nativeEvent: {layout: {y: 620}}}));
  act(() => findByLabel('Choose source').props.onPress());
  expect(scroll).toHaveBeenCalledWith({offset: 598, animated: false});
  expect(mockPlay).not.toHaveBeenCalled();
  expect(getSeasons().props.LinkList[0].directLinks).toHaveLength(2);
});

it('falls back to the portrait art and accessible title after image errors', () => {
  render();
  act(() => getImage('movie-hero-artwork').props.onError());
  expect(getImage('movie-hero-artwork').props.source.uri).toBe(media + '/poster.jpg');
  act(() => getImage('movie-title-artwork').props.onError());
  expect(getImage('movie-title-artwork')).toBeUndefined();
  expect(tree.root.findAll(node => node.props.accessibilityRole === 'header' && node.props.accessibilityLabel === 'Ridge Run').length).toBeGreaterThan(0);
});

it.each([['series', false], ['movie', true]])('preserves the existing Info for %s and TV=%s', (type, tv) => {
  mockInfo.type = type; mockIsTV = tv;
  render();
  expect(getImage('movie-hero-artwork')).toBeUndefined();
  expect(getSeasons().props.moviePrimaryActionRef).toBeUndefined();
});


it('keeps provider artwork first and confines the best-effort TMDB title art to the movie hero', () => {
  (useTmdbMovieTitleArt as jest.Mock).mockReturnValue('https://image.tmdb.org/t/p/w500/sample.png');
  mockInfo.tmdbId = 123;
  render();
  expect(useTmdbMovieTitleArt).toHaveBeenLastCalledWith(expect.objectContaining({enabled: false, tmdbId: 123}));
  expect(getImage('movie-title-artwork').props.source.uri).toBe(media + '/wordmark.png');
  mockInfo = {...mockInfo, logo: undefined};
  act(() => tree.update(makeView()));
  expect(useTmdbMovieTitleArt).toHaveBeenLastCalledWith(expect.objectContaining({enabled: true, tmdbId: 123}));
  expect(getImage('movie-title-artwork').props.source.uri).toBe('https://image.tmdb.org/t/p/w500/sample.png');
  expect(getSeasons().props.poster.logo).toBeUndefined();
});


it('opens the real one-collection chooser before writing and turns plus into a green check only after saving', () => {
  render();
  expect(libraryButton().props.accessibilityLabel).toBe(saveLabel);
  expect(libraryGlyph().props).toMatchObject({name: 'plus', color: '#FAFAFA'});
  expect(dialog().props.visible).toBe(false);

  act(() => libraryButton().props.onPress());
  expect(dialog().props.visible).toBe(true);
  expect(libraryButton().props.accessibilityState).toEqual({expanded: true});
  expect(watchListStorage.getWatchList()).toEqual([]);
  expect(persisted.has(WatchListKeys.WATCH_LIST)).toBe(false);
  expect(findByLabel('Watchlist').props.accessibilityState).toEqual({checked: false});
  act(() => tree.root.findByType(Modal).props.onRequestClose());
  expect(dialog().props.visible).toBe(false);
  expect(persisted.has(WatchListKeys.WATCH_LIST)).toBe(false);
  expect(libraryGlyph().props.name).toBe('plus');

  act(() => libraryButton().props.onPress());
  act(() => findByLabel('Watchlist').props.onPress());
  expect(watchListStorage.getWatchList()).toEqual([expect.objectContaining({
    title: 'Ridge Run', link: defaultLink, provider: 'test', collections: [DEFAULT_COLLECTION_ID],
  })]);
  expect(libraryGlyph().props).toMatchObject({name: 'check', color: '#50E787'});
  expect(libraryButton().props.accessibilityLabel).toBe(editLabel);
  act(() => findByLabel('Done').props.onPress());
  expect(dialog().props.visible).toBe(false);
  expect(libraryButton().props.accessibilityState).toEqual({expanded: false});
});

it('reopens the saved check without writing, and only clears it after the last collection is removed', () => {
  const second = useWatchListStore.getState().createCollection({name: 'Cinema nights', icon: 'movie'});
  useWatchListStore.getState().setItemCollections({
    title: 'Ridge Run', poster: '', link: defaultLink, provider: 'test',
  }, [DEFAULT_COLLECTION_ID, second.id]);
  render(true);
  const before = persisted.get(WatchListKeys.WATCH_LIST);

  act(() => libraryButton().props.onPress());
  expect(tree.root.findByType(Modal).props.animationType).toBe('none');
  expect(persisted.get(WatchListKeys.WATCH_LIST)).toBe(before);
  expect(findByLabel('Watchlist').props.accessibilityState).toEqual({checked: true});
  expect(findByLabel('Cinema nights').props.accessibilityState).toEqual({checked: true});
  act(() => findByLabel('Watchlist').props.onPress());
  expect(libraryGlyph().props.name).toBe('check');
  expect(watchListStorage.getWatchList()[0].collections).toEqual([second.id]);

  act(() => findByLabel('Cinema nights').props.onPress());
  expect(watchListStorage.getWatchList()).toEqual([]);
  expect(libraryGlyph().props.name).toBe('plus');
  expect(libraryButton().props.accessibilityLabel).toBe(saveLabel);
});

it('keeps the title identity for distinct providers and closes a chooser if Info changes titles', () => {
  const other = media + '/provider-b/movie';
  useWatchListStore.getState().setItemCollections({
    title: 'Ridge Run', poster: '', link: other, provider: 'provider-b',
  }, [DEFAULT_COLLECTION_ID]);
  render(false, defaultLink, 'provider-a');
  expect(libraryGlyph().props.name).toBe('plus');
  act(() => libraryButton().props.onPress());
  act(() => findByLabel('Watchlist').props.onPress());
  expect(watchListStorage.getWatchList().map(item => item.provider).sort())
    .toEqual(['provider-a', 'provider-b']);

  act(() => tree.update(makeView(false, other, 'provider-b')));
  expect(dialog().props.visible).toBe(false);
  expect(libraryGlyph().props.name).toBe('check');
  act(() => libraryButton().props.onPress());
  act(() => findByLabel('Watchlist').props.onPress());
  expect(watchListStorage.getWatchList().map(item => item.provider)).toEqual(['provider-a']);
});

it('persists a local movie by its device-local id without adding it to the remote watchlist', () => {
  const id = 'device-movie-1';
  useLocalContentStore.getState().saveTitles([
    {id, name: 'Ridge Run', episodes: [], inLibrary: false} as unknown as LocalTitle,
  ]);
  render(false, localContentLink(id));
  expect(libraryGlyph().props.name).toBe('plus');

  act(() => libraryButton().props.onPress());
  act(() => findByLabel('Watchlist').props.onPress());
  expect(libraryGlyph().props.name).toBe('check');
  expect(useLocalContentStore.getState().titles[0]).toMatchObject({
    id, inLibrary: true, collections: [DEFAULT_COLLECTION_ID],
  });
  expect(JSON.parse(persisted.get('device-local-content-v1') as string).state.titles[0])
    .toMatchObject({id, inLibrary: true, collections: [DEFAULT_COLLECTION_ID]});
  expect(watchListStorage.getWatchList()).toEqual([]);

  act(() => findByLabel('Watchlist').props.onPress());
  expect(useLocalContentStore.getState().titles[0]).toMatchObject({id, inLibrary: false, collections: []});
  expect(libraryGlyph().props.name).toBe('plus');
});

it.each([['series', false], ['movie', true]])('leaves the legacy direct save on %s and TV=%s intact', (type, tv) => {
  mockInfo.type = type;
  mockIsTV = tv;
  render();
  act(() => findByLabel('Save').props.onPress());
  expect(dialog().props.visible).toBe(false);
  expect(watchListStorage.getWatchList()[0].collections).toEqual([DEFAULT_COLLECTION_ID]);
});
