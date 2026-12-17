import React from 'react';
import {View} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import * as Brightness from 'expo-brightness';
import {VolumeManager} from 'react-native-volume-manager';
import Gestures from '../src/components/media-console/components/Gestures';
import {surfacePanAxis, surfaceScrubTime} from '../src/lib/player/surfaceScrub';
import {playbackTimeline} from '../src/lib/player/liveTimeline';

jest.mock('../src/components/ui/AppIcon', () => () => null);
jest.mock('../src/lib/storage', () => ({settingsStorage: {isHapticFeedbackEnabled: () => false}}));
jest.mock('react-native-haptic-feedback', () => ({trigger: jest.fn()}));
jest.mock('expo-brightness', () => ({
  getBrightnessAsync: jest.fn(async () => 0.5),
  setBrightnessAsync: jest.fn(async () => undefined),
}));
jest.mock('react-native-volume-manager', () => ({
  VolumeManager: {
    addVolumeListener: jest.fn(() => ({remove: jest.fn()})),
    getVolume: jest.fn(async () => ({volume: 0.5})),
    setVolume: jest.fn(async () => undefined),
  },
}));
jest.mock('react-native-reanimated', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: {View: require('react-native').View},
    useSharedValue: (value: unknown) => React.useRef({value}).current,
    useAnimatedStyle: (style: () => unknown) => style(),
    withTiming: (value: unknown) => value,
    withSequence: (value: unknown) => value,
    withDelay: (_ms: number, value: unknown) => value,
    runOnJS: (cb: unknown) => cb,
    cancelAnimation: jest.fn(),
  };
});
jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const {View} = require('react-native');
  const build = (kind: string) => {
    const handlers: Record<string, (...args: unknown[]) => unknown> = {};
    const options: Record<string, unknown> = {};
    const gesture = {kind, handlers, options};
    const methods = ['enabled', 'maxPointers', 'minDistance', 'shouldCancelWhenOutside',
      'onTouchesDown', 'onTouchesMove', 'onTouchesUp', 'onTouchesCancelled', 'onStart',
      'onUpdate', 'onFinalize', 'onBegin', 'maxDuration', 'maxDistance', 'onEnd'];
    methods.forEach(method => {
      (gesture as any)[method] = (arg: (...args: unknown[]) => unknown) => {
        if (method.startsWith('on')) handlers[method] = arg;
        else options[method] = arg;
        return gesture;
      };
    });
    return gesture;
  };
  return {
    GestureDetector: (props: Record<string, unknown>) => React.createElement('MockGestureDetector', props, props.children),
    GestureHandlerRootView: View,
    Gesture: {Pan: () => build('pan'), Pinch: () => build('pinch'), Tap: () => build('tap'),
      Simultaneous: (...gestures: unknown[]) => gestures},
  };
});

const point = (x = 100, y = 50, count = 1) => ({
  numberOfTouches: count,
  allTouches: [{x, y}, ...(count > 1 ? [{x: x + 20, y}] : [])],
});
const movement = (dx: number, dy: number, x = 100) => ({
  translationX: dx, translationY: dy, x: x + dx,
});

const mount = async (overrides: Partial<React.ComponentProps<typeof Gestures>> = {}) => {
  let tree!: renderer.ReactTestRenderer;
  const props = {
    maxVolume: 1,
    onVolumeBoostChange: jest.fn(),
    forward: jest.fn(),
    rewind: jest.fn(),
    togglePlayPause: jest.fn(),
    doubleTapTime: 200,
    toggleControls: jest.fn(),
    tapActionTimeout: {current: null},
    tapAnywhereToPause: false,
    rewindTime: 10,
    showControls: false,
    disableGesture: false,
    setPlayback: jest.fn(),
    clearControlTimeout: jest.fn(),
    setControlTimeout: jest.fn(),
    zoomScale: {value: 1} as any,
    zoomStartScale: {value: 1} as any,
    surfaceScrubId: {value: 0} as any,
    surfaceScrubEnabled: true,
    onSurfaceScrubStart: jest.fn(),
    onSurfaceScrubUpdate: jest.fn(),
    onSurfaceScrubFinish: jest.fn(),
    ...overrides,
  };
  await act(async () => { tree = renderer.create(<Gestures {...props} />); });
  const detector = () => tree.root.findByType('MockGestureDetector' as any);
  const dispatch = (kind: string, fn: string, ...args: unknown[]) => {
    const gesture = detector().props.gesture.find((entry: any) => entry.kind === kind);
    act(() => { gesture.handlers[fn](...args); });
  };
  const setWidth = (width: number) => {
    act(() => detector().findAllByType(View).find(v => v.props.onLayout)?.props.onLayout({nativeEvent: {layout: {width}}}));
  };
  setWidth(400);
  return {props, dispatch, setWidth, unmount: () => act(() => tree.unmount()), detector};
};

