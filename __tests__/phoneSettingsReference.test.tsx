import React from 'react';
import {Dimensions, StyleSheet, type ViewStyle} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import {phoneDownloadsGeometry, phoneSettingsGeometry} from '../src/components/ui/phoneReferenceMetrics';
import PhoneSettingsDestinations, {PhoneSettingsHeader} from '../src/screens/settings/components/PhoneSettingsDestinations';
import {ThemeBackdropDataContext} from '../src/theme/ThemeBackdropContext';

const buttons = (node: renderer.ReactTestInstance) => node.findAll(
  item => item.props?.accessibilityRole === 'button' && typeof item.props.onPress === 'function',
);
let mockBackground = '#000000';
jest.mock('../src/theme/M3PaletteContext', () => ({
  useM3Colors: () => ({
    background: mockBackground, surfaceContainer: '#D7DEE8', onSurface: '#222222',
    onSurfaceVariant: '#444444', outlineVariant: '#888888',
  }),
}));
jest.mock('../src/components/ui/SettingsSearchTarget', () => ({
  SettingsSearchAnchor: ({children}: {children: React.ReactNode}) => children,
}));

it('normalizes the original image bounds to a 390pt phone without shrinking tap targets', () => {
  expect(phoneSettingsGeometry(390)).toEqual({
    inset: 16, rowMinHeight: 53, radius: 13, iconInset: 18, textInset: 54,
  });
  expect(phoneSettingsGeometry(320).rowMinHeight).toBeGreaterThanOrEqual(48);
  expect(phoneDownloadsGeometry(390)).toEqual({
    inset: 26, headerTop: 74, headingToRows: 2, rowMinHeight: 83, posterWidth: 45, posterHeight: 67,
    artworkGap: 10, posterRadius: 7, actionInset: 19, actionDiameter: 29,
  });
});

it('renders the measured group and routes each row to existing VEGA functionality', () => {
  const window = Dimensions.get('window');
  const screen = Dimensions.get('screen');
  (Dimensions as any).set({window: {...window, width: 390}, screen: {...screen, width: 390}});
  const navigate = jest.fn();
  const onHome = jest.fn();
  let tree!: renderer.ReactTestRenderer;
  try {
    act(() => {
      tree = renderer.create(
        <>
          <PhoneSettingsHeader onHome={onHome}>{null}</PhoneSettingsHeader>
          <PhoneSettingsDestinations navigation={{navigate}} showAboutUpdates />
        </>,
      );
    });
    const group = tree.root.findAllByProps({testID: 'phone-settings-destination-group'})[0];
    const rows = buttons(group);
    expect(StyleSheet.flatten<ViewStyle>(group.props.style)).toMatchObject({
      borderRadius: 13, backgroundColor: '#1C1C1E',
    });
    const name = (row: renderer.ReactTestInstance) => row.props.accessibilityLabel;
    expect(rows.map(name)).toEqual([
      'Downloads', 'Player settings', 'Preferences', 'Appearance',
      'Provider Manager', 'Followed shows', 'Data management', 'About & updates',
    ]);
    expect(StyleSheet.flatten<ViewStyle>(rows[0].props.style({pressed: false}))).toMatchObject({
      minHeight: 53, paddingStart: 18, paddingEnd: 16,
    });
    act(() => rows.forEach(row => row.props.onPress()));
    expect(navigate.mock.calls).toEqual([
      ['DownloadsStack'], ['PlayerSettings'], ['Preferences'], ['Appearance'],
      ['Extensions'], ['FollowedShows'], ['DataManagement'], ['About'],
    ]);
    act(() => buttons(tree.root).find(row => name(row) === 'Back to Home')!.props.onPress());
    expect(onHome).toHaveBeenCalledTimes(1);
  } finally {
    act(() => tree?.unmount());
    (Dimensions as any).set({window, screen});
  }
});

it('keeps custom dark gradients and the light theme instead of applying reference black over them', () => {
  const navigate = jest.fn();
  let tree!: renderer.ReactTestRenderer;
  const content = <PhoneSettingsDestinations navigation={{navigate}} showAboutUpdates={false} />;
  try {
    mockBackground = '#F4F4FA';
    act(() => {tree = renderer.create(content);});
    const getSurface = () => StyleSheet.flatten<ViewStyle>(
      tree.root.findAllByProps({testID: 'phone-settings-destination-group'})[0].props.style,
    ).backgroundColor;
    expect(getSurface()).toBe('#D7DEE8');
    expect(buttons(tree.root).at(-1)!.props.accessibilityLabel).toBe('About Vega');
    mockBackground = '#161618';
    act(() => {tree.update(React.cloneElement(content));});
    expect(getSurface()).toBe('#D7DEE8');
    mockBackground = '#000000';
    act(() => {tree.update(
      <ThemeBackdropDataContext.Provider value={{ambientBackdrop: null, gradientColors: ['#121212', '#151520', '#0B0B14']}}>
        {content}
      </ThemeBackdropDataContext.Provider>,
    );});
    expect(getSurface()).toBe('#D7DEE8');
  } finally {
    act(() => tree?.unmount());
    mockBackground = '#000000';
  }
});
