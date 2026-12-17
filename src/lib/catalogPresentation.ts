import type {Post} from './providers/types';

const label = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const text = value.replace(/\s+/g, ' ').trim();
  return text.length > 0 && text.length <= 32 ? text : undefined;
};

/**
 * Extensions may attach metadata beyond Post's minimal contract. Display only
 * explicit fields; never infer audio languages from titles or subtitle tags.
 */
export function getCatalogLabels(post: Post): {
  tag?: string;
  rating?: string;
} {
  const metadata = post as Post & {
    language?: unknown;
    languages?: unknown;
    rating?: unknown;
    badge?: unknown;
  };
  const languages = Array.isArray(metadata.languages)
    ? metadata.languages
        .map(label)
        .filter((value): value is string => Boolean(value))
    : [];
  const distinct = [...new Set(languages.map(value => value.toLowerCase()))];
  const language =
    distinct.length > 1
      ? 'Multilingual'
      : (languages[0] ?? label(metadata.language));
  const tag =
    language ??
    label(post.cornerTag) ??
    label(post.tag) ??
    label(metadata.badge);
  const raw = metadata.rating;
  // Some provider-backed cards include a conventional 0–10 score. Suppress
  // missing, ambiguous or out-of-range values instead of re-scaling them.
  const score =
    typeof raw === 'number'
      ? raw
      : typeof raw === 'string' &&
          /^\s*\d{1,2}(?:\.\d+)?(?:\s*\/\s*10)?\s*$/.test(raw)
        ? Number(raw.split('/')[0])
        : NaN;
  return {
    tag,
    rating:
      Number.isFinite(score) && score > 0 && score <= 10
        ? score.toFixed(1)
        : undefined,
  };
}

/** The header is a small static sample, reusing real (and unique) card art. */
export function getCatalogBackdropImages(posts: Post[]): string[] {
  const images = new Set<string>();
  for (const post of posts) {
    const uri = typeof post?.image === 'string' ? post.image.trim() : '';
    if (uri) images.add(uri);
    if (images.size === 3) break;
  }
  return [...images];
}
