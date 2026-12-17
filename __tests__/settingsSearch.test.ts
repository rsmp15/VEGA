import {describe, expect, it} from '@jest/globals';
import {searchSettings} from '../src/screens/settings/settingsSearch';

describe('settingsSearch', () => {
  const androidOnlyLabels = [
    'DNS',
    'Custom schedule',
    'Check on Wi-Fi only',
    'Last background check',
    'Background battery',
    'Launcher icon',
    'Connections per download',
    'Open videos from other apps',
    'Ambient lighting',
    'Ambient intensity',
    'Ambient spread',
    'Ambient responsiveness',
    'Volume boost',
    'Enable P2P torrents',
    'Allow torrent seeding',
    'Download full torrent',
    'Route torrents via WARP',
    'Torrent WARP kill switch',
    'Forward buffer',
    'Back buffer',
    'Faster playback on slow servers',
    'Subtitle style',
    'Font size',
  ];

  it.each(androidOnlyLabels)(
    'hides Android-only setting "%s" on iOS and keeps it on Android',
    label => {
      expect(
        searchSettings(label, {isTV: false, isPlayStore: true, isIOS: true}),
      ).not.toContainEqual(expect.objectContaining({label}));
      expect(
        searchSettings(label, {isTV: false, isPlayStore: false, isIOS: false}),
      ).toContainEqual(expect.objectContaining({label}));
    },
  );
});

it.each([false, true])('matches the phone settings and their destinations on iOS=%s', isIOS => {
  const phone = {isIOS, isPlayStore: true, isTV: false, compact: true};
  expect(searchSettings('animations', phone)[0].route).toBe('Appearance');
  expect(searchSettings('wifi downloads', phone)[0].route).toBe('Preferences');
  expect(searchSettings('nerd stats', {...phone, isTV: true})[0].route).toBe('PlayerSettings');
  expect(searchSettings('status bar', phone)[0].route).toBe('PlayerSettings');
  expect(searchSettings('status bar', {...phone, compact: false})).toHaveLength(0);
  expect(searchSettings('status bar', {...phone, isTV: true})).toHaveLength(0);
  expect(searchSettings('reduce motion', {...phone, isTV: true})).toHaveLength(1);
});
