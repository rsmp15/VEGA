import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {AppMotionContext} from '../src/lib/hooks/useAppReducedMotion';
import EpisodeDownloadGrid from '../src/components/season/EpisodeDownloadGrid';
import {episodeDownloadVariants, matchEpisodeDownloadVariant} from '../src/lib/episodeDownloadGrid';
import type {Stream} from '../src/lib/providers/types';

jest.mock('react-native-reanimated', () => ({useReducedMotion: () => false}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));
jest.mock('../src/components/ui/Text', () => require('react-native').Text);
jest.mock('../src/components/ui/AppIcon', () => () => null);
jest.mock('../src/theme/M3PaletteContext', () => ({
  useM3Colors: () => ({}),
}));

const hdHindi: Stream = {
  server: 'Server A',
  link: 'https://example.org/hindi-720.mp4',
  type: 'mp4',
  quality: '720',
  tags: ['Audio: Hindi'],
};
const fhdEnglish: Stream = {
  server: 'Server B',
  link: 'https://example.org/english-1080.mp4',
  type: 'mp4',
  quality: '1080p',
  audioLanguage: 'English',
};
const subtitleOnly: Stream = {
  server: 'Server A',
  link: 'https://example.org/untagged.mp4',
  type: 'mp4',
  quality: '480p',
  tags: ['English subtitles'],
  subtitles: [{title: 'English', language: 'en', type: 'text/vtt', uri: 'https://example.org/en.vtt'}] as Stream['subtitles'],
};
const episodeOne = {key: 'one', label: '1', title: 'Episode 1', link: 'episode-one'};
const episodeTwo = {key: 'two', label: '2', title: 'Episode 2', link: 'episode-two'};

function control(tree: renderer.ReactTestRenderer, label: string) {
  const match = tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function')[0];
  if (!match) throw new Error(`No control: ${label}`);
  return match.props.onPress as () => void;
}

const press = async (tree: renderer.ReactTestRenderer, label: string) => {
  await act(async () => { control(tree, label)(); });
};

const setup = async (
  overrides: Partial<React.ComponentProps<typeof EpisodeDownloadGrid>> = {},
) => {
  const props = {
    title: 'A title · Season 1',
    episodes: [episodeOne, episodeTwo],
    onClose: jest.fn(),
    onDownloads: jest.fn(),
    fetchStreams: jest.fn().mockResolvedValue([fhdEnglish, hdHindi]),
    queueEpisode: jest.fn().mockResolvedValue(true),
    prepareDownloads: jest.fn().mockResolvedValue(true),
    ...overrides,
  };
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(<AppMotionContext.Provider value>
      <EpisodeDownloadGrid {...props} />
    </AppMotionContext.Provider>);
  });
  return {tree, props};
};

