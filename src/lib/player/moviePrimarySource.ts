import type {Link} from '../providers/types';

// A hero button can immediately play only if there is one known, direct
// choice. Groups/providers that need episode resolution keep their picker.
export function getSingleDirectMovieSource(groups: Link[]) {
  if (groups.length !== 1 || groups[0].episodesLink) return undefined;
  const links = groups[0].directLinks?.filter(item => item?.title && item?.link);
  return links?.length === 1 ? links[0] : undefined;
}
