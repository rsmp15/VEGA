import React from 'react';
import {Platform} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import CinemaGlass from '../src/components/ui/CinemaGlass';

const mockTheme = {blurEnabled: true, blurStrength: 100};

jest.mock('../src/lib/zustand/themeStore', () => ({
  __esModule: true,
  default: (select: (settings: typeof mockTheme) => unknown) =>
    select(mockTheme),
}));
jest.mock('expo-blur', () => ({
  BlurView: 'TestNativeBlur',
}));
jest.mock('react-native-linear-gradient', () => ({
  __esModule: true,
  default: 'TestGlassTint',
}));

describe('CinemaGlass', () => {
  let tree: renderer.ReactTestRenderer | undefined;
  const initialPlatform = Platform.OS;

  afterEach(async () => {
    await act(async () => tree?.unmount());
    Platform.OS = initialPlatform;
    mockTheme.blurEnabled = true;
    mockTheme.blurStrength = 100;
  });

  it('uses native blur on iOS when enabled, with a dark contrast veil', async () => {
    Platform.OS = 'ios';
    await act(async () => {
      tree = renderer.create(<CinemaGlass dark />);
    });
    expect(tree?.root.findByProps({tint: 'dark'}).props.intensity).toBe(60);
    expect(JSON.stringify(tree?.toJSON())).toContain('rgba(16,20,32,0.92)');
  });

  it.each(['android', 'ios'] as const)(
    'keeps the visible light tint on %s without blur',
    async platform => {
      Platform.OS = platform;
      mockTheme.blurEnabled = platform === 'android';
      await act(async () => {
        tree = renderer.create(<CinemaGlass dark={false} />);
      });
      const json = JSON.stringify(tree?.toJSON());
      expect(json).not.toContain('TestNativeBlur');
      expect(json).toContain('rgba(255,255,255,0.94)');
    },
  );
});
