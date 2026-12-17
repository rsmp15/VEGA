// Measured from the supplied screenshots; convert source pixels relative to
// an app viewport, never to the marketing frame, status bar, or device bezel.
type ImageRect = readonly [left: number, top: number, right: number, bottom: number];

export const settingsReference = {
  image: [919, 2048] as const,
  group: [38, 166, 881, 1541] as ImageRect,
  pitch: 125,
  radius: 31,
  panelStartToIcon: 42,
  panelStartToText: 127,
} as const;

export const downloadReference = {
  image: [847, 1525] as const,
  viewport: [76, 41, 725, 1456] as ImageRect,
  headingInk: [123, 181, 369, 219] as ImageRect,
  edit: [563, 176, 611, 225] as ImageRect,
  poster: [120, 254, 195, 365] as ImageRect,
  titleInk: [212, 287, 326, 308] as ImageRect,
  captionInk: [212, 316, 299, 333] as ImageRect,
  chevronInk: [673, 299, 685, 319] as ImageRect,
  dividerY: 378,
  pitch: 138,
} as const;

function referenceUnit(width: number, sourceWidth: number) {
  // Tune the narrow phone layout at a 390pt base without letting font/layout
  // measurements become tablet-sized or tiny in a split or rotated window.
  return Math.min(428, Math.max(320, width)) / sourceWidth;
}

export function phoneSettingsGeometry(width: number) {
  const s = referenceUnit(width, settingsReference.image[0]);
  return {
    inset: Math.round(settingsReference.group[0] * s),
    rowMinHeight: Math.max(48, Math.round(settingsReference.pitch * s)),
    radius: Math.round(settingsReference.radius * s),
    iconInset: Math.round(settingsReference.panelStartToIcon * s),
    textInset: Math.round(settingsReference.panelStartToText * s),
  };
}

export function phoneDownloadsGeometry(width: number) {
  const {viewport, poster, titleInk, pitch, edit} = downloadReference;
  const s = referenceUnit(width, viewport[2] - viewport[0]);
  const rowMinHeight = Math.max(64, Math.round(pitch * s));
  const posterHeight = Math.round((poster[3] - poster[1]) * s);
  const headerTop = Math.round(((edit[1] + edit[3]) / 2 - viewport[1]) * s) - 22;
  const firstPosterTop = Math.round((poster[1] - viewport[1]) * s);
  return {
    headerTop,
    headingToRows: Math.max(2, firstPosterTop - headerTop - 44 - Math.round((rowMinHeight - posterHeight) / 2)),
    inset: Math.round((poster[0] - viewport[0]) * s),
    rowMinHeight,
    posterWidth: Math.round((poster[2] - poster[0]) * s),
    posterHeight,
    artworkGap: Math.round((titleInk[0] - poster[2]) * s),
    posterRadius: Math.round(12 * s),
    actionInset: Math.round(31 * s),
    actionDiameter: Math.round((edit[2] - edit[0]) * s),
  };
}

// Reference colors apply only to VEGA’s default black canvas, never to a
// user-selected solid tone, gradient, ambient backdrop, or light theme.
export function isBlackReferenceCanvas(color: string) {
  return color === '#000000' || color === '#000';
}
