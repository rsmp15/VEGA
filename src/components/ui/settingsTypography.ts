import {Platform, StyleSheet, type TextStyle} from 'react-native';
import {vegaFontFamily} from '../../theme/typography';

type SettingsWeight = '400' | '600' | '700' | '800';

export function settingsTypographyFor(platform: string) {
  const type = (
    fontSize: number,
    weight: SettingsWeight,
    letterSpacing = 0,
    face: 'display' | 'ui' = 'ui',
  ): TextStyle => {
    // Keep BitChord's sizes and tracking. iOS can use its system SF face; Android
    // uses the closest weight already shipped with VEGA (Inter / Inter Display).
    const androidWeight = weight === '800' ? '700' : weight === '600' ? '500' : weight;
    return {
      fontFamily: platform === 'ios' ? 'System' : vegaFontFamily(face, androidWeight, platform),
      fontSize,
      fontWeight: platform === 'android' ? androidWeight : weight,
      letterSpacing,
      lineHeight: undefined,
    };
  };

  return StyleSheet.create({
    title: type(34, '800', -0.8, 'display'),
    subpageTitle: type(22, '700', -0.4, 'display'),
    dialogTitle: type(20, '700', -0.3, 'display'),
    rowTitle: type(16, '400'),
    rowSubtitle: type(14, '400'),
    sectionLabel: type(11, '600'),
  });
}

export const settingsType = settingsTypographyFor(Platform.OS);
