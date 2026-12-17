// The reference is 919×2048. Ratios preserve the composition rather than
// treating screenshot pixels as device points. Keep text and hit targets native.
export const MOVIE_ACTION_HEIGHT = 50;
export const MOVIE_PRIMARY_MIN_WIDTH = 169;
export const MOVIE_ACTION_GAP = 12;
export const MOVIE_CONTENT_INSET = 20;
export const MOVIE_TRAILER_GAP = 13;

export const getMovieHeroGeometry = (width: number, height: number, safeTop: number) => ({
  artworkHeight: Math.round(Math.min(564, width * 1.13, height * 0.512)),
  titleTop: Math.max(safeTop + 55, Math.round(Math.min(465, width * 0.952, height * 0.427))),
  artworkFreeTitleTop: safeTop + 55,
});

export const getMovieTrailerWidth = (width: number) =>
  Math.max(1, Math.min(428, Math.round(width * 0.613), width - MOVIE_CONTENT_INSET * 2));
