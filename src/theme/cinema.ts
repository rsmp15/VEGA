/** One vertical threshold for the hero and its scroll-visibility check. */
export const TV_HERO_HEIGHT = 410;
export const CINEMA_GUTTER = 20;
export const CINEMA_POSTER_RADIUS = 12;

/** Keep a shelf peeking below the feature on phones instead of filling the viewport. */
export function getCinemaHeroHeight(
  viewportHeight: number,
  fontScale: number,
  isTelevision: boolean,
): number {
  if (isTelevision) return TV_HERO_HEIGHT;
  const expandedType = fontScale >= 1.35 ? 40 : 0;
  const landscape = viewportHeight < 480;
  return landscape
    ? Math.max(300, Math.round(viewportHeight * 0.92)) + expandedType
    : Math.max(410, Math.min(550, Math.round(viewportHeight * 0.64))) +
        expandedType;
}