beforeEach(() => { jest.useFakeTimers(); jest.clearAllMocks(); });
afterEach(() => jest.useRealTimers());

it('locks the horizontal axis, does not adjust volume or brightness, and emits the release coordinate', async () => {
  const {props, dispatch, unmount} = await mount();
  try {
    dispatch('pan', 'onTouchesDown', point());
    dispatch('pan', 'onUpdate', movement(15, 12));
    expect(props.onSurfaceScrubStart).not.toHaveBeenCalled();
    dispatch('pan', 'onUpdate', movement(20, 4));
    dispatch('pan', 'onUpdate', movement(55, 60));
    expect(props.onSurfaceScrubUpdate).toHaveBeenCalledTimes(1);
    act(() => jest.advanceTimersByTime(34));
    dispatch('pan', 'onUpdate', movement(80, 100));
    expect(props.onSurfaceScrubStart).toHaveBeenCalledTimes(1);
    expect(props.onSurfaceScrubUpdate).toHaveBeenLastCalledWith(1, 0.2);
    expect(props.onSurfaceScrubFinish).not.toHaveBeenCalled();
    expect(Brightness.setBrightnessAsync).not.toHaveBeenCalled();
    expect(VolumeManager.setVolume).not.toHaveBeenCalled();
    dispatch('pan', 'onFinalize', movement(100, 100), true);
    expect(props.onSurfaceScrubFinish).toHaveBeenCalledWith(1, 0.25);
  } finally { unmount(); }
});

it('cancels on multi-touch or relayout instead of committing; pinch still zooms', async () => {
  const {props, dispatch, unmount, setWidth} = await mount();
  try {
    dispatch('pan', 'onTouchesDown', point());
    dispatch('pan', 'onUpdate', movement(60, 0));
    dispatch('pan', 'onTouchesDown', point(100, 50, 2));
    dispatch('pinch', 'onStart');
    dispatch('pinch', 'onUpdate', {scale: 1.5});
    dispatch('pan', 'onFinalize', movement(100, 0), true);
    expect(props.onSurfaceScrubFinish).toHaveBeenCalledTimes(1);
    expect(props.onSurfaceScrubFinish).toHaveBeenCalledWith(1, null);
    expect(props.zoomScale.value).toBe(1.5);

    dispatch('pan', 'onTouchesDown', point());
    dispatch('pan', 'onUpdate', movement(60, 0));
    setWidth(600);
    dispatch('pan', 'onFinalize', movement(100, 0), true);
    expect(props.onSurfaceScrubFinish).toHaveBeenLastCalledWith(2, null);
  } finally { unmount(); }
});

it('does not scrub on the blocked surface; vertical brightness and normal taps still work', async () => {
  const {props, dispatch, unmount} = await mount({surfaceScrubEnabled: false});
  try {
    dispatch('pan', 'onTouchesDown', point());
    dispatch('pan', 'onUpdate', movement(50, 2));
    dispatch('pan', 'onFinalize', movement(60, 0), true);
    expect(props.onSurfaceScrubStart).not.toHaveBeenCalled();
    dispatch('pan', 'onTouchesDown', point());
    dispatch('pan', 'onUpdate', movement(2, -60));
    dispatch('pan', 'onFinalize', movement(2, -60), true);
    expect(Brightness.setBrightnessAsync).toHaveBeenLastCalledWith(expect.any(Number));
    dispatch('tap', 'onBegin');
    dispatch('tap', 'onEnd', {x: 100, y: 50}, true);
    act(() => { jest.advanceTimersByTime(200); });
    expect(props.toggleControls).toHaveBeenCalledTimes(1);
  } finally { unmount(); }
});

it('preserves stacked skip taps on the right without starting a drag', async () => {
  const {props, dispatch, unmount} = await mount();
  try {
    dispatch('tap', 'onBegin');
    dispatch('tap', 'onEnd', {x: 300, y: 50}, true);
    dispatch('tap', 'onBegin');
    dispatch('tap', 'onEnd', {x: 300, y: 50}, true);
    act(() => { jest.advanceTimersByTime(350); });
    expect(props.forward).toHaveBeenCalledWith(10);
    expect(props.onSurfaceScrubStart).not.toHaveBeenCalled();
  } finally { unmount(); }
});

it('ignores ambiguous directions and caps short, long, and unseekable positions', () => {
  expect(surfacePanAxis(30, 27)).toBe('pending');
  const film = playbackTimeline({}, 6000);
  expect(surfaceScrubTime(1000, 1, film)).toBe(1120);
  expect(surfaceScrubTime(5995, 1, film)).toBe(6000);
  expect(surfaceScrubTime(2, -1, playbackTimeline({}, 30))).toBe(0);
  expect(surfaceScrubTime(30, 0.5, playbackTimeline({isLive: true, seekableDuration: 200}))).toBeUndefined();
});
