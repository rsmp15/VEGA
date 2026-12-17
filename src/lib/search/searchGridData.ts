import type {Post} from '../providers/types';

export type SearchGridItem = {post: Post; key: string; provider: string; source: string};
export type SearchGridGroup = {Posts: Post[]; providerValue: string; name: string};
export type GridFacet = 'type' | 'genre' | 'source' | 'language' | 'region' | 'year';
export type GridSort = 'default' | 'title' | 'recent';
export const GRID_FACETS: GridFacet[] = ['type', 'genre', 'source', 'language', 'region', 'year'];
export const BASE_FACETS: GridFacet[] = ['type', 'genre', 'source'];
export const MORE_FACETS: GridFacet[] = ['language', 'region', 'year'];

function word(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  return cleaned && cleaned.length <= 42 ? cleaned : undefined;
}
function values(raw: unknown, fallback?: unknown) {
  const valid = (Array.isArray(raw) ? raw.map(word) : [word(raw)])
    .filter((value): value is string => Boolean(value));
  const backup = word(fallback);
  return valid.length ? valid : backup ? [backup] : [];
}
const types = new Map([
  ['movie', 'Movies'], ['film', 'Movies'], ['series', 'TV shows'], ['tv', 'TV shows'],
  ['tv show', 'TV shows'], ['episode', 'Episodes'], ['anime', 'Anime'],
]);

export function explicitSearchFacets(item: SearchGridItem): Record<GridFacet, string[]> {
  const p = item.post as Post & {
    type?: unknown; genre?: unknown; genres?: unknown;
    audioLanguage?: unknown; audioLanguages?: unknown;
    country?: unknown; countries?: unknown; region?: unknown;
    year?: unknown; releaseYear?: unknown; releaseDate?: unknown;
  };
  const type = types.get((word(p.type) ?? '').toLowerCase());
  // Only accept explicit factual fields. Display badges and subtitles do not
  // establish audio language, territory, format or release year.
  const candidate = p.releaseYear ?? p.year;
  const rawYear = typeof candidate === 'string' || typeof candidate === 'number'
    ? String(candidate).trim() : '';
  const date = typeof p.releaseDate === 'string' ? /^(\d{4})-\d{2}-\d{2}$/.exec(p.releaseDate) : null;
  const year = /^(18|19|20|21)\d{2}$/.test(rawYear)
    ? rawYear : date && /^(18|19|20|21)\d{2}$/.test(date[1]) ? date[1] : undefined;

  return {
    type: type ? [type] : [],
    genre: values(p.genres, p.genre),
    source: [item.source],
    language: values(p.audioLanguages, p.audioLanguage),
    region: values(p.countries, p.country ?? p.region),
    year: year ? [year] : [],
  };
}

export function toSearchGrid(groups: SearchGridGroup[], artworkRequired = false): SearchGridItem[] {
  const seen = new Set<string>();
  const result: SearchGridItem[] = [];
  for (const {Posts, providerValue, name} of groups) {
    for (const post of Array.isArray(Posts) ? Posts : []) {
      if (typeof post?.title !== 'string' || !post.title.trim() ||
          typeof post.link !== 'string' || !post.link.trim() ||
          (artworkRequired && (typeof post.image !== 'string' || !/^https?:\/\//i.test(post.image)))) continue;
      const provider = typeof post.provider === 'string' && post.provider ? post.provider : providerValue;
      const key = JSON.stringify([provider, post.link]);
      if (seen.has(key)) continue;
      seen.add(key);
      result.push({post, key, provider, source: providerValue});
    }
  }
  return result;
}

export function collectGridOptions(items: SearchGridItem[]) {
  const lists = Object.fromEntries(GRID_FACETS.map(key => [key, new Map<string, string>()])) as Record<GridFacet, Map<string, string>>;
  for (const item of items) {
    const facets = explicitSearchFacets(item);
    for (const key of GRID_FACETS) for (const label of facets[key]) {
      const id = label.toLowerCase();
      if (!lists[key].has(id)) lists[key].set(id, label);
    }
  }
  return lists;
}

export function filterSearchGrid(items: SearchGridItem[], facets: Partial<Record<GridFacet, string>>, sort: GridSort) {
  const tests = GRID_FACETS.filter(key => Boolean(facets[key]));
  const output = tests.length ? items.filter(item => {
    const available = explicitSearchFacets(item);
    return tests.every(key => available[key].some(label => label.toLowerCase() === facets[key]));
  }) : items;
  if (sort === 'default') return output;
  return [...output].sort((a, b) => {
    if (sort === 'recent') {
      const ay = Number(explicitSearchFacets(a).year[0] || 0);
      const by = Number(explicitSearchFacets(b).year[0] || 0);
      if (ay !== by) return by - ay;
    }
    return a.post.title.localeCompare(b.post.title);
  });
}
