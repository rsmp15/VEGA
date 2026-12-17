import React from 'react';
import {TextInput} from 'react-native';
import {withSpring, withTiming} from 'react-native-reanimated';
import renderer, {act} from 'react-test-renderer';
import GlassSearchField from '../src/components/search/GlassSearchField';
import type {SearchFieldRef} from '../src/components/ui/SearchField';

let mockIsTV = false;
let mockReduceMotion = false;
let mockIntensity = 2;

jest.mock('nativewind/jsx-runtime', () => require('react/jsx-runtime'));

jest.mock('../src/lib/tv', () => ({
  get isTV() {
    return mockIsTV;
  },
}));
jest.mock('../src/lib/hooks/useAppReducedMotion', () => ({
  useAppReducedMotion: () => mockReduceMotion,
}));
jest.mock('../src/lib/zustand/themeStore', () => ({
  __esModule: true,
  default: (read: (state: {glassIntensity: number}) => unknown) =>
    read({glassIntensity: mockIntensity}),
}));
jest.mock('../src/theme/M3PaletteContext', () => ({
  useM3Colors: () => ({
    background: '#151722',
    primary: '#AAC7FF',
    outlineVariant: '#60677B',
    surfaceContainerHigh: '#2C3143',
    onSurface: '#F7F7FA',
    onSurfaceVariant: '#CAD1DF',
  }),
}));
jest.mock('../src/components/ui/SearchField', () => 'TestTVField');
jest.mock('../src/components/ui/CinemaGlass', () => 'TestGlass');
jest.mock('../src/components/ui/CinemaGlassButton', () => 'TestGlassButton');
jest.mock('../src/components/ui/AppIcon', () => 'TestHugeicon');
jest.mock('react-native', () => ({
  View: 'TestView',
  TextInput: 'TestTextInput',
  findNodeHandle: (node: {handle?: number} | null) => node?.handle ?? null,
  StyleSheet: {
    create: (style: unknown) => style,
    absoluteFill: {position: 'absolute', top: 0, right: 0, bottom: 0, left: 0},
    hairlineWidth: 1,
  },
}));
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: {View: 'TestAnimatedView'},
  FadeIn: {duration: (duration: number) => ({duration})},
  useSharedValue: (value: number) =>
    require('react').useRef({
      current: value,
      get() {
        return this.current;
      },
      set(next: number) {
        this.current = next;
      },
    }).current,
  useAnimatedStyle: (read: () => unknown) => read(),
  withSpring: jest.fn((value: number) => value),
  withTiming: jest.fn((value: number) => value),
}));

afterEach(() => {
  mockIsTV = false;
  mockReduceMotion = false;
  mockIntensity = 2;
  jest.clearAllMocks();
});

it('keeps a native editable field, focus handle, submit and separate clear action', () => {
  const onChangeText = jest.fn();
  const onSubmit = jest.fn();
  const onClear = jest.fn();
  const onFocusChange = jest.fn();
  const onNodeHandle = jest.fn();
  const focus = jest.fn();
  const blur = jest.fn();
  const ref = React.createRef<SearchFieldRef>();
  const props = {
    value: '',
    placeholder: 'Search movies',
    onChangeText,
    onSubmit,
    onClear,
    onFocusChange,
    onNodeHandle,
  };
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(<GlassSearchField ref={ref} {...props} />, {
      createNodeMock: () => ({focus, blur, handle: 42}),
    });
  });

  const input = tree.root.findByType(TextInput);
  expect(input.props.accessibilityLabel).toBe('Search movies');
  expect(input.props.returnKeyType).toBe('search');
  expect(tree.root.findAllByType('TestGlassButton' as any)).toHaveLength(0);
  act(() => {
    ref.current?.focus();
    input.props.onLayout({});
    input.props.onFocus();
    input.props.onChangeText('Interstellar');
    input.props.onSubmitEditing({nativeEvent: {text: 'Interstellar'}});
  });
  expect(ref.current?.getNodeHandle()).toBe(42);
  expect(onNodeHandle).toHaveBeenCalledWith(42);
  expect(focus).toHaveBeenCalledTimes(1);
  expect(onFocusChange).toHaveBeenCalledWith(true);
  expect(onChangeText).toHaveBeenCalledWith('Interstellar');
  expect(onSubmit).toHaveBeenCalledWith('Interstellar');

  act(() =>
    tree.update(<GlassSearchField ref={ref} {...props} value="Interstellar" />),
  );
  const clear = tree.root.findByType('TestGlassButton' as any);
  expect(clear.props.accessibilityLabel).toBe('Clear search');
  act(() => clear.props.onPress());
  expect(onChangeText).toHaveBeenLastCalledWith('');
  expect(onClear).toHaveBeenCalledTimes(1);
  act(() => {
    ref.current?.blur();
    input.props.onBlur();
  });
  expect(blur).toHaveBeenCalledTimes(1);
  expect(onFocusChange).toHaveBeenLastCalledWith(false);
  act(() => tree.unmount());
});

it.each([
  ['Balanced', 2, false, true],
  ['Light', 1, false, true],
  ['Off', 0, false, false],
  ['Reduce Motion', 3, true, false],
])(
  'preserves focus feedback and honors %s motion',
  (_name, intensity, reduced, animated) => {
    mockIntensity = intensity;
    mockReduceMotion = reduced;
    const onClear = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <GlassSearchField
          value="one"
          onChangeText={jest.fn()}
          onSubmit={jest.fn()}
          onClear={onClear}
        />,
      );
    });
    expect(tree.root.findAllByType('TestGlass' as any)).toHaveLength(
      intensity === 0 ? 0 : 1,
    );
    expect(
      tree.root.findByProps({testID: 'search-glass-focus-ring'}),
    ).toBeDefined();
    const input = tree.root.findByType(TextInput);
    act(() => input.props.onFocus());
    act(() => {
      input.props.onPressIn({});
      input.props.onPressOut({});
    });
    expect(
      (withSpring as jest.Mock).mock.calls.map(([value]) => value),
    ).toEqual(animated ? [1.02, 1] : []);
    expect(
      (withTiming as jest.Mock).mock.calls.map(([value]) => value),
    ).toEqual(animated ? [0, 1] : []);
    const enterAnimations = tree.root
      .findAllByType('TestAnimatedView' as any)
      .filter(view => !!view.props.entering);
    expect(enterAnimations).toHaveLength(animated ? 1 : 0);
    act(() => tree.unmount());
  },
);

it('keeps TV on the existing field and forwards its D-pad destinations', () => {
  mockIsTV = true;
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <GlassSearchField
        value="one"
        onChangeText={jest.fn()}
        onSubmit={jest.fn()}
        nextFocusDown={13}
        nextFocusRight={17}
      />,
    );
  });
  const adapter = tree.root.findByType('TestTVField' as any);
  expect(adapter.props.nextFocusDown).toBe(13);
  expect(adapter.props.nextFocusRight).toBe(17);
  expect(tree.root.findAllByType(TextInput)).toHaveLength(0);
  expect(withSpring).not.toHaveBeenCalled();
  act(() => tree.unmount());
});
