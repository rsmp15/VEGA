import {getCinemaCatalogGrid} from '../src/lib/cinemaCatalogGrid';

describe('cinema catalog grid', () => {
  it.each([
    [270, 2 / 3, 6, 2],
    [350, 2 / 3, 6, 3],
    [310, 16 / 9, 6, 1],
    [358, 16 / 9, 6, 2],
    [950, 16 / 9, 12, 5],
  ])('fits the measured %ipx catalog area', (width, ratio, margin, columns) => {
    const layout = getCinemaCatalogGrid(width, ratio, margin);
    expect(layout.columns).toBe(columns);
    expect((layout.posterWidth + 2 * margin) * columns).toBeLessThanOrEqual(
      width,
    );
  });
});
