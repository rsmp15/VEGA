import type {Stream} from './providers/types';
import {isSafeExternalUrl} from './sandbox/urlGuard';
import {isDummyTorrentLink, isTorrentStream} from './torrentStream';

export interface EpisodeDownloadChoice {
  quality?: string;
  language?: string;
}

export interface EpisodeDownloadVariant {
  stream: Stream;
  quality?: string;
  languages: string[];
}

function displayQuality(quality: unknown): string | undefined {
  if (typeof quality !== 'string' || !quality.trim()) return undefined;
  const label = quality.trim();
  const resolution = label.match(/^(?:[a-z]+\s+)?(\d{3,4})p?$/i)?.[1];
  return resolution ? `${resolution}p` : label.slice(0, 35);
}

// Subtitle language is not audio language. Accept explicit audio metadata and
// audio/dub tags, not a title's locale, a subtitle label, or a bare server name.
function audioLanguages(stream: Stream): string[] {
  const tags = Array.isArray(stream.tags) ? stream.tags : [stream.tag];
  const explicitTags = tags.flatMap(tag => {
    if (typeof tag !== 'string') return [];
    const value = tag.trim().match(/^(?:audio(?: language)?|dub)\s*:\s*(.+)$/i)?.[1]
      ?? tag.trim().match(/^([\p{L}][\p{L}\s-]{1,30})\s+(?:dub|dubbed)$/iu)?.[1];
    return value ? [value] : [];
  });
  const languages = [
    stream.audioLanguage,
    ...(Array.isArray(stream.audioLanguages) ? stream.audioLanguages : []),
    ...explicitTags,
  ];
  const result = new Map<string, string>();
  for (const raw of languages) {
    if (typeof raw !== 'string') continue;
    const label = raw.trim();
    if (!label || label.length > 35 || !/^[\p{L}\p{M}][\p{L}\p{M}\s-]*$/u.test(label)) continue;
    let display = label;
    if (/^[a-z]{2,3}(?:-[a-z]{2,8})*$/i.test(label)) {
      try {
        if (typeof Intl.DisplayNames === 'function') {
          display = new Intl.DisplayNames(['en'], {type: 'language', fallback: 'none'}).of(label) || label;
        }
      } catch {
        // Unknown provider labels are kept verbatim.
      }
    }
    const key = display.toLowerCase();
    if (!result.has(key)) result.set(key, display);
  }
  return [...result.values()];
}

export function episodeDownloadVariants(
  streams: Stream[] | undefined,
  allowTorrent: boolean,
): EpisodeDownloadVariant[] {
  return (Array.isArray(streams) ? streams : []).flatMap(stream => {
    if (!stream || stream.drm || typeof stream.link !== 'string' || !stream.link.trim()) return [];
    // The existing offline queue supports ordinary files, HLS and eligible
    // Android torrents, not embedded pages or DASH manifests.
    const type = typeof stream.type === 'string' ? stream.type.trim().toLowerCase() : '';
    if (/^(?:dash|mpd|application\/dash\+xml|html|text\/html|embed|iframe)$/.test(type) ||
      /\.mpd(?:[?#]|$)/i.test(stream.link)) return [];
    const torrent = isTorrentStream(stream);
    if (torrent && (!allowTorrent || isDummyTorrentLink(stream.link))) return [];
    if (!isSafeExternalUrl(stream.link) && !(torrent && /^magnet:\?xt=urn:bt(?:ih|mh):/i.test(stream.link))) return [];
    return [{stream, quality: displayQuality(stream.quality), languages: audioLanguages(stream)}];
  });
}

export function matchEpisodeDownloadVariant(
  variants: EpisodeDownloadVariant[],
  {quality, language}: EpisodeDownloadChoice,
): EpisodeDownloadVariant | undefined {
  return variants.find(variant =>
    (!quality || variant.quality?.toLowerCase() === quality.toLowerCase()) &&
    (!language || variant.languages.some(value => value.toLowerCase() === language.toLowerCase())),
  );
}

export function distinctDownloadLabels(values: (string | undefined)[]): string[] {
  const result = new Map<string, string>();
  for (const value of values) {
    if (value && !result.has(value.toLowerCase())) result.set(value.toLowerCase(), value);
  }
  return [...result.values()];
}
