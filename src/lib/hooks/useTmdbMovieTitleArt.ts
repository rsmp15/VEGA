import {useEffect, useMemo} from 'react';
import {useQuery, useQueryClient} from '@tanstack/react-query';
import axios from 'axios';
import {settingsStorage} from '../storage';
import {getTmdbApiKey} from './useTmdbStory';

const TMDB = 'https://api.themoviedb.org/3';
const IMAGE_CDN = 'https://image.tmdb.org/t/p/w500';
const KEEP_MS = 6 * 60 * 60 * 1000;
type Identity = {tmdbId?: number | string; imdbId?: string};

export function tmdbMovieId(value: unknown): number | undefined {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^[0-9]{1,10}$/.test(value))) return;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= 2_147_483_647 ? id : undefined;
}

const imdbMovieId = (value?: string) =>
  /^tt[0-9]{7,12}$/.test(value ?? '') ? value : undefined;

const toLanguage = (locale?: string) => locale?.toLowerCase().match(/^[a-z]{2}(?=[-_]|$)/)?.[0];
const deviceLanguage = () => {
  try {
    return toLanguage(Intl.DateTimeFormat().resolvedOptions().locale);
  } catch {
    return undefined;
  }
};

export function chooseTmdbMovieLogo(logos: unknown, locale?: string): string | null {
  if (!Array.isArray(logos)) return null;
  const priority = [...new Set([toLanguage(locale) ?? 'en', null, 'en'])];
  const candidates = logos.flatMap(candidate => {
    if (!candidate || typeof candidate !== 'object') return [];
    const {file_path: path, file_type: type, width, height, iso_639_1: language, vote_count: votes} = candidate;
    if (typeof path !== 'string' || !/^\/[a-z0-9_-]{1,100}\.png$/i.test(path) ||
        (type != null && type !== 'png') ||
        !Number.isFinite(width) || !Number.isFinite(height) ||
        width < 80 || width > 8192 || height < 10 || height > 4096 ||
        width / height < 1.12 || width / height > 12) return [];
    const rank = priority.indexOf(language ?? null);
    if (rank < 0) return [];
    return [{path, rank, votes: Number.isFinite(votes) ? votes : 0, width}];
  }).sort((a, b) => a.rank - b.rank || b.votes - a.votes || b.width - a.width);
  return candidates.length ? IMAGE_CDN + candidates[0].path : null;
}

/** Exact IDs only; a TV-only or ambiguous IMDb response is not a movie match. */
export async function fetchTmdbMovieLogo(
  identity: Identity,
  key: string,
  language = 'en',
  signal?: AbortSignal,
): Promise<string | null> {
  if (!key || signal?.aborted) return null;
  const standardLanguage = toLanguage(language) ?? 'en';
  let id = tmdbMovieId(identity.tmdbId);
  const imdb = imdbMovieId(identity.imdbId);
  if (!id && imdb) {
    const {data} = await axios.get(`${TMDB}/find/${imdb}`, {
      params: {api_key: key, external_source: 'imdb_id'}, signal, timeout: 5500,
    });
    const matches = Array.isArray(data?.movie_results)
      ? [...new Set(data.movie_results.map((item: {id?: unknown}) => tmdbMovieId(item?.id)).filter((item: unknown) => item !== undefined))]
      : [];
    if (matches.length !== 1) return null;
    id = tmdbMovieId(matches[0]);
  }
  if (!id || signal?.aborted) return null;
  const {data} = await axios.get(`${TMDB}/movie/${id}/images`, {
    params: {
      api_key: key,
      include_image_language: [...new Set([standardLanguage, 'null', 'en'])].join(','),
    },
    signal, timeout: 5500,
  });
  if (signal?.aborted || (data?.id !== undefined && tmdbMovieId(data.id) !== id)) return null;
  return chooseTmdbMovieLogo(data?.logos, standardLanguage);
}

export function useTmdbMovieTitleArt({tmdbId, imdbId, enabled}: Identity & {enabled: boolean}) {
  const client = useQueryClient();
  const key = enabled ? getTmdbApiKey() : '';
  const revision = enabled ? settingsStorage.getTmdbApiKeyRevision() : 0;
  const movieId = tmdbMovieId(tmdbId);
  const imdb = imdbMovieId(imdbId);
  const language = deviceLanguage() ?? 'en';
  const canLoad = Boolean(enabled && key && (movieId || imdb));
  const queryKey = useMemo(
    () => ['movie-title-art', movieId ?? imdb ?? null, language, revision] as const,
    [movieId, imdb, language, revision],
  );
  const result = useQuery({
    queryKey,
    enabled: canLoad,
    retry: false,
    staleTime: KEEP_MS,
    gcTime: KEEP_MS,
    refetchOnWindowFocus: false,
    queryFn: ({signal}) =>
      fetchTmdbMovieLogo({tmdbId: movieId, imdbId: imdb}, key, language, signal)
        // Drop provider errors and credentials from the query state. This feature
        // never blocks the title screen, and the existing title remains visible.
        .catch(() => null),
  });
  useEffect(() => {
    if (!canLoad) return;
    return () => { void client.cancelQueries({queryKey, exact: true}); };
  }, [client, queryKey, canLoad]);
  return canLoad ? result.data ?? undefined : undefined;
}
