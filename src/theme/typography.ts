import {Platform, type TextStyle} from 'react-native';

type TypographyToken = Pick<
  TextStyle,
  'fontFamily' | 'fontSize' | 'fontWeight' | 'letterSpacing' | 'lineHeight'
>;
type Face = 'display' | 'ui';
type Weight = '400' | '500' | '700';

const IOS_FACES = {
  display: {
    '400': 'InterDisplay-Medium',
    '500': 'InterDisplay-Medium',
    '700': 'InterDisplay-Bold',
  },
  ui: {
    '400': 'Inter-Regular',
    '500': 'Inter-Medium',
    '700': 'Inter-Bold',
  },
} as const;

export const vegaFontFamily = (
  face: Face,
  weight: Weight,
  platform: string = Platform.OS,
): TextStyle['fontFamily'] =>
  platform === 'ios'
    ? IOS_FACES[face][weight]
    : platform === 'android'
      ? face === 'display'
        ? 'Inter Display'
        : 'Inter'
      : undefined;

const display = (
  fontSize: number,
  lineHeight: number,
  letterSpacing: number,
  fontWeight: Exclude<Weight, '400'> = '500',
): TypographyToken => ({
  fontFamily: vegaFontFamily('display', fontWeight),
  fontSize,
  lineHeight,
  letterSpacing,
  fontWeight,
});

const ui = (
  fontSize: number,
  lineHeight: number,
  letterSpacing: number,
  fontWeight: Weight = '400',
): TypographyToken => ({
  fontFamily: vegaFontFamily('ui', fontWeight),
  fontSize,
  lineHeight,
  letterSpacing,
  fontWeight,
});

// Inter does not cover these scripts. Let the platform select appropriately
// shaped glyphs, and do not impose editorial tracking on connected writing.
const NATIVE_SCRIPT =
  /[\u0590-\u109f\u1780-\u18af\u1cd0-\u1cff\u3040-\u30ff\u31f0-\u31ff\u3400-\u9fff\ua8e0-\ua8ff\uac00-\ud7af\uf900-\ufaff\ufb1d-\ufdff\ufe70-\ufeff\u{20000}-\u{3134f}]/u;
const NATIVE_SCRIPT_STYLE: TextStyle = {
  fontFamily: Platform.select({
    android: 'sans-serif',
    ios: 'System',
  }),
  letterSpacing: 0,
};

const hasNativeScript = (text: unknown): boolean =>
  typeof text === 'string'
    ? NATIVE_SCRIPT.test(text)
    : Array.isArray(text) && text.some(hasNativeScript);

export const nativeScriptTypography = (text: unknown): TextStyle | undefined =>
  hasNativeScript(text) ? NATIVE_SCRIPT_STYLE : undefined;

export const M3_TYPE = {
  displayLarge: display(57, 64, -1.3),
  displayMedium: display(45, 52, -1.05),
  displaySmall: display(36, 44, -0.75),
  headlineLarge: display(32, 40, -0.55),
  headlineMedium: display(28, 36, -0.4),
  headlineSmall: display(24, 32, -0.28),
  titleLarge: display(22, 28, -0.2),
  titleMedium: ui(16, 24, 0.05, '500'),
  titleSmall: ui(14, 20, 0.05, '500'),
  bodyLarge: ui(16, 25, 0.1),
  bodyMedium: ui(14, 21, 0.1),
  bodySmall: ui(12, 17, 0.15),
  labelLarge: ui(14, 20, 0.12, '500'),
  labelMedium: ui(12, 17, 0.18, '500'),
  labelSmall: ui(11, 16, 0.2, '500'),
  displayLargeEmphasized: display(57, 64, -1.3, '700'),
  displayMediumEmphasized: display(45, 52, -1.05, '700'),
  displaySmallEmphasized: display(36, 44, -0.75, '700'),
  headlineLargeEmphasized: display(32, 40, -0.55, '700'),
  headlineMediumEmphasized: display(28, 36, -0.4, '700'),
  headlineSmallEmphasized: display(24, 32, -0.28, '700'),
  titleLargeEmphasized: display(22, 28, -0.2, '700'),
  titleMediumEmphasized: ui(16, 24, 0.05, '700'),
  titleSmallEmphasized: ui(14, 20, 0.05, '700'),
  bodyLargeEmphasized: ui(16, 25, 0.1, '500'),
  bodyMediumEmphasized: ui(14, 21, 0.1, '500'),
  bodySmallEmphasized: ui(12, 17, 0.15, '500'),
  labelLargeEmphasized: ui(14, 20, 0.12, '700'),
  labelMediumEmphasized: ui(12, 17, 0.18, '700'),
  labelSmallEmphasized: ui(11, 16, 0.2, '700'),
} as const satisfies Record<string, TypographyToken>;

export type M3TypeRole = keyof typeof M3_TYPE;
