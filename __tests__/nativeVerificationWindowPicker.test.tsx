import React from 'react';
import {Platform} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import {Picker, Text} from '@expo/ui/swift-ui';
import VerificationWindowPreference from '../src/screens/settings/components/VerificationWindowPreference';
import SettingsChoiceDialog from '../src/components/ui/SettingsChoiceDialog';
import SettingsRow from '../src/components/ui/SettingsRow';
import {SettingsSearchAnchor} from '../src/components/ui/SettingsSearchTarget';
import {useVerificationConsentStore} from '../src/lib/zustand/verificationConsentStore';
import type {VerificationWindowPolicy} from '../src/lib/storage/SettingsStorage';

const title = 'Provider verification windows';
let mockPolicy: VerificationWindowPolicy = 'ask';
const mockSave = jest.fn((value: VerificationWindowPolicy) => { mockPolicy = value; });
let mockFocus: (() => void) | undefined;
let mockTV = false;
let mockNativeAvailable = true;
let mockFontScale = 1;
jest.mock('expo-modules-core', () => ({
  requireOptionalNativeModule: (name: string) =>
    name === 'ExpoUI' && mockNativeAvailable ? {} : null,
}));
jest.mock('react-native', () => {
  const rn = jest.requireActual('react-native');
  Object.defineProperty(rn, 'useWindowDimensions', {
    value: () => ({width: 390, height: 844, scale: 3, fontScale: mockFontScale}),
  });
  return rn;
});

jest.mock('../src/lib/storage/SettingsStorage', () => ({settingsStorage: {
  getVerificationWindowPolicy: () => mockPolicy,
  setVerificationWindowPolicy: (value: VerificationWindowPolicy) => mockSave(value),
}}));
jest.mock('@react-navigation/native', () => ({
  NavigationRouteContext: require('react').createContext(undefined),
  useFocusEffect: (callback: () => void) => { mockFocus = callback; },
}));
jest.mock('../src/lib/tv', () => ({get isTV() {return mockTV;}}));
jest.mock('../src/lib/tv/useTVNavFocusMemory', () => ({useSafeIsNavFocused: () => true}));
jest.mock('../src/lib/zustand/tvNavigationStore', () => ({}));
jest.mock('../src/components/tv', () => ({TVFocusable: 'TVFocusable'}));
jest.mock('../src/components/ui/Text', () => require('react-native').Text);
jest.mock('../src/components/ui/SettingsChoiceDialog', () => 'ChoiceDialog');
jest.mock('../src/screens/settings/components/NativeVerificationWindowPicker', () =>
  jest.requireActual('../src/screens/settings/components/NativeVerificationWindowPicker.ios'),
);
jest.mock('@expo/ui/swift-ui', () => ({Host: 'SwiftHost', Picker: 'SwiftPicker', Text: 'SwiftText'}));
jest.mock('@expo/ui/swift-ui/modifiers', () => ({
  pickerStyle: (style: string) => ({type: 'pickerStyle', style}),
  labelsHidden: () => ({type: 'labelsHidden'}),
  frame: (value: unknown) => ({type: 'frame', value}),
  tag: (value: string) => ({type: 'tag', value}),
  accessibilityLabel: (value: string) => ({type: 'accessibilityLabel', value}),
  accessibilityValue: (value: string) => ({type: 'accessibilityValue', value}),
  accessibilityHint: (value: string) => ({type: 'accessibilityHint', value}),
}));

let tree: renderer.ReactTestRenderer | undefined;
const mount = () => act(() => {tree = renderer.create(<VerificationWindowPreference />);});
const picker = () => tree!.root.findByType(Picker);

beforeEach(() => {
  mockPolicy = 'ask';
  mockSave.mockClear();
  mockFocus = undefined;
  mockTV = false;
  mockNativeAvailable = true;
  mockFontScale = 1;
  jest.replaceProperty(Platform, 'OS', 'ios');
  jest.spyOn(Platform, 'isTV', 'get').mockImplementation(() => mockTV);
});
afterEach(() => {
  if (tree) act(() => tree?.unmount());
  tree = undefined;
  jest.restoreAllMocks();
});

