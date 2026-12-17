import React from 'react';
import {Platform} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import {Slider} from '@expo/ui/jetpack-compose';
import {BlurView} from 'expo-blur';
import GlassAppearanceSettings from '../src/screens/settings/components/GlassAppearanceSettings';

const mockSet = jest.fn();
const mockSetBlur = jest.fn();
let mockTV = false;
let mockTheme = {glassIntensity: 2, blurEnabled: true, setGlassIntensity: mockSet, setBlurEnabled: mockSetBlur};
jest.mock('../src/lib/zustand/themeStore', () => ({
  __esModule: true, default: (pick: (s: typeof mockTheme) => unknown) => pick(mockTheme),
}));
jest.mock('@expo/ui/jetpack-compose', () => ({
  Host: 'TestHost', Slider: 'TestSlider', Switch: 'TestSwitch',
}));
jest.mock('@expo/ui/jetpack-compose/modifiers', () => ({fillMaxWidth: () => ({})}));
jest.mock('expo-blur', () => ({BlurView: 'TestNativeBlur', BlurTargetView: 'TestBlurTarget'}));
jest.mock('react-native-linear-gradient', () => ({__esModule: true, default: 'TestGlassTint'}));
jest.mock('../src/lib/tv', () => ({get isTV() {return mockTV;}}));
jest.mock('../src/lib/tv/constants', () => ({get isTV() {return mockTV;}}));
jest.mock('../src/components/tv/TVFocusable', () => ({TVFocusable: 'TestFocusable'}));
jest.mock('../src/components/ui/Text', () => require('react-native').Text);
jest.mock('../src/components/ui/AppIcon', () => 'TestIcon');
jest.mock('../src/components/ui/SettingsSwitchRow', () => 'TestSwitchRow');
jest.mock('../src/components/ui/SettingsSearchTarget', () => ({
  SettingsSearchAnchor: 'TestSearchAnchor',
}));
jest.mock('../src/lib/storage', () => ({
  settingsStorage: {isHapticFeedbackEnabled: () => false},
}));
jest.mock('react-native-haptic-feedback', () => ({trigger: jest.fn()}));

const initialPlatform = Platform.OS;
let tree: renderer.ReactTestRenderer | undefined;
afterEach(() => {
  if (tree) act(() => tree?.unmount());
  tree = undefined;
  Platform.OS = initialPlatform;
  mockTV = false;
  mockTheme = {...mockTheme, glassIntensity: 2, blurEnabled: true};
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

it('previews a new material immediately but saves only once at slider release', () => {
  Platform.OS = 'ios';
  act(() => {tree = renderer.create(<GlassAppearanceSettings />);});
  expect(tree?.root.findByType(Slider).props.value).toBe(2);
  expect(tree?.root.findByType(BlurView).props.intensity).toBe(36);
  act(() => tree?.root.findByType(Slider).props.onValueChange(3));
  expect(mockSet).not.toHaveBeenCalled();
  expect(tree?.root.findByType(Slider).props.value).toBe(3);
  expect(tree?.root.findByType(BlurView).props.intensity).toBe(55);
  const changedLabel = tree?.root.findAllByProps({accessibilityLabel: 'Glass intensity: Strong'});
  expect(changedLabel?.length).toBeGreaterThan(0);
  act(() => tree?.root.findByType(Slider).props.onValueChangeFinished());
  expect(mockSet.mock.calls).toEqual([[3]]);
  act(() => tree?.root.findByType(Slider).props.onValueChange(0));
  expect(tree?.root.findAllByType(BlurView)).toHaveLength(0);
  expect(JSON.stringify(tree?.toJSON())).toContain('rgb(13,18,30)');
  act(() => tree?.root.findByType(Slider).props.onValueChangeFinished());
  expect(mockSet.mock.calls).toEqual([[3], [0]]);
});

it('keeps a transparent glass finish while the separate safety toggle blocks native blur', () => {
  Platform.OS = 'ios';
  mockTheme.blurEnabled = false;
  act(() => {tree = renderer.create(<GlassAppearanceSettings />);});
  act(() => tree?.root.findByType(Slider).props.onValueChange(3));
  expect(tree?.root.findAllByType(BlurView)).toHaveLength(0);
  expect(JSON.stringify(tree?.toJSON())).toContain('rgba(27,34,49,0.82)');
});

it('adjusts and persists with the TV increment buttons without mounting blur or the touch slider', () => {
  mockTV = true;
  act(() => {tree = renderer.create(<GlassAppearanceSettings />);});
  expect(tree?.root.findAllByType(BlurView)).toHaveLength(0);
  expect(tree?.root.findAllByType(Slider)).toHaveLength(0);
  act(() => tree?.root.findByProps({accessibilityLabel: 'Increase Glass intensity, current: Balanced'}).props.onPress());
  expect(mockSet.mock.calls).toEqual([[3]]);
  act(() => tree?.root.findByProps({accessibilityLabel: 'Decrease Glass intensity, current: Strong'}).props.onPress());
  expect(mockSet.mock.calls).toEqual([[3], [2]]);
});
