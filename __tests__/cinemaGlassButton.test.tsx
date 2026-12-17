import React from 'react';
import {Pressable, Text} from 'react-native';
import {withSpring} from 'react-native-reanimated';
import renderer, {act} from 'react-test-renderer';
import CinemaGlassButton from '../src/components/ui/CinemaGlassButton';

let mockReduced = false;
let mockIntensity = 2;
jest.mock('../src/lib/zustand/themeStore', () => ({
  __esModule: true,
  default: (select: (state: {glassIntensity: number}) => unknown) =>
    select({glassIntensity: mockIntensity}),
}));
jest.mock('../src/lib/hooks/useAppReducedMotion', () => ({
  useAppReducedMotion: () => mockReduced,
}));
jest.mock('../src/components/ui/CinemaGlass', () => 'CinemaGlass');
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: {createAnimatedComponent: (component: unknown) => component},
  useSharedValue: (initial: number) => require('react').useRef({
    value: initial,
    get() { return this.value; },
    set(next: number) { this.value = next; },
  }).current,
  useAnimatedStyle: (read: () => unknown) => read(),
  withSpring: jest.fn((value: number) => value),
}));
afterEach(() => {
  mockReduced = false;
  mockIntensity = 2;
  jest.clearAllMocks();
});

it.each([
  ['Balanced', false, 2, true],
  ['Off', false, 0, false],
  ['Reduce Motion', true, 3, false],
])('preserves the Watch options action and honors %s', (_title, reduce, intensity, springs) => {
  mockReduced = reduce;
  mockIntensity = intensity;
  const go = jest.fn();
  let tree!: renderer.ReactTestRenderer;
  act(() => {tree = renderer.create(<CinemaGlassButton accessibilityLabel="Watch options" onPress={go}><Text>Watch options</Text></CinemaGlassButton>);});
  const button = tree.root.findByType(Pressable);
  expect(button.props.accessibilityLabel).toBe('Watch options');
  expect(button.props.accessibilityRole).toBe('button');
  act(() => {
    button.props.onPressIn({});
    button.props.onPress();
    button.props.onPressOut({});
  });
  expect(go).toHaveBeenCalledTimes(1);
  expect((withSpring as jest.Mock).mock.calls.map(([value]) => value)).toEqual(springs ? [0.96, 1] : []);
  act(() => tree.unmount());
});