it('mounts the native menu with existing choices, initial selection and the real Settings search anchor', () => {
  mockPolicy = 'block';
  mount();

  expect(tree!.root.findByType(SettingsSearchAnchor).props.label).toBe(title);
  expect(tree!.root.findByType(SettingsRow).props.description).toContain('Blocking may stop some providers');
  expect(tree!.root.findByType(SettingsRow).props.onPress).toBeUndefined();
  expect(tree!.root.findAllByType(SettingsChoiceDialog)).toHaveLength(0);
  expect(picker().props).toMatchObject({
    label: title,
    selection: 'block',
    modifiers: expect.arrayContaining([
      {type: 'pickerStyle', style: 'menu'},
      {type: 'frame', value: {minWidth: 44, minHeight: 44, maxWidth: 130, alignment: 'trailing'}},
      {type: 'accessibilityLabel', value: title},
      {type: 'accessibilityValue', value: 'Block'},
    ]),
  });
  expect(picker().findAllByType(Text).map(node => [
    node.props.children,
    node.props.modifiers.find((modifier: {type: string}) => modifier.type === 'tag').value,
  ])).toEqual([['Ask each time', 'ask'], ['Always allow', 'allow'], ['Block', 'block']]);
  expect(mockSave).not.toHaveBeenCalled();
});

it('persists on explicit valid changes only and refreshes on focus without writing', () => {
  mount();
  act(() => picker().props.onSelectionChange('allow'));
  expect(mockSave.mock.calls).toEqual([['allow']]);
  expect(picker().props.selection).toBe('allow');

  act(() => picker().props.onSelectionChange('allow'));
  act(() => picker().props.onSelectionChange('unsupported'));
  expect(mockSave).toHaveBeenCalledTimes(1);

  mockPolicy = 'block';
  act(() => mockFocus?.());
  expect(picker().props.selection).toBe('block');
  expect(mockSave).toHaveBeenCalledTimes(1);

  mockPolicy = 'ask';
  act(() => useVerificationConsentStore.setState({requests: []}));
  expect(picker().props.selection).toBe('ask');
  expect(mockSave).toHaveBeenCalledTimes(1);
});

it.each([['android', false], ['ios', true]] as const)('keeps the legacy dialog on %s with TV=%s', (os, tv) => {
  jest.replaceProperty(Platform, 'OS', os);
  mockTV = tv;
  mount();
  expect(tree!.root.findAllByType(Picker)).toHaveLength(0);
  const row = tree!.root.findByType(SettingsRow);
  expect(tree!.root.findByType(SettingsSearchAnchor).props.label).toBe(title);
  act(() => row.props.onPress());
  const dialog = tree!.root.findByType(SettingsChoiceDialog);
  expect(dialog.props.selected).toBe('ask');
  act(() => dialog.props.onDismiss());
  expect(mockSave).not.toHaveBeenCalled();
  act(() => row.props.onPress());
  act(() => tree!.root.findByType(SettingsChoiceDialog).props.onSelect('block'));
  expect(mockSave.mock.calls).toEqual([['block']]);
  expect(tree!.root.findAllByType(SettingsChoiceDialog)).toHaveLength(0);
});


it('falls back on iOS when ExpoUI is missing or Dynamic Type needs more room', () => {
  mockNativeAvailable = false;
  mount();
  expect(tree!.root.findAllByType(Picker)).toHaveLength(0);
  act(() => tree!.root.findByType(SettingsRow).props.onPress());
  expect(tree!.root.findByType(SettingsChoiceDialog).props.selected).toBe('ask');

  mockNativeAvailable = true;
  mockFontScale = 1.7;
  act(() => tree!.update(<VerificationWindowPreference />));
  expect(tree!.root.findAllByType(Picker)).toHaveLength(0);
  expect(tree!.root.findByType(SettingsChoiceDialog).props.selected).toBe('ask');
  expect(mockSave).not.toHaveBeenCalled();
});
