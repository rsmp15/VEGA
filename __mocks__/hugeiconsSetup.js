// Native SVG surfaces are unavailable in the JavaScript test renderer.
jest.mock('@hugeicons/react-native', () => ({
  HugeiconsIcon: 'HugeiconsNative',
}));
