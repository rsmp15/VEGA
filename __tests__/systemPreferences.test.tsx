import React from 'react';
import {AccessibilityInfo, Dimensions, Platform, Text} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import {useMotionPreference} from '../src/lib/hooks/useAppReducedMotion';
import {hideLocalStatusBar} from '../src/lib/player/statusBar';
import {isLocalTransport, watchDownloadNetwork} from '../src/lib/downloadNetwork';

const mockRemove = jest.fn();
let mockNotify: (state: object) => void;
jest.mock('expo-network', () => ({
  addNetworkStateListener: (fn: typeof mockNotify) => {
    mockNotify = fn;
    return {remove: mockRemove};
  },
}));
jest.mock('../src/lib/storage', () => ({
  settingsStorage: {isDownloadLanOnly: () => true, hidePlayerStatusBar: () => false},
}));
jest.mock('react-native-reanimated', () => ({useReducedMotion: () => false}));

afterEach(() => jest.restoreAllMocks());

it('lets a live OS change win over an older query and the app switch', async () => {
  let receive!: (enabled: boolean) => void;
  let resolve!: (enabled: boolean) => void;
  const remove = jest.fn();
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockReturnValue(new Promise(r => {resolve = r;}));
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((_, fn) => {
    receive = fn as typeof receive;
    return {remove};
  });
  function Probe({enabled}: {enabled: boolean}) {
    return <Text>{String(useMotionPreference(enabled))}</Text>;
  }
  let tree!: renderer.ReactTestRenderer;
  act(() => {tree = renderer.create(<Probe enabled={false} />);});
  const value = () => tree.root.findByType(Text).props.children;
  expect(value()).toBe('false');
  await act(async () => {receive(true); resolve(false);});
  expect(value()).toBe('true');
  act(() => {tree.update(<Probe enabled />); receive(false);});
  expect(value()).toBe('true');
  act(() => tree.update(<Probe enabled={false} />));
  expect(value()).toBe('false');
  act(() => tree.unmount());
  expect(remove).toHaveBeenCalledTimes(1);
});

it('applies the saved player choice only to phones in either orientation', () => {
  const screen = jest.spyOn(Dimensions, 'get');
  const tv = jest.spyOn(Platform, 'isTV', 'get');
  try {
    for (const [width, height, expected] of [[390, 844, false], [844, 390, false], [768, 1024, true]] as const) {
      screen.mockReturnValue({width, height, scale: 2, fontScale: 1});
      expect(hideLocalStatusBar()).toBe(expected);
    }
    screen.mockReturnValue({width: 390, height: 844, scale: 2, fontScale: 1});
    tv.mockReturnValue(true);
    expect(hideLocalStatusBar()).toBe(true);
  } finally {
    tv.mockRestore();
  }
});

it('wakes a held queue only on connected Wi-Fi or Ethernet and detaches cleanly', () => {
  const wake = jest.fn();
  const stop = watchDownloadNetwork(wake);
  for (const type of ['CELLULAR', 'UNKNOWN', 'VPN', 'NONE']) mockNotify({type, isConnected: true});
  mockNotify({type: 'WIFI', isConnected: false});
  expect(isLocalTransport({})).toBe(false);
  expect(wake).not.toHaveBeenCalled();
  mockNotify({type: 'WIFI', isConnected: true});
  mockNotify({type: 'ETHERNET', isConnected: true});
  expect(wake).toHaveBeenCalledTimes(2);
  stop();
  expect(mockRemove).toHaveBeenCalledTimes(1);
});
