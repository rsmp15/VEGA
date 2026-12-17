import {Platform, StyleSheet, type TextStyle} from 'react-native';

// Match the Settings type scale in BitChord 1189e6a. Use the device's system
// face for these weights (SF on iOS, native sans fallback on Android).
const fontFamily = Platform.select({ios: 'System', android: 'sans-serif'});

const type = (
  fontSize: number,
  fontWeight: TextStyle['fontWeight'],
  letterSpacing = 0,
): TextStyle => ({fontFamily, fontSize, fontWeight, letterSpacing, lineHeight: undefined});

export const settingsType = StyleSheet.create({
  title: type(34, '800', -0.8),
  subpageTitle: type(22, '700', -0.4),
  dialogTitle: type(20, '700', -0.3),
  rowTitle: type(16, '400'),
  rowSubtitle: type(14, '400'),
  sectionLabel: type(11, '600'),
});
