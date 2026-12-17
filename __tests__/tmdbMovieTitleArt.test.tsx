import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import axios from 'axios';
import {chooseTmdbMovieLogo, fetchTmdbMovieLogo, useTmdbMovieTitleArt} from '../src/lib/hooks/useTmdbMovieTitleArt';

const mockGetKey = jest.fn(() => 'offline-test-token');
jest.mock('axios', () => ({get: jest.fn()}));
jest.mock('../src/lib/hooks/useTmdbStory', () => ({getTmdbApiKey: () => mockGetKey()}));
jest.mock('../src/lib/storage', () => ({settingsStorage: {getTmdbApiKeyRevision: () => 1}}));

const get = axios.get as jest.Mock;
const logo = (path: string, language?: string, votes = 1) =>
  ({file_path: path, iso_639_1: language ?? null, width: 500, height: 130, vote_count: votes});

beforeEach(() => jest.clearAllMocks());

it('prefers the requested language, then neutral art, and rejects off-origin, non-PNG or unsuitable geometry', () => {
  const logos = [
    logo('/english.png', 'en', 20),
    logo('/neutral.png', undefined, 12),
    logo('/local.png', 'mr', 5),
    logo('https://example.invalid/remote.png', 'mr', 90),
    logo('/poster.jpg', 'mr', 90),
    {...logo('/square.png', 'mr', 90), width: 130},
    {...logo('/mislabelled.png', 'mr', 90), file_type: 'svg'},
  ];
  expect(chooseTmdbMovieLogo(logos, 'mr-IN')).toBe('https://image.tmdb.org/t/p/w500/local.png');
  expect(chooseTmdbMovieLogo(logos, 'ko-KR')).toBe('https://image.tmdb.org/t/p/w500/neutral.png');
  expect(chooseTmdbMovieLogo([logo('/french.png', 'fr')], 'mr-IN')).toBeNull();
});

it('uses only a stable movie ID, sends the abort signal, and refuses mismatched results', async () => {
  const controller = new AbortController();
  get.mockResolvedValueOnce({data: {id: 23, logos: [logo('/a.png')]}});
  await expect(fetchTmdbMovieLogo({tmdbId: 23}, 'offline-test-token', 'mr-IN', controller.signal)).resolves.toContain('/a.png');
  expect(get).toHaveBeenCalledWith('https://api.themoviedb.org/3/movie/23/images', expect.objectContaining({
    signal: controller.signal, params: {api_key: 'offline-test-token', include_image_language: 'mr,null,en'},
  }));
  get.mockResolvedValueOnce({data: {id: 999, logos: [logo('/a.png')]}});
  await expect(fetchTmdbMovieLogo({tmdbId: 23}, 'offline-test-token')).resolves.toBeNull();
});

it('accepts one IMDb movie match, never choosing a TV result or between ambiguous films', async () => {
  get.mockResolvedValueOnce({data: {movie_results: [], tv_results: [{id: 77}]}});
  await expect(fetchTmdbMovieLogo({imdbId: 'tt1234567'}, 'offline-test-token')).resolves.toBeNull();
  expect(get).toHaveBeenCalledTimes(1);
  get.mockResolvedValueOnce({data: {movie_results: [{id: 3}, {id: 8}]}});
  await expect(fetchTmdbMovieLogo({imdbId: 'tt1234567'}, 'offline-test-token')).resolves.toBeNull();
  expect(get).toHaveBeenCalledTimes(2);
  get.mockResolvedValueOnce({data: {movie_results: [{id: 3}]}})
    .mockResolvedValueOnce({data: {id: 3, logos: [logo('/real.png')]}});
  await expect(fetchTmdbMovieLogo({imdbId: 'tt1234567'}, 'offline-test-token')).resolves.toContain('/real.png');
  expect(get).toHaveBeenNthCalledWith(3, 'https://api.themoviedb.org/3/find/tt1234567', expect.objectContaining({
    params: {api_key: 'offline-test-token', external_source: 'imdb_id'},
  }));
});

it('never starts without a valid identity/key, and cancels a request when the screen loses eligibility', async () => {
  await expect(fetchTmdbMovieLogo({tmdbId: '../20', imdbId: 'ttinvalid'}, 'offline-test-token')).resolves.toBeNull();
  await expect(fetchTmdbMovieLogo({tmdbId: 23}, '')).resolves.toBeNull();
  expect(get).not.toHaveBeenCalled();

  const client = new QueryClient();
  const Probe = ({enabled}: {enabled: boolean}) => {useTmdbMovieTitleArt({tmdbId: 12, enabled}); return null;};
  const view = (enabled: boolean) => <QueryClientProvider client={client}><Probe enabled={enabled}/></QueryClientProvider>;
  let signal: AbortSignal | undefined;
  get.mockImplementationOnce((_url, options) => {
    signal = options.signal;
    return new Promise((_resolve, reject) => signal?.addEventListener('abort', () => reject(new Error('cancelled'))));
  });
  let tree!: renderer.ReactTestRenderer;
  try {
    await act(async () => {tree = renderer.create(view(false));});
    expect(mockGetKey).not.toHaveBeenCalled();
    await act(async () => {tree.update(view(true));});
    expect(signal?.aborted).toBe(false);
    await act(async () => {tree.update(view(false));});
    expect(signal?.aborted).toBe(true);
  } finally {
    act(() => tree?.unmount()); client.clear();
  }
});
