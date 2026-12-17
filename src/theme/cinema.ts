/** One vertical threshold for the hero and its scroll-visibility check. */
export const TV_HERO_HEIGHT = 410;
export const CINEMA_GUTTER = 20;
export const CINEMA_POSTER_RADIUS = 10;

/** Keep a shelf peeking below the feature on phones instead of filling the viewport. */
export function getCinemaHeroHeight(
  viewportHeight: number,
  fontScale: number,
  isTelevision: boolean,
  viewportWidth?: number,
): number {
  if (isTelevision) return TV_HERO_HEIGHT;
  if (viewportWidth !== undefined && usesPortraitHomeHero(viewportWidth, viewportHeight, isTelevision)) {
    // Portrait measurements: 1,567 / 2,048 in the supplied full-screen
    // examples; leave a first shelf visible, even with larger system text.
    const enlargedType = fontScale >= 1.35 ? 36 : 0;
    return Math.min(Math.round(viewportHeight * 0.765) + enlargedType, viewportHeight - 120);
  }
  const expandedType = fontScale >= 1.35 ? 40 : 0;
  const landscape = viewportHeight < 480;
  return landscape
    ? Math.max(300, Math.round(viewportHeight * 0.92)) + expandedType
    : Math.max(410, Math.min(502, Math.round(viewportHeight * 0.56))) +
        expandedType;
}

export function usesPortraitHomeHero(width: number, height: number, tv: boolean): boolean {
  return !tv && width > 0 && width < 600 && height >= 480 && height >= width * 1.15;
}

export function portraitHomeAnchors(width: number, heroHeight: number) {
  return {
    gutter: Math.max(14, Math.round(width * 0.052)),
    contentBottom: Math.round(heroHeight * 0.113),
    indicatorBottom: Math.round(heroHeight * 0.031),
    primaryWidth: Math.max(140, Math.min(200, Math.round(width * 0.43))),
    markHeight: Math.max(48, Math.min(70, Math.round(heroHeight * 0.105))),
  };
}

/** Width of the first portrait Home shelf in the supplied phone viewport. */
export function homeLeadPosterWidth(viewportWidth: number): number {
  return Math.max(82, Math.min(124, Math.round(viewportWidth * 0.255)));
}

export function resolveHeroLibraryButton(portrait: boolean, configured: boolean, wasSet: boolean) {
  return configured || (portrait && !wasSet);
}

export function shouldUseHeroLibraryChooser(portrait: boolean, collectionCount: number) {
  return portrait || collectionCount !== 1;
}
