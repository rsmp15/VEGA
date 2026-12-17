import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Animated, Platform, Switch} from 'react-native';
import SettingsSwitchRow from '../src/components/ui/SettingsSwitchRow';
import {GlassControlContext} from '../src/theme/GlassControlContext';
import {AppMotionContext} from '../src/lib/hooks/AppMotionContext';
import type {GlassIntensity} from '../src/theme/glassMaterial';

let mockTV = false;
const mockHaptic = jest.fn();
jest.mock('../src/lib/tv', () => ({get isTV() {return mockTV;}}));
jest.mock('../src/lib/storage/SettingsStorage', () => ({settingsStorage: {isHapticFeedbackEnabled: () => false}}));
jest.mock('react-native-haptic-feedback', () => ({trigger: (...args: unknown[]) => mockHaptic(...args)}));
jest.mock('react-native-linear-gradient', () => 'GlassReflection');
jest.mock('../src/components/ui/Text', () => require('react-native').Text);
jest.mock('../src/components/ui/SettingsSearchTarget', () => ({SettingsSearchAnchor: ({children}: any) => children}));
jest.mock('../src/components/tv', () => {
  const React = require('react');
  const {View} = require('react-native');
  return {TVFocusable: React.forwardRef((props: any, ref: any) =>
    React.createElement(View, {...props, ref}, props.children({focused: true})))};
});
jest.mock('../src/theme/M3PaletteContext', () => ({useM3Colors: () => ({
  background: '#111219', primary: '#A7CAFA', onSurface: '#E1E3EB',
  onSurfaceVariant: '#B3B5BF', surfaceContainerHigh: '#242832',
  surfaceContainerHighest: '#323842', outlineVariant: '#434752',
})}));

const originalPlatform = Platform.OS;
let tree: renderer.ReactTestRenderer | undefined;
const event = (pageX: number) => ({nativeEvent: {pageX}});
const switchProps = () => tree!.root.findAllByProps({testID: 'glass-settings-switch'})
  .find(node => typeof node.props.onPress === 'function')!.props;

afterEach(() => {
  if (tree) act(() => tree!.unmount());
  tree = undefined;
  Platform.OS = originalPlatform;
  mockTV = false;
  jest.restoreAllMocks();
  mockHaptic.mockClear();
});

it.each(['android', 'ios'] as const)('persists activation through the %s settings row and restores it on remount', platform => {
  Platform.OS = platform;
  let saved = false;
  const writes: boolean[] = [];
  const Page = ({intensity = 2}: {intensity?: GlassIntensity}) => {
    const [value, setValue] = React.useState(saved);
    return (
      <GlassControlContext.Provider value={intensity}>
        <SettingsSwitchRow
          title="Reduce motion"
          value={value}
          onValueChange={next => {saved = next; writes.push(next); setValue(next);}}
        />
      </GlassControlContext.Provider>
    );
  };

  act(() => {tree = renderer.create(<Page />);});
  expect(tree!.root.findAllByType(Switch)).toHaveLength(0);
  expect(switchProps()).toMatchObject({
    accessibilityRole: 'switch', accessibilityLabel: 'Reduce motion', accessibilityState: {checked: false},
  });
  expect(tree!.root.findAllByProps({testID: 'glass-toggle-chrome'}).length).toBeGreaterThan(0);
  act(() => switchProps().onPress(event(50)));
  expect(writes).toEqual([true]);
  expect(switchProps().accessibilityState.checked).toBe(true);
  act(() => tree!.unmount());
  act(() => {tree = renderer.create(<Page />);});
  expect(switchProps().accessibilityState.checked).toBe(true);
  act(() => {
    if (platform === 'ios') switchProps().onAccessibilityTap();
    else switchProps().onAccessibilityAction({nativeEvent: {actionName: 'activate'}});
  });
  expect(writes).toEqual([true, false]);
  expect(mockHaptic).not.toHaveBeenCalled();
  act(() => tree!.update(<Page intensity={0} />));
  expect(tree!.root.findAllByProps({testID: 'glass-toggle-chrome'})).toHaveLength(0);
  expect(tree!.root.findAllByType(Switch)).toHaveLength(1);
});

it('preserves the existing directional iOS swipe, with reduced-motion static states', () => {
  Platform.OS = 'ios';
  const save = jest.fn();
  const spring = jest.spyOn(Animated, 'spring');
  const page = (value: boolean) => (
    <AppMotionContext.Provider value>
      <GlassControlContext.Provider value={2}>
        <SettingsSwitchRow title="Screen capture" value={value} onValueChange={save} />
      </GlassControlContext.Provider>
    </AppMotionContext.Provider>
  );
  act(() => {tree = renderer.create(page(false));});
  act(() => {switchProps().onPressIn(event(20)); switchProps().onPress(event(60));});
  expect(save).toHaveBeenCalledWith(true);
  act(() => tree!.update(page(true)));
  expect(switchProps().accessibilityState.checked).toBe(true);
  act(() => {switchProps().onPressIn(event(60)); switchProps().onPress(event(20));});
  expect(save).toHaveBeenCalledWith(false);
  expect(spring).not.toHaveBeenCalled();
});

it('preserves the TV D-pad focus target and activates exactly once', () => {
  Platform.OS = 'android';
  mockTV = true;
  const save = jest.fn();
  act(() => {
    tree = renderer.create(
      <GlassControlContext.Provider value={3}>
        <SettingsSwitchRow title="Pause while navigating" value={false} onValueChange={save} nextFocusUp={42} />
      </GlassControlContext.Provider>,
    );
  });
  expect(tree!.root.findAllByProps({testID: 'glass-toggle-chrome'})).toHaveLength(0);
  expect(tree!.root.findByType(Switch).props.disabled).toBe(true);
  const pressable = tree!.root.findAllByProps({accessibilityRole: 'switch'})
    .find(node => typeof node.props.onPress === 'function')!;
  expect(pressable.props.nextFocusUp).toBe(42);
  act(() => pressable.props.onPress());
  expect(save.mock.calls).toEqual([[true]]);
});
