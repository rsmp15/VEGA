export const GLASS_INTENSITY_LABELS = ['Off', 'Light', 'Balanced', 'Strong'] as const;

export type GlassIntensity = 0 | 1 | 2 | 3;

export const DEFAULT_GLASS_INTENSITY: GlassIntensity = 2;

export function normalizeGlassIntensity(value: unknown): GlassIntensity {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_GLASS_INTENSITY;
  }
  return Math.min(3, Math.max(0, Math.round(value))) as GlassIntensity;
}

export function restoreGlassIntensity(current: unknown, legacyBlur: unknown): GlassIntensity {
  if (typeof current === 'number' && Number.isFinite(current)) {
    return normalizeGlassIntensity(current);
  }
  if (typeof legacyBlur === 'number' && Number.isFinite(legacyBlur)) {
    return legacyBlur <= 28 ? 1 : legacyBlur >= 76 ? 3 : DEFAULT_GLASS_INTENSITY;
  }
  return DEFAULT_GLASS_INTENSITY;
}

const PROFILES = [
  {blur: 0, tint: 1, rim: 0, highlight: 0, selection: 0.15},
  {blur: 18, tint: 0.96, rim: 0.09, highlight: 0.05, selection: 0.16},
  {blur: 36, tint: 0.89, rim: 0.17, highlight: 0.10, selection: 0.20},
  {blur: 55, tint: 0.82, rim: 0.27, highlight: 0.17, selection: 0.25},
] as const;

export function canUseGlassBackdrop(
  platform: string,
  platformVersion: string | number,
  television: boolean,
) {
  return !television && (platform === 'ios' || (platform === 'android' && Number(platformVersion) >= 31));
}

export function glassMaterial(
  raw: unknown,
  dark: boolean,
  allowBackdropBlur = false,
) {
  const intensity = normalizeGlassIntensity(raw);
  const {blur, tint, rim, highlight, selection} = PROFILES[intensity];
  const [top, bottom, edge, specular] = dark
    ? ['27,34,49', '13,18,30', '221,235,255', '234,244,255']
    : ['254,254,255', '227,235,248', '61,84,115', '255,255,255'];
  const topFill = intensity === 0 ? bottom : top;
  return {
    intensity,
    enabled: intensity !== 0,
    blur: allowBackdropBlur ? blur : 0,
    tint,
    fill: `rgb(${bottom})`,
    top: `rgba(${topFill},${tint})`,
    bottom: `rgba(${bottom},${Math.min(1, tint + 0.07)})`,
    rim: `rgba(${edge},${rim})`,
    highlight: `rgba(${specular},${highlight})`,
    selection: `rgba(${dark ? '255,255,255' : '23,38,64'},${dark ? selection : selection * 0.62})`,
    selectionHighlight: `rgba(${specular},${highlight * 0.62})`,
  };
}

// Ambient palettes supply rgba tones. Reuse their artwork hue while applying
// the shared opacity floor rather than layering two contrast veils.
export function withGlassAlpha(color: string, alpha: number) {
  const rgb = color.match(/^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*[\d.]+\s*\)$/i);
  return rgb ? `rgba(${rgb[1]},${rgb[2]},${rgb[3]},${alpha})` : color;
}
