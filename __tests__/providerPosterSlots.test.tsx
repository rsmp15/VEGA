jest.mock('react-native-haptic-feedback', () => ({trigger: jest.fn()}));
jest.mock('../src/lib/storage', () => ({settingsStorage: {isHapticFeedbackEnabled: () => false}}));
jest.mock('../src/lib/zustand/navigationPreferencesStore', () => (select: any) => select({holdPreviewEnabled: false}));
import React from 'react';
import {Dimensions} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import Slider from '../src/components/Slider';

const mockNavigate = jest.fn();
const mockScroll = jest.fn();
let mockListMounts = 0;
let mockCardMounts = 0;
jest.mock('@react-navigation/native', () => ({useNavigation: () => ({navigate: mockNavigate})}));
jest.mock('../src/lib/tv/constants', () => ({isTV: false}));
jest.mock('../src/lib/zustand/contentStore', () => ({__esModule: true, default: (select: any) => select({provider: {value: 'fallback'}})}));
jest.mock('../src/theme/M3PaletteContext', () => ({useM3Colors: () => ({})}));
jest.mock('../src/lib/tv/useTVFocusBorderColor', () => ({useTVFocusBorderColor: () => ''}));
jest.mock('../src/components/tv', () => ({TVFocusGuide: require('react-native').View, TVFocusable: require('react-native').View}));
jest.mock('../src/components/ui/Text', () => require('react-native').Text);
jest.mock('../src/components/Skeleton', () => 'Skeleton');
jest.mock('../src/components/MediaPosterCard', () => {
  const ReactRuntime = require('react');
  return {
    __esModule: true, parseAspectRatio: () => 2 / 3,
    default: (props: any) => {
      ReactRuntime.useEffect(() => {mockCardMounts++;}, []);
      return ReactRuntime.createElement('PosterCard', props);
    },
  };
});
jest.mock('react-native-gesture-handler', () => {
  const ReactRuntime = require('react');
  return {FlatList: ReactRuntime.forwardRef((props: any, ref: any) => {
    ReactRuntime.useImperativeHandle(ref, () => ({scrollToOffset: mockScroll}));
    ReactRuntime.useEffect(() => {mockListMounts++;}, []);
    return ReactRuntime.createElement('PosterList', props,
      props.data.map((item: any, index: number) => ReactRuntime.createElement(ReactRuntime.Fragment,
        {key: props.keyExtractor(item, index)}, props.renderItem({item, index}))),
    );
  })};
});

const row = (provider: string, fullArtworkAndTitles?: boolean) => <Slider fullArtworkAndTitles={fullArtworkAndTitles} isLoading={false} title="Movies" filter="movies" providerValue={provider} scrollKey={provider + ':movies'} posts={[0, 1].map(index => ({title: provider + index, image: provider + index + '.jpg', link: provider + index, provider}))} />;
beforeEach(() => {mockListMounts = mockCardMounts = 0; mockNavigate.mockClear(); mockScroll.mockClear();});

it('bounds the phone poster window and routes presses to the newly bound provider/item', () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {tree = renderer.create(row('provider-A'));});
  act(() => tree.update(row('provider-B')));
  expect(mockListMounts).toBe(2);
  expect(mockCardMounts).toBe(4);
  const list = tree.root.findByType('PosterList');
  expect(list.props.windowSize).toBe(3);
  expect(list.props.maxToRenderPerBatch).toBe(4);
  const cards = tree.root.findAllByType('PosterCard');
  expect(cards[0].props.title).toBe('provider-B0');
  expect(cards[0].props.poster).toBe('provider-B0.jpg');
  act(() => cards[0].props.onPress());
  expect(mockNavigate).toHaveBeenCalledWith('Info', {link: 'provider-B0', provider: 'provider-B', poster: 'provider-B0.jpg'});
  act(() => tree.unmount());
});

it('restores each provider row offset after changing its list identity', () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {tree = renderer.create(row('offset-A'));});
  const save = (x: number) => {
    const list = tree.root.findByType('PosterList');
    act(() => list.props.onScrollBeginDrag());
    act(() => list.props.onScroll({nativeEvent: {contentOffset: {x}}}));
  };
  save(350);
  act(() => tree.update(row('offset-B')));
  expect(mockScroll).toHaveBeenLastCalledWith({offset: 0, animated: false});
  save(120);
  act(() => tree.update(row('offset-A')));
  expect(mockScroll).toHaveBeenLastCalledWith({offset: 350, animated: false});
  expect(mockListMounts).toBe(3);
  act(() => tree.unmount());
});

it('only opts cards and row alignment into full artwork and title wrapping when requested', () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {tree = renderer.create(row('provider-A'));});
  expect(tree.root.findAllByType('PosterCard').every(card => card.props.fullArtworkAndTitles === false)).toBe(true);
  act(() => tree.update(row('provider-A', true)));
  expect(tree.root.findAllByType('PosterCard').every(card => card.props.fullArtworkAndTitles === true)).toBe(true);
  expect(tree.root.findByType('PosterList').props.contentContainerStyle.alignItems).toBe('flex-start');
  expect(tree.root.findByType('PosterList').props.contentContainerStyle.paddingVertical).toBe(12);
  act(() => tree.unmount());
});


it('scales only an explicitly opted-in portrait Home lead shelf to the measured card width', () => {
  const previousWindow = Dimensions.get('window');
  const previousScreen = Dimensions.get('screen');
  let tree!: renderer.ReactTestRenderer;
  try {
    Dimensions.set({window: {...previousWindow, width: 393, height: 852},
      screen: {...previousScreen, width: 393, height: 852}});
    act(() => {tree = renderer.create(row('fixture', true));});
    expect(tree.root.findAllByType('PosterCard').map(card => card.props.width)).toEqual([124, 124]);
    act(() => tree.update(React.cloneElement(row('fixture', true), {homeLead: true})));
    expect(tree.root.findAllByType('PosterCard').map(card => card.props.width)).toEqual([100, 100]);
    expect(tree.root.findByType('PosterList').props.contentContainerStyle.paddingVertical).toBe(7);
  } finally {
    act(() => tree?.unmount());
    Dimensions.set({window: previousWindow, screen: previousScreen});
  }
});
