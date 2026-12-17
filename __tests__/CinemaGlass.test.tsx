import React from 'react';
import {Platform, View} from 'react-native';
import {BlurView} from 'expo-blur';
import renderer, {act} from 'react-test-renderer';
import CinemaGlass from '../src/components/ui/CinemaGlass';

const mockTheme = {blurEnabled: true, glassIntensity: 3};
jest.mock('../src/lib/zustand/themeStore', () => ({
  __esModule: true,
  default: (select: (settings: typeof mockTheme) => unknown) => select(mockTheme),
}));
jest.mock('expo-blur', () => ({BlurView: 'TestNativeBlur'}));
jest.mock('react-native-linear-gradient', () => ({__esModule: true, default: 'TestGlassTint'}));
jest.mock('../src/lib/tv', () => ({isTV: false}));

describe('CinemaGlass', () => {
  let tree: renderer.ReactTestRenderer | undefined;
  const initialPlatform = Platform.OS;
  afterEach(async () => {
    await act(async () => tree?.unmount());
    Platform.OS = initialPlatform;
    mockTheme.blurEnabled = true;
    mockTheme.glassIntensity = 3;
    jest.restoreAllMocks();
  });

  it('reserves the capped live effect for an explicitly opted-in dark surface on iOS', async () => {
    Platform.OS = 'ios';
    await act(async () => {tree = renderer.create(<CinemaGlass dark live />);});
    expect(tree?.root.findByType(BlurView).props.intensity).toBe(55);
    expect(JSON.stringify(tree?.toJSON())).toContain('rgba(27,34,49,0.82)');
    await act(async () => tree?.update(<CinemaGlass dark />));
    expect(tree?.root.findAllByType(BlurView)).toHaveLength(0);
  });

  it('only uses Android live blur with a target and Android 12+', async () => {
    Platform.OS = 'android';
    const version = jest.spyOn(Platform, 'Version', 'get').mockReturnValue(33);
    const blurTarget = {current: {} as View};
    await act(async () => {tree = renderer.create(<CinemaGlass dark live blurTarget={blurTarget} />);});
    expect(tree?.root.findByType(BlurView).props.blurMethod).toBe('dimezisBlurViewSdk31Plus');
    version.mockReturnValue(30);
    await act(async () => tree?.update(<CinemaGlass dark live blurTarget={blurTarget} />));
    expect(tree?.root.findAllByType(BlurView)).toHaveLength(0);
  });

  it('keeps a solid light surface and no highlight or blur when Off', async () => {
    Platform.OS = 'ios';
    await act(async () => {tree = renderer.create(<CinemaGlass dark={false} intensity={0} live />);});
    const json = JSON.stringify(tree?.toJSON());
    expect(json).not.toContain('TestGlassTint');
    expect(json).not.toContain('TestNativeBlur');
    expect(json).toContain('rgb(227,235,248)');
  });

  it('changes contrast veil and highlight without live blur on an ordinary small button', async () => {
    Platform.OS = 'ios';
    await act(async () => {tree = renderer.create(<CinemaGlass dark={false} intensity={1} />);});
    const light = JSON.stringify(tree?.toJSON());
    await act(async () => tree?.update(<CinemaGlass dark={false} intensity={3} />));
    const strong = JSON.stringify(tree?.toJSON());
    expect(light).toContain('rgba(254,254,255,0.96)');
    expect(strong).toContain('rgba(254,254,255,0.82)');
    expect(light).not.toBe(strong);
    expect(strong).not.toContain('TestNativeBlur');
  });
});
