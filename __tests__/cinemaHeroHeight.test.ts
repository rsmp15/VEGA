import {getCinemaHeroHeight} from '../src/theme/cinema';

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
