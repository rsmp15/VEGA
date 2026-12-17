type Layout = {
  columns: number;
  posterWidth: number;
};

/** Use the catalog's measured width, not the full window (tablets and TV can have a rail). */
export function getCinemaCatalogGrid(
  availableWidth: number,
  ratio: number,
  itemMargin: number,
): Layout {
  const width = Math.max(1, Math.floor(availableWidth));
  const landscape = ratio > 1.2;
  const target = landscape ? 160 : 100;
  const minimum = landscape ? (width < 328 ? 1 : 2) : width < 318 ? 2 : 3;
  const preferred = Math.max(
    minimum,
    Math.floor(width / (target + 2 * itemMargin)),
  );
  const columns = Math.min(
    preferred,
    Math.max(1, Math.floor(width / (1 + 2 * itemMargin))),
  );
  return {
    columns,
    posterWidth: Math.max(1, Math.floor(width / columns) - 2 * itemMargin),
  };
}
