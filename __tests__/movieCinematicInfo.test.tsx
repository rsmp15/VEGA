import React from 'react';
import {FlatList, Image, Linking, View} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import Info from '../src/screens/home/Info';
import {AppMotionContext} from '../src/lib/hooks/AppMotionContext';
import {useTmdbMovieTitleArt} from '../src/lib/hooks/useTmdbMovieTitleArt';

const mockNavigation = {goBack: jest.fn(), navigate: jest.fn()};
const mockLibrary = jest.fn();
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
jest.mock('../src/components/library/LibraryCollectionDialog', () => 'LibraryDialog');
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
  useContentDetails: () => ({info: mockInfo, meta: mockMeta, refetch: jest.fn(), isMetaLoading: false}),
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
jest.mock('../src/lib/zustand/watchListStore', () => (select: any) => select({watchList: [], setItemCollections: mockLibrary, removeItem: jest.fn(), collections: [{id: 'default'}]}));
jest.mock('../src/lib/zustand/followedShowsStore', () => (select: any) => select({shows: []}));
jest.mock('../src/lib/zustand/themeStore', () => (select: any) => select({backgroundStyle: 'default'}));
jest.mock('../src/lib/zustand/tvNavigationStore', () => ({getState: () => ({})}));
jest.mock('../src/lib/tv', () => ({get isTV() {return mockIsTV;}}));
jest.mock('../src/components/tv', () => ({TVFocusGuide: 'Guide', TVFocusable: 'TVFocusable'}));

const media = 'https://example.invalid';
const makeView = (reduced = false) => (
  <AppMotionContext.Provider value={reduced}>
    <Info route={{params: {link: media + '/movie'}} as any} navigation={mockNavigation as any} />
  </AppMotionContext.Provider>
);
let tree: renderer.ReactTestRenderer;
const render = (reduced = false) => act(() => {tree = renderer.create(makeView(reduced));});
const findByLabel = (label: string) =>
  tree.root.findAll(node => typeof node.props.onPress === 'function' && node.props.accessibilityLabel === label).at(-1)!;
const getSeasons = () => tree.root.findByType('Seasons' as any);
const getImage = (testID: string) => tree.root.findAllByType(Image).find(node => node.props.testID === testID)!;

beforeEach(() => {
  jest.clearAllMocks(); mockIsTV = false;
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
  act(() => findByLabel('Save to watchlist').props.onPress());
  expect(mockLibrary).toHaveBeenCalledWith(expect.objectContaining({title: 'Ridge Run'}), ['default']);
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