describe('episode download options', () => {
  it('matches the combined audio language and quality on one real stream', () => {
    const variants = episodeDownloadVariants([hdHindi, fhdEnglish], false);
    expect(matchEpisodeDownloadVariant(variants, {language: 'Hindi', quality: '720p'})?.stream)
      .toBe(hdHindi);
    expect(matchEpisodeDownloadVariant(variants, {language: 'Hindi', quality: '1080p'})).toBeUndefined();
  });

  it('does not confuse subtitles with audio and excludes DRM and unsupported schemes', () => {
    const streams = [
      subtitleOnly,
      {...hdHindi, link: 'file:///unsafe.mp4'},
      {...fhdEnglish, drm: {type: 'widevine' as const}},
      {...hdHindi, link: 'https://example.org/manifest.mpd', type: 'dash'},
      {...hdHindi, link: 'magnet:?xt=urn:btih:0123456789abcdef0123456789abcdef01234567', type: 'torrent'},
    ];
    expect(episodeDownloadVariants(streams, false)).toEqual([
      {quality: '480p', languages: [], stream: subtitleOnly},
    ]);
    expect(episodeDownloadVariants(streams, true)).toHaveLength(2);
  });

  it('opens compact settings then queues the exact chosen episode and language/quality', async () => {
    const {tree, props} = await setup();
    await press(tree, 'Language, Any');
    await press(tree, 'Language option Hindi');
    await press(tree, 'Quality, Auto');
    await press(tree, 'Quality option 720p');
    await press(tree, 'Download Episode 2');
    expect(props.fetchStreams).toHaveBeenLastCalledWith('episode-two', expect.anything());
    expect(props.prepareDownloads).toHaveBeenCalledTimes(1);
    expect(props.queueEpisode).toHaveBeenCalledWith(episodeTwo, hdHindi, expect.anything());
    await press(tree, 'Queued, open Downloads for Episode 2');
    expect(props.onDownloads).toHaveBeenCalledTimes(1);
    expect(props.queueEpisode).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });

  it('does not offer a language chooser for subtitle-only metadata', async () => {
    const {tree, props} = await setup({fetchStreams: jest.fn().mockResolvedValue([subtitleOnly])});
    expect(tree.root.findAllByProps({accessibilityLabel: 'Language, Any'})).toHaveLength(0);
    await press(tree, 'Download Episode 2');
    expect(props.queueEpisode).toHaveBeenCalledWith(episodeTwo, subtitleOnly, expect.anything());
    act(() => tree.unmount());
  });

  it('does not fall back to a different audio language on a different episode', async () => {
    const {tree, props} = await setup({
      fetchStreams: jest.fn().mockImplementation((link: string) =>
        Promise.resolve(link === 'episode-one' ? [hdHindi] : [fhdEnglish])),
    });
    await press(tree, 'Language, Any');
    await press(tree, 'Language option Hindi');
    await press(tree, 'Download Episode 2');
    expect(props.prepareDownloads).not.toHaveBeenCalled();
    expect(props.queueEpisode).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });

  it('aborts a stale episode request before it reaches storage or the queue', async () => {
    let resolve!: (value: Stream[]) => void;
    const second = new Promise<Stream[]>(r => { resolve = r; });
    const {tree, props} = await setup({
      fetchStreams: jest.fn().mockImplementation((link: string) =>
        link === 'episode-one' ? Promise.resolve([hdHindi]) : second),
    });
    await press(tree, 'Download Episode 2');
    const calls = (props.fetchStreams as jest.Mock).mock.calls;
    const inFlight = calls.at(-1)?.[1] as AbortSignal;
    await press(tree, 'Close download grid');
    expect(inFlight?.aborted).toBe(true);
    await act(async () => { resolve([hdHindi]); });
    expect(props.prepareDownloads).not.toHaveBeenCalled();
    expect(props.queueEpisode).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });

  it('ignores a late season preview after choosing a specific episode', async () => {
    let resolve!: (value: Stream[]) => void;
    const preview = new Promise<Stream[]>(r => { resolve = r; });
    const {tree, props} = await setup({
      fetchStreams: jest.fn().mockImplementation((link: string) =>
        link === 'episode-one' ? preview : Promise.resolve([hdHindi])),
    });
    await press(tree, 'Download Episode 2');
    expect(props.queueEpisode).toHaveBeenCalledWith(episodeTwo, hdHindi, expect.anything());
    const calls = (props.fetchStreams as jest.Mock).mock.calls;
    expect((calls[0][1] as AbortSignal).aborted).toBe(true);
    await act(async () => { resolve([fhdEnglish]); });
    await press(tree, 'Language, Any');
    expect(tree.root.findAllByProps({accessibilityLabel: 'Language option Hindi'}).length).toBeGreaterThan(0);
    expect(tree.root.findAllByProps({accessibilityLabel: 'Language option English'})).toHaveLength(0);
    act(() => tree.unmount());
  });

  it('does not reach the native queue if folder access is denied', async () => {
    const {tree, props} = await setup({prepareDownloads: jest.fn().mockResolvedValue(false)});
    await press(tree, 'Download Episode 2');
    expect(props.prepareDownloads).toHaveBeenCalledTimes(1);
    expect(props.queueEpisode).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });

  it('leaves already downloaded tiles and the footer linked to Downloads', async () => {
    const {tree, props} = await setup({
      episodes: [{...episodeOne, status: 'completed'}, {...episodeTwo, status: 'paused'}],
    });
    await press(tree, 'Downloaded, open Downloads for Episode 1');
    await press(tree, 'Paused, open Downloads for Episode 2');
    await press(tree, 'Download list');
    expect(props.onDownloads).toHaveBeenCalledTimes(3);
    expect(props.queueEpisode).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });
});
