import React from 'react';
import {Image, TouchableOpacity} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import MediaPosterCard from '../src/components/MediaPosterCard';

jest.mock('nativewind/jsx-runtime', () => require('react/jsx-runtime'));
jest.mock('react-native', () => ({
  Image: 'TestPosterImage',
  View: 'TestView',
  Pressable: 'TestTVPressable',
  TouchableOpacity: 'TestTouchableOpacity',
}));
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: {View: 'TestAnimatedView'},
}));
jest.mock('@react-navigation/native', () => ({
  NavigationContext: require('react').createContext(undefined),
}));
jest.mock('../src/lib/tv/constants', () => ({isTV: false}));
jest.mock('../src/lib/tv/useTVRemote', () => ({useTVRemote: () => undefined}));
jest.mock('../src/lib/tv/useTVFocusBorderColor', () => ({
  useTVFocusBorderColor: () => '#AAC7FF',
}));
jest.mock('../src/lib/tv/useTVNavFocusMemory', () => ({
  useSafeIsNavFocused: () => true,
  useTVNavFocusMemory: () => ({
    preferredFocus: false,
    onFocus: () => undefined,
    onBlur: () => undefined,
  }),
}));
jest.mock('../src/components/ui/AppIcon', () => 'TestHugeicon');
jest.mock('../src/components/PosterCornerTag', () => ({
  PosterCornerTag: 'TestPosterCornerTag',
}));
jest.mock('../src/components/ui/Text', () => 'TestCaption');
jest.mock('../src/theme/M3PaletteContext', () => ({
  useM3Colors: () => ({
    onSurface: '#F7F7FA',
    onSurfaceVariant: '#CAD1DF',
    surfaceContainerHigh: '#2C3143',
    surfaceContainerHighest: '#383D4F',
    primary: '#AAC7FF',
    primaryContainer: '#455E90',
    onPrimaryContainer: '#ECF4FF',
  }),
}));

const title =
  'A deliberately long cinema title that needs more than one line in a narrow poster shelf';
const subtitle =
  'A deliberately long episode title that should also stay visible';

it.each([
  ['portrait', '2:3', 2 / 3],
  ['landscape', '16:9', 16 / 9],
  ['invalid tall provider frame', '1:10000', 2 / 3],
  ['extra wide provider banner', '20:1', 16 / 9],
])(
  'shows the full Home %s artwork with natural title wrapping',
  (_name, aspectRatio, ratio) => {
    const onPress = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <MediaPosterCard
          title={title}
          subtitle={subtitle}
          poster="https://images.example.test/fixture.png"
          width={124}
          aspectRatio={aspectRatio}
          fullArtworkAndTitles
          onPress={onPress}
        />,
      );
    });
    const image = tree.root.findByType(Image);
    expect(image.props.resizeMode).toBe('contain');
    expect(image.props.style.aspectRatio).toBe(ratio);
    expect(image.parent?.props.style.backgroundColor).toBe('transparent');
    const captions = tree.root.findAllByType('TestCaption' as any);
    expect(captions.map(caption => caption.props.children)).toEqual([
      title,
      subtitle,
    ]);
    captions.forEach(({props}) => {
      expect(props.numberOfLines).toBeUndefined();
      expect(props.ellipsizeMode).toBeUndefined();
      expect(props.style.backgroundColor).toBeUndefined();
    });
    act(() => tree.root.findByType(TouchableOpacity).props.onPress());
    expect(onPress).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  },
);

it('keeps Home captions unfilled when selected and keeps shared-card defaults off Home', () => {
  const props = {
    title,
    subtitle,
    poster: 'https://images.example.test/fixture.png',
    width: 124,
    selected: true,
    selectionMode: true,
    onPress: jest.fn(),
  };
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(<MediaPosterCard {...props} fullArtworkAndTitles />);
  });
  expect(
    tree.root.findByType(TouchableOpacity).props.style.backgroundColor,
  ).toBe('transparent');
  expect(tree.root.findByType(Image).parent?.props.style.borderWidth).toBe(2);
  expect(
    tree.root.findAllByType('TestCaption' as any)[0].props.style.color,
  ).toBe('#F7F7FA');

  act(() => tree.update(<MediaPosterCard {...props} />));
  expect(
    tree.root.findByType(TouchableOpacity).props.style.backgroundColor,
  ).toBe('#455E90');
  expect(tree.root.findByType(Image).props.resizeMode).toBe('cover');
  tree.root.findAllByType('TestCaption' as any).forEach(({props: caption}) => {
    expect(caption.numberOfLines).toBe(1);
    expect(caption.ellipsizeMode).toBe('tail');
  });
  act(() => tree.unmount());
});
