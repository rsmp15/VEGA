jest.mock('../src/components/ui/SettingsSearchTarget', () => ({
  SettingsSearchAnchor: ({children}: {children: unknown}) => children,
}));

jest.mock('../src/components/tv', () => ({
  TVFocusable: 'TVFocusable',
}));

jest.mock('../src/lib/tv', () => ({isTV: false}));

jest.mock('../src/lib/launcherIcon', () => ({
  setLauncherIcon: jest.fn(async () => undefined),
}));

jest.mock('../src/lib/storage', () => ({
  settingsStorage: {
    getLauncherIcon: jest.fn(() => 'white'),
    setLauncherIcon: jest.fn(),
  },
}));

jest.mock('../src/lib/storage/StorageService', () => ({
  mainStorage: {
    getString: jest.fn(),
  },
}));

jest.mock('../src/lib/downloadLocation', () => ({
  getDownloadLocationDisplayValue: () => 'Not selected',
  parseDownloadLocation: () => null,
  serializeDownloadLocation: () => '',
}));

jest.mock('../src/platform/feedback', () => ({
  Toast: {show: jest.fn(), LONG: 1},
}));

jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => 'Mark');
jest.mock('react-native-linear-gradient', () => 'LinearGradient');

import React from 'react';
import {Pressable} from 'react-native';
import Renderer, {act} from 'react-test-renderer';
import {setLauncherIcon} from '../src/lib/launcherIcon';
import {settingsStorage} from '../src/lib/storage';
import {settingsStorage as persistedSettings} from '../src/lib/storage/SettingsStorage';
import {mainStorage} from '../src/lib/storage/StorageService';
import {Toast} from '../src/platform/feedback';
import LauncherIconPicker from '../src/screens/settings/components/LauncherIconPicker';

describe('LauncherIconPicker', () => {
  let tree: Renderer.ReactTestRenderer;
  const onFeedback = jest.fn();
  const choice = (id: string) =>
    tree.root.find(
      node =>
        (node.type === Pressable ||
          (typeof node.type === 'function' &&
            node.type.name === 'Pressable')) &&
        node.props.testID === `launcher-icon-${id}`,
    );

  beforeEach(() => {
    jest.clearAllMocks();
    act(() => {
      tree = Renderer.create(
        <LauncherIconPicker onSelectionFeedback={onFeedback} />,
      );
    });
  });

  afterEach(() => {
    act(() => tree.unmount());
  });

  it('shows all five variants and only the stored choice as selected', () => {
    expect(choice('white').props.accessibilityState.selected).toBe(true);
    for (const id of ['tomato', 'gray', 'blue', 'lavender']) {
      expect(choice(id).props.accessibilityState.selected).toBe(false);
    }
  });

  it('waits for native confirmation, prevents overlapping writes, and persists success', async () => {
    let resolveNative!: () => void;
    jest.mocked(setLauncherIcon).mockImplementationOnce(
      () =>
        new Promise<void>(resolve => {
          resolveNative = resolve;
        }),
    );
    act(() => {
      choice('tomato').props.onPress();
    });
    expect(choice('tomato').props.accessibilityState.busy).toBe(true);
    expect(choice('blue').props.disabled).toBe(true);
    expect(settingsStorage.setLauncherIcon).not.toHaveBeenCalled();
    await act(async () => {
      await choice('blue').props.onPress();
      resolveNative();
    });
    expect(setLauncherIcon).toHaveBeenCalledTimes(1);
    expect(settingsStorage.setLauncherIcon).toHaveBeenCalledWith('tomato');
    expect(choice('tomato').props.accessibilityState.selected).toBe(true);
    expect(choice('blue').props.disabled).toBe(false);
  });

  it('keeps the previous choice on native failure', async () => {
    jest
      .mocked(setLauncherIcon)
      .mockRejectedValueOnce(new Error('unavailable'));
    await act(async () => {
      await choice('blue').props.onPress();
    });
    expect(settingsStorage.setLauncherIcon).not.toHaveBeenCalled();
    expect(choice('white').props.accessibilityState.selected).toBe(true);
    expect(Toast.show).toHaveBeenCalledWith(
      'Could not change the launcher icon',
      Toast.LONG,
    );
  });
});

it('restores the valid Tomato variant when settings reopen', () => {
  jest.mocked(mainStorage.getString).mockReturnValueOnce('tomato');
  expect(persistedSettings.getLauncherIcon()).toBe('tomato');
});
