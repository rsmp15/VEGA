import React from 'react';
import {Platform, StyleSheet, Text} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import AppText from '../src/components/ui/Text';
import {
  M3_TYPE,
  nativeScriptTypography,
  vegaFontFamily,
} from '../src/theme/typography';

it('keeps editorial type distinct from readable interface text on both platforms', () => {
  expect(vegaFontFamily('ui', '400', 'ios')).toBe('Inter-Regular');
  expect(vegaFontFamily('display', '500', 'ios')).toBe('InterDisplay-Medium');
  expect(vegaFontFamily('display', '700', 'ios')).toBe('InterDisplay-Bold');
  expect(vegaFontFamily('ui', '500', 'android')).toBe('Inter');
  expect(vegaFontFamily('display', '700', 'android')).toBe('Inter Display');
  expect(M3_TYPE.headlineLargeEmphasized.fontWeight).toBe('700');
  expect(M3_TYPE.headlineLargeEmphasized.letterSpacing).toBeLessThan(0);
  expect(M3_TYPE.bodyLarge.lineHeight).toBeGreaterThan(24);
  expect(M3_TYPE.bodyLarge.fontWeight).toBe('400');
});

it('lets native fonts shape mixed Arabic, Indic, and CJK without extra tracking', () => {
  for (const text of [
    'Vega — مرحبًا',
    'मराठी चित्रपट',
    ['Episode 2: ', 'தமிழ்'],
    '東京の物語',
  ]) {
    expect(nativeScriptTypography(text)).toEqual({
      fontFamily: Platform.OS === 'android' ? 'sans-serif' : 'System',
      letterSpacing: 0,
    });
  }
  expect(nativeScriptTypography('Amélie, Pokémon, Αθήνα')).toBeUndefined();
});

it('leaves system text scaling enabled and keeps explicit styling overrides', () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <AppText
        role="headlineLargeEmphasized"
        maxFontSizeMultiplier={2}
        style={{color: 'purple'}}>
        मराठी चित्रपट
      </AppText>,
    );
  });
  const nativeText = tree.root.findByType(Text);
  expect(nativeText.props.allowFontScaling).not.toBe(false);
  expect(nativeText.props.maxFontSizeMultiplier).toBe(2);
  expect(StyleSheet.flatten(nativeText.props.style)).toMatchObject({
    color: 'purple',
    letterSpacing: 0,
    fontSize: 32,
  });
  act(() => tree.unmount());
});
