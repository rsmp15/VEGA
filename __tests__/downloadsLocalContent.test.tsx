jest.mock('../src/components/ui/CinemaGlass', () => 'CinemaGlass');
jest.mock('../src/lib/localContent/delete', () => ({deleteLocalEpisodes: jest.fn(async () => undefined)}));
import React from 'react';
import {Dimensions, FlatList, StyleSheet} from 'react-native';
import AppText from '../src/components/ui/Text';
import DownloadsGridPoster from '../src/screens/downloads/components/DownloadsGridPoster';
import renderer, {act} from 'react-test-renderer';

const mockNavigation = {navigate: jest.fn(), getParent: jest.fn()};
let mockDownloads: any[] = [];
let mockMissingDownloads: any[] = [];
let mockCurrentDownloads: any[] = [];
let mockStoredLayout: string | undefined;
const mockSaveLayout = jest.fn((key: string, value: string) => {
  if (key === 'downloadsLibraryLayout') mockStoredLayout = value;
});

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => mockNavigation,
  useIsFocused: () => true,
  useFocusEffect: jest.fn(),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0}),
}));
jest.mock('expo-status-bar', () => ({StatusBar: () => null}));
jest.mock('react-native-linear-gradient', () => 'LinearGradient');
jest.mock('react-native-haptic-feedback', () => ({
  __esModule: true,
  default: {trigger: jest.fn()},
  HapticFeedbackTypes: {},
}));
jest.mock('../src/theme/M3PaletteContext', () => ({
  useM3Colors: () => ({background: '#000', primary: '#abc'}),
}));
jest.mock('../src/lib/tv', () => ({isTV: false}));
jest.mock('../src/lib/tv/useTVFocusBorderColor', () => ({
  useTVFocusBorderColor: () => '#fff',
}));
jest.mock('../src/components/tv', () => {
  const ReactMock = require('react');
  return {
    TVFocusable: ReactMock.forwardRef((props: any, ref: any) =>
      ReactMock.createElement('TVFocusable', {...props, ref}),
    ),
    TVFocusGuide: (props: any) =>
      ReactMock.createElement('TVFocusGuide', props),
  };
});
jest.mock('../src/components/MediaPosterCard', () => {
  const ReactMock = require('react');
  return {
    __esModule: true,
    default: ReactMock.forwardRef((props: any, ref: any) =>
      ReactMock.createElement('MediaPosterCard', {...props, ref}),
    ),
  };
});
jest.mock(
  '../src/screens/downloads/components/DownloadsEmptyState',
  () => 'DownloadsEmptyState',
);
jest.mock(
  '../src/screens/downloads/components/DownloadsSelectionBottomBar',
  () => () => null,
);
jest.mock(
  '../src/screens/downloads/components/DownloadsSelectionHeader',
  () => () => null,
);
jest.mock(
  '../src/screens/settings/components/CurrentDownloadsSection',
  () => 'CurrentDownloadsSection',
);
jest.mock(
  '../src/screens/settings/components/MissingDownloadsSection',
  () => 'MissingDownloadsSection',
);
jest.mock('../src/screens/downloads/utils/deleteDownloadGroups', () => ({
  deleteDownloadedMediaGroups: jest.fn(),
}));
jest.mock('../src/lib/hooks/useDownloadsMaintenance', () => ({
  useDownloadsMaintenance: jest.fn(),
}));
jest.mock('../src/lib/storage', () => ({
  settingsStorage: {isHapticFeedbackEnabled: () => false},
}));
jest.mock('../src/lib/storage/StorageService', () => ({
  mainStorage: {getString: () => mockStoredLayout, setString: (key: string, value: string) => mockSaveLayout(key, value)},
  createZustandStorage: () => ({
    getItem: () => null,
    setItem: jest.fn(),
    removeItem: jest.fn(),
  }),
}));
jest.mock('../src/lib/zustand/downloadsStore', () => ({
  __esModule: true,
  default: (selector: any) => selector(mockDownloads),
  selectCompletedDownloads: (items: any[]) => items,
  selectCurrentDownloads: () => mockCurrentDownloads,
  selectMissingDownloads: () => mockMissingDownloads,
}));

import Downloads from '../src/screens/downloads/Downloads';
import useLocalContentStore from '../src/lib/zustand/localContentStore';
import {localContentLink} from '../src/lib/localContent/library';
import {getDownloadsLayout, downloadedCaption} from '../src/screens/downloads/utils/downloadsPresentation';

const localTitle = (id: string, name: string, extra = {}) => ({
  id,
  rootUri: id,
  folderUri: id,
  name,
  episodes: [{uri: `${id}/movie.mkv`, name: 'movie.mkv', folder: 'Default'}],
  useMetadataTitles: true,
  ...extra,
});

