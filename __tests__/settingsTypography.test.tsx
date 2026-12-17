import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {StyleSheet, Text, View, type TextStyle, type ViewStyle} from 'react-native';
import SettingsPageHeading from '../src/components/ui/SettingsPageHeading';
import SettingsSectionHeading from '../src/components/ui/SettingsSectionHeading';
import AndroidSettingsRow from '../src/components/ui/SettingsRow';
import IOSSettingsRow from '../src/components/ui/SettingsRow.ios';
import {settingsType} from '../src/components/ui/settingsTypography';

let mockTV = false;

jest.mock('../src/lib/tv', () => ({get isTV() {return mockTV;}}));
jest.mock('../src/lib/tv/constants', () => ({get isTV() {return mockTV;}}));
jest.mock('../src/components/tv', () => ({TVFocusable: 'TestFocusable'}));
jest.mock('../src/lib/tv/useTVNavFocusMemory', () => ({useSafeIsNavFocused: () => true}));
jest.mock('../src/components/ui/SettingsSearchTarget', () => ({
  SettingsSearchAnchor: ({children}: {children: React.ReactNode}) => children,
}));

it('matches the BitChord Settings heading and caption without disabling font scaling', () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <>
        <SettingsPageHeading title="Settings" />
        <SettingsSectionHeading title="Appearance & playback" />
      </>,
    );
  });
  const heading = (name: string) => tree.root.findAllByType(Text)
    .find(node => node.props.children === name)!;
  expect(StyleSheet.flatten<TextStyle>(heading('Settings').props.style)).toMatchObject({
    fontSize: 34, fontWeight: '800', letterSpacing: -0.8,
  });
  expect(StyleSheet.flatten<TextStyle>(heading('Appearance & playback').props.style)).toMatchObject({
    fontSize: 11, fontWeight: '600',
  });
  for (const name of ['Settings', 'Appearance & playback']) {
    expect(heading(name).props.accessibilityRole).toBe('header');
    expect(heading(name).props.allowFontScaling).not.toBe(false);
  }
  act(() => tree.unmount());
});

it.each([['Android', AndroidSettingsRow], ['iOS', IOSSettingsRow]] as const)(
  'matches BitChord row text on %s without shrinking the touch target',
  (_platform, Row) => {
    let tree!: renderer.ReactTestRenderer;
    const open = jest.fn();
    act(() => {
      tree = renderer.create(<Row title="Appearance" description="Theme and layout" onPress={open} />);
    });
    const label = (name: string) => tree.root.findAllByType(Text)
      .find(node => node.props.children === name)!;
    expect(StyleSheet.flatten<TextStyle>(label('Appearance').props.style)).toMatchObject({fontSize: 16, fontWeight: '400'});
    expect(StyleSheet.flatten<TextStyle>(label('Theme and layout').props.style)).toMatchObject({fontSize: 14, fontWeight: '400'});
    expect(label('Appearance').props.allowFontScaling).not.toBe(false);
    const retainsMinTouchTarget = tree.root.findAllByType(View).some(view =>
      view.props.className?.includes('min-h-[52px]') ||
      StyleSheet.flatten<ViewStyle>(view.props.style)?.minHeight === 52);
    expect(retainsMinTouchTarget).toBe(true);
    const action = tree.root.findAllByProps({accessibilityRole: 'button'})
      .find(node => typeof node.props.onPress === 'function')!;
    act(() => action.props.onPress());
    expect(open).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  },
);


it('uses the BitChord scales for subpages and Settings dialogs', () => {
  expect(settingsType.subpageTitle).toMatchObject({
    fontSize: 22, fontWeight: '700', letterSpacing: -0.4,
  });
  expect(settingsType.dialogTitle).toMatchObject({
    fontSize: 20, fontWeight: '700', letterSpacing: -0.3,
  });
});

it('retains the existing TV sizes', () => {
  mockTV = true;
  let tree!: renderer.ReactTestRenderer;
  try {
    act(() => {
      tree = renderer.create(
        <>
          <SettingsPageHeading title="Settings" />
          <SettingsSectionHeading title="Appearance & playback" />
        </>,
      );
    });
    const text = (name: string) => tree.root.findAllByType(Text)
      .find(node => node.props.children === name)!;
    expect(StyleSheet.flatten<TextStyle>(text('Settings').props.style).fontSize).toBe(32);
    expect(StyleSheet.flatten<TextStyle>(text('Appearance & playback').props.style).fontSize).toBe(12);
  } finally {
    act(() => tree?.unmount());
    mockTV = false;
  }
});
