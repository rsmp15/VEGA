import React from 'react';
import renderer, {act} from 'react-test-renderer';
import ScrollList from '../src/screens/ScrollList';
import {AppMotionContext} from '../src/lib/hooks/useAppReducedMotion';
import {settingsStorage} from '../src/lib/storage';
import {providerManager} from '../src/lib/services/ProviderManager';
import type {Post} from '../src/lib/providers/types';

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();

jest.mock('react-native', () =>
  Object.create(jest.requireActual('react-native'), {
    Pressable: {value: 'CatalogPressable'},
  }),
);
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({navigate: mockNavigate, goBack: mockGoBack}),
}));
jest.mock('../src/lib/services/ProviderManager', () => ({
  providerManager: {getPosts: jest.fn(), getSearchPosts: jest.fn()},
}));
jest.mock('../src/lib/storage', () => ({
  settingsStorage: {
    getListViewType: jest.fn(() => 1),
    setListViewType: jest.fn(),
  },
}));
jest.mock('../src/lib/hooks/useVisibleProviders', () => ({
  useBrowsingProvider: () => ({
    value: 'provider-a',
    display_name: 'Provider A',
  }),
}));
jest.mock('../src/lib/tv', () => ({isTV: false, useTVRemote: jest.fn()}));
jest.mock('../src/lib/tv/useTVFocusBorderColor', () => ({
  useTVFocusBorderColor: () => '#fff',
}));
jest.mock('../src/lib/tv/useTVNavFocusMemory', () => ({
  useSafeIsNavFocused: () => true,
  useTVNavFocusMemory: () => ({
    preferredFocus: false,
    onFocus: jest.fn(),
    onBlur: jest.fn(),
  }),
}));
jest.mock('../src/components/navigation/FloatingTabBarInsetContext', () => ({
  useFloatingTabBarInset: () => 0,
}));
jest.mock('../src/components/MediaPosterCard', () => ({
  parseAspectRatio: (_aspect: unknown, fallback: number) => fallback,
}));
jest.mock('../src/components/ui/ScreenSafeArea', () => 'ScreenSafeArea');
jest.mock('../src/components/ui/IconButton', () => 'IconButton');
jest.mock('../src/components/ui/AppIcon', () => 'AppIcon');
jest.mock('../src/components/ui/Text', () => 'AppText');
jest.mock('../src/components/ui/CinemaGlassButton', () => 'CatalogGlassButton');
jest.mock('../src/components/Skeleton', () => 'Skeleton');
jest.mock('react-native-linear-gradient', () => 'LinearGradient');
jest.mock('react-native-reanimated', () => ({useReducedMotion: () => false}));
jest.mock('../src/theme/M3PaletteContext', () => ({
  useM3Colors: () => ({
    background: '#151525',
    onSurface: '#ffffff',
    onSurfaceVariant: '#cccccc',
    surfaceContainerLow: '#212121',
    surfaceContainerHigh: '#323232',
    outlineVariant: '#444444',
  }),
}));
jest.mock('@shopify/flash-list', () => {
  const R = require('react');
  const RN = require('react-native');
  return {
    FlashList: (props: {
      data: Post[];
      onEndReached: () => void;
      numColumns: number;
      ListHeaderComponent: React.ReactNode;
      ListEmptyComponent: React.ReactNode;
      renderItem: (p: {item: Post; index: number}) => React.ReactNode;
    }) =>
      R.createElement(
        RN.View,
        {testID: 'mock-catalog-grid'},
        props.ListHeaderComponent,
        props.data.map((item, index) =>
          R.createElement(
            RN.View,
            {key: index},
            props.renderItem({item, index}),
          ),
        ),
        props.data.length === 0 ? props.ListEmptyComponent : null,
      ),
  };
});

