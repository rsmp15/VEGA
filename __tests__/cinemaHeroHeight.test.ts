import {getCinemaHeroHeight, portraitHomeAnchors, usesPortraitHomeHero, resolveHeroLibraryButton, shouldUseHeroLibraryChooser, homeLeadPosterWidth} from '../src/theme/cinema';

describe('cinematic hero sizing', () => {
  it.each([640, 740, 844, 933])('leaves space for shelves on a %idp phone', height => {
    expect(getCinemaHeroHeight(height, 1, false)).toBeLessThan(height - 125);
  });

  it('allows additional room for enlarged text and leaves TV layout unchanged', () => {
    expect(getCinemaHeroHeight(844, 1.5, false)).toBeGreaterThan(
      getCinemaHeroHeight(844, 1, false),
    );
    expect(getCinemaHeroHeight(1080, 1.5, true)).toBe(410);
  });

  it('fits typical phone landscape heights', () => {
    expect(getCinemaHeroHeight(390, 1, false)).toBeLessThan(390);
  });
});


it('uses measured portrait anchors and leaves the first shelf visible at different sizes', () => {
  const width = 393;
  const size = getCinemaHeroHeight(852, 1, false, width);
  expect(size).toBe(652);
  expect(portraitHomeAnchors(width, size)).toEqual({
    gutter: 20, primaryWidth: 169, contentBottom: 74, indicatorBottom: 20, markHeight: 68,
  });
  expect(getCinemaHeroHeight(640, 1.6, false, 320)).toBe(520);
  expect(usesPortraitHomeHero(852, 393, false)).toBe(false);
  expect(usesPortraitHomeHero(700, 1060, false)).toBe(false);
  expect(getCinemaHeroHeight(1080, 1, true, 1920)).toBe(410);
});


it('defaults the portrait save only when unset, and asks the chooser in portrait without changing the legacy shortcut', () => {
  expect(resolveHeroLibraryButton(true, false, false)).toBe(true);
  expect(resolveHeroLibraryButton(true, false, true)).toBe(false);
  expect(resolveHeroLibraryButton(true, true, true)).toBe(true);
  expect(resolveHeroLibraryButton(false, false, false)).toBe(false);
  expect(shouldUseHeroLibraryChooser(true, 1)).toBe(true);
  expect(shouldUseHeroLibraryChooser(false, 1)).toBe(false);
  expect(shouldUseHeroLibraryChooser(false, 2)).toBe(true);
  expect(homeLeadPosterWidth(393)).toBe(100);
});