let tree: renderer.ReactTestRenderer;
const originalWindow = Dimensions.get('window');
const originalScreen = Dimensions.get('screen');
const setViewport = (width: number, height: number) => (Dimensions as any).set({
  window: {...originalWindow, width, height},
  screen: {...originalScreen, width, height},
});
const render = async () => {
  await act(async () => {
    tree = renderer.create(<Downloads />);
  });
};
const cardTitles = () =>
  tree.root
    .findAllByType(DownloadsGridPoster)
    .map(card => card.props.title);
const emptyStates = () => tree.root.findAllByType('DownloadsEmptyState' as any);

beforeEach(() => {
  setViewport(390, 844);
  jest.clearAllMocks();
  mockDownloads = [];
  mockMissingDownloads = [];
  mockCurrentDownloads = [];
  mockStoredLayout = 'grid';
  useLocalContentStore.setState({titles: []});
});
afterEach(() => {
  act(() => tree.unmount());
  (Dimensions as any).set({window: originalWindow, screen: originalScreen});
});

it('lists imported local content when nothing has been downloaded', async () => {
  useLocalContentStore.setState({
    titles: [
      localTitle('content://movie', 'movie.folder', {
        metadata: {
          imdbId: 'tt1',
          type: 'movie',
          title: 'Matched movie',
          poster: 'https://poster',
        },
      }),
      localTitle('content://show', 'Show folder'),
      localTitle('content://hidden', 'Removed from library', {
        inLibrary: false,
      }),
    ],
  });
  await render();

  expect(cardTitles()).toEqual(['Matched movie', 'Show folder']);
  expect(emptyStates()).toHaveLength(0);

  act(() => {
    tree.root.findAllByType(DownloadsGridPoster)[0].props.onPress();
  });
  expect(mockNavigation.navigate).toHaveBeenCalledWith('DownloadedDetails', {
    localTitleId: 'content://movie',
  });
});

it('shows local content after downloaded titles', async () => {
  mockDownloads = [
    {
      id: 'download-1',
      title: 'Downloaded movie',
      status: 'completed',
      type: 'movie',
    },
  ];
  useLocalContentStore.setState({
    titles: [localTitle('content://show', 'Show folder')],
  });
  await render();

  expect(cardTitles()).toEqual(['Downloaded movie', 'Show folder']);
  expect(emptyStates()).toHaveLength(0);
});

it('shows the empty state only without downloads or local content', async () => {
  await render();

  expect(cardTitles()).toEqual([]);
  expect(emptyStates()).toHaveLength(1);
});

it('centers the animated state only when there are no missing jobs', async () => {
  await render();
  expect(emptyStates()[0].props.centered).toBe(true);
  mockMissingDownloads = [{id: 'missing-1'}];
  act(() => tree.update(<Downloads />));
  expect(emptyStates()[0].props.centered).toBe(false);
});

const tvButton = (label: string) =>
  tree.root.findAll(node => node.props.accessibilityRole === 'button'
    && node.props.accessibilityLabel === label && typeof node.props.onPress === 'function').at(-1)!;
const listRows = () =>
  tree.root.findAllByType('TVFocusable' as any).filter(node => node.props.testID === 'download-list-row');

it('defaults to List on mobile and presents the real grouped download with a poster and distinct episode count', async () => {
  mockStoredLayout = undefined;
  mockDownloads = [
    {id: 'one', type: 'series', title: 'Ep 2', showName: 'North Line', seasonTitle: 'Season 1', episodeIndex: 1, poster: 'https://example.invalid/poster.jpg', completedAt: 30},
    {id: 'two', type: 'series', title: 'Ep 2', showName: 'North Line', seasonTitle: 'Season 1', episodeIndex: 1, completedAt: 20},
    {id: 'three', type: 'series', title: 'Ep 4', showName: 'North Line', seasonTitle: 'Season 1', episodeIndex: 3, completedAt: 10},
  ];
  useLocalContentStore.setState({titles: [localTitle('content://sample', 'Sample import')]});
  await render();

  expect(tvButton('Grid view').props.accessibilityValue).toEqual({text: 'List view'});
  expect(StyleSheet.flatten(listRows()[0].props.style)).toMatchObject({
    minHeight: 83, paddingStart: 0, gap: 10,
  });
  const firstArt = listRows()[0].findAllByProps({testID: 'download-list-artwork'})[0];
  expect(StyleSheet.flatten(firstArt.props.style)).toMatchObject({
    width: 45, height: 67, borderRadius: 7,
  });
  expect(cardTitles()).toHaveLength(0);
  expect(listRows().map(row => row.props.accessibilityLabel)).toEqual([
    'North Line, 2 episodes', 'Sample import, Local video',
  ]);
  act(() => listRows()[0].props.onPress());
  expect(mockNavigation.navigate).toHaveBeenLastCalledWith('DownloadedDetails', {groupId: 'media:north-line'});
  act(() => listRows()[1].props.onPress());
  expect(mockNavigation.navigate).toHaveBeenLastCalledWith('DownloadedDetails', {localTitleId: 'content://sample'});
});