const getPosts = jest.mocked(providerManager.getPosts);
const getSearchPosts = jest.mocked(providerManager.getSearchPosts);
const renderScreen = ({
  filter = 'trending',
  title = 'Popular Series',
  providerValue = 'provider-a',
  isSearch = false,
  reducedMotion = false,
} = {}) => {
  const params = {filter, title, providerValue, isSearch};
  const route = {name: 'ScrollList', key: 'catalog', params} as const;
  return (
    <AppMotionContext.Provider value={reducedMotion}>
      <ScrollList route={route} navigation={{} as never} />
    </AppMotionContext.Provider>
  );
};
const titleOne = {
  title: 'Series One',
  image: 'https://art.example/one',
  link: '/series/one',
  languages: ['Hindi', 'English'],
  rating: 8.7,
};

const titleTwo = {
  title: 'Series Two',
  image: 'https://art.example/two',
  link: '/series/two',
};

beforeEach(() => {
  jest.clearAllMocks();
  getPosts.mockResolvedValue([titleOne, titleTwo]);
  getSearchPosts.mockResolvedValue([titleTwo]);
});

describe('provider collection entry point', () => {
  it('renders verified catalog data, switches and saves layout, and opens the exact title', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(renderScreen());
    });
    expect(getPosts).toHaveBeenCalledWith(
      expect.objectContaining({
        filter: 'trending',
        providerValue: 'provider-a',
        page: 1,
      }),
    );
    const findPress = (label: string) =>
      tree.root
        .findAll(node =>
          ['CatalogGlassButton', 'CatalogPressable'].includes(
            String(node.type),
          ),
        )
        .find(p => p.props.accessibilityLabel === label)!;
    expect(JSON.stringify(tree.toJSON())).toContain('2 titles loaded');
    expect(
      findPress('Series One, Multilingual, Rating 8.7 out of 10'),
    ).toBeDefined();
    expect(findPress('Series Two')).toBeDefined();
    await act(async () => {
      findPress('Switch to list view').props.onPress();
    });
    expect(settingsStorage.setListViewType).toHaveBeenLastCalledWith(2);
    expect(findPress('Switch to grid view')).toBeDefined();
    await act(async () => {
      findPress(
        'Series One, Multilingual, Rating 8.7 out of 10',
      ).props.onPress();
    });
    expect(mockNavigate).toHaveBeenLastCalledWith('Info', {
      link: '/series/one',
      provider: 'provider-a',
      poster: 'https://art.example/one',
    });
    await act(async () => tree.unmount());
  });

  it('starts a new search at page one and does not render stale collection artwork', async () => {
    let release!: (items: Post[]) => void;
    getPosts.mockImplementationOnce(
      () =>
        new Promise(resolve => {
          release = resolve;
        }),
    );
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(renderScreen());
    });
    const signal = getPosts.mock.calls[0][0].signal;
    await act(async () => {
      tree.update(
        renderScreen({filter: 'test query', isSearch: true, title: 'Search'}),
      );
    });
    expect(signal?.aborted).toBe(true);
    expect(getSearchPosts).toHaveBeenLastCalledWith(
      expect.objectContaining({searchQuery: 'test query', page: 1}),
    );
    await act(async () => release([titleOne]));
    const output = JSON.stringify(tree.toJSON());
    expect(output).toContain('Series Two');
    expect(output).not.toContain('Series One');
    await act(async () => tree.unmount());
  });

  it('exposes pressed controls while suppressing decorative scaling in Reduce Motion', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(renderScreen({reducedMotion: true}));
    });
    const action = tree.root
      .findAllByType('CatalogPressable' as never)
      .find(p => p.props.accessibilityLabel === 'Series Two')!;
    const style = action.props.style({pressed: true});
    expect(style.transform).toEqual([{scale: 1}]);
    expect(style.opacity).toBeLessThan(1);
    expect(action.props.android_ripple).toBeUndefined();
    await act(async () => action.props.onPress());
    expect(mockNavigate).toHaveBeenCalledWith(
      'Info',
      expect.objectContaining({link: '/series/two'}),
    );
    await act(async () => tree.unmount());
  });
});