it('switches both completed and imported items to Grid, persists across route remount, and leaves transfer sections in place', async () => {
  mockStoredLayout = undefined;
  mockDownloads = [{id: 'movie', title: 'Night Circuit', type: 'movie', quality: '720p'}];
  mockCurrentDownloads = [{id: 'active-1', status: 'downloading'}];
  mockMissingDownloads = [{id: 'missing-1'}];
  useLocalContentStore.setState({titles: [localTitle('content://sample', 'Sample import')]});
  await render();

  expect(tree.root.findAllByType('CurrentDownloadsSection' as any)).toHaveLength(1);
  expect(tree.root.findAllByType('MissingDownloadsSection' as any)).toHaveLength(1);
  act(() => tvButton('Grid view').props.onPress());
  expect(mockSaveLayout).toHaveBeenCalledWith('downloadsLibraryLayout', 'grid');
  expect(tvButton('List view').props.accessibilityValue).toEqual({text: 'Grid view'});
  expect(listRows()).toHaveLength(0);
  expect(cardTitles()).toEqual(['Night Circuit', 'Sample import']);
  expect(tree.root.findAllByType('CurrentDownloadsSection' as any)).toHaveLength(1);
  expect(tree.root.findAllByType('MissingDownloadsSection' as any)).toHaveLength(1);
  act(() => tree.unmount());
  await render();
  expect(cardTitles()).toEqual(['Night Circuit', 'Sample import']);
  expect(tvButton('List view').props.accessibilityValue).toEqual({text: 'Grid view'});
  act(() => tvButton('List view').props.onPress());
  expect(listRows().map(row => row.props.accessibilityLabel)).toEqual([
    'Night Circuit, Movie · 720p', 'Sample import, Local video',
  ]);
});

it('lets the user edit or long-press List rows without opening them or changing layout', async () => {
  mockStoredLayout = 'list';
  mockDownloads = [{id: 'movie', title: 'Night Circuit', type: 'movie'}];
  useLocalContentStore.setState({titles: [localTitle('content://sample', 'Sample import')]});
  await render();

  act(() => tvButton('Select items').props.onPress());
  expect(listRows()[0].props.accessibilityState.selected).toBe(false);
  act(() => listRows()[0].props.onPress());
  act(() => listRows()[1].props.onLongPress());
  expect(listRows().map(row => row.props.accessibilityState.selected)).toEqual([true, true]);
  expect(mockNavigation.navigate).not.toHaveBeenCalled();
  expect(mockSaveLayout).not.toHaveBeenCalled();
});

it('falls back to actual files if episodes cannot be identified and keeps TV grid as its default', () => {
  mockStoredLayout = 'unrecognized';
  expect(getDownloadsLayout(true)).toBe('grid');
  expect(getDownloadsLayout(false)).toBe('list');
  expect(downloadedCaption({items: [{type: 'series'}, {type: 'series'}]} as any)).toBe('2 files');
});

it('renders three edge-to-edge, caption-free artwork cards per phone row with accessible names and clipped shadow', async () => {
  const window = Dimensions.get('window');
  const screen = Dimensions.get('screen');
  (Dimensions as any).set({window: {...window, width: 390}, screen: {...screen, width: 390}});
  mockDownloads = [{
    id: 'movie', title: 'Night Circuit', type: 'movie', quality: '720p',
    poster: 'https://example.invalid/poster.jpg',
  }];
  try {
    await render();
    expect(tree.root.findAllByType(FlatList)[0].props.numColumns).toBe(3);
    const poster = tree.root.findByType(DownloadsGridPoster);
    expect(poster.findAllByType(AppText)).toHaveLength(0);
    const button = tvButton('Night Circuit, Movie · 720p');
    expect(button.props.testID).toBe('downloads-grid-poster');
    expect(StyleSheet.flatten(button.props.style)).toMatchObject({aspectRatio: 2 / 3, borderRadius: 12});
    const clipped = poster.findAll(node => node.type !== 'View' && node.props.testID === 'downloads-grid-artwork')[0];
    expect(StyleSheet.flatten(clipped.props.style)).toMatchObject({overflow: 'hidden', borderRadius: 12});
    expect(clipped.findAllByType('LinearGradient' as any)).toHaveLength(2);

    act(() => button.props.onLongPress());
    expect(tvButton('Night Circuit, Movie · 720p').props.accessibilityState).toEqual({selected: true});
    expect(mockNavigation.navigate).not.toHaveBeenCalled();
    expect(poster.findAllByType(AppText)).toHaveLength(0);
  } finally {
    (Dimensions as any).set({window, screen});
  }
});


it('retains the labeled two-option control and old row layout on tablet', async () => {
  setViewport(744, 1133);
  mockStoredLayout = 'list';
  mockDownloads = [{id: 'movie', title: 'Example title', type: 'movie'}];
  await render();

  expect(tvButton('List view').props.accessibilityState).toEqual({selected: true});
  expect(tvButton('Grid view').props.accessibilityState).toEqual({selected: false});
  expect(StyleSheet.flatten(listRows()[0].props.style)).toMatchObject({minHeight: 92, gap: 14});
});
