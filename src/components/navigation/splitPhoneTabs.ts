/** The rail and non-glass bar retain their existing tab destinations. */
export function usesSplitPhoneTabs(width: number, height: number, tv: boolean, glass: boolean) {
  return glass && !tv && Math.min(width, height) < 600;
}

const groupedRoutes = ['HomeStack', 'WatchListStack', 'DownloadsStack'] as const;
const knownRoutes = new Set<string>([...groupedRoutes, 'SearchStack', 'SettingsStack']);

export function findSplitPhoneTabIndices(routes: ReadonlyArray<{name: string}>) {
  const locate = (name: string) => routes.findIndex(route => route.name === name);
  const [home, library, downloads] = groupedRoutes.map(locate);
  const search = locate('SearchStack');
  // Unknown/custom tab layouts keep the normal presentation, not hidden items.
  if (home < 0 || library < 0 || search < 0 || locate('SettingsStack') < 0 ||
      routes.some(route => !knownRoutes.has(route.name))) return undefined;
  return {grouped: downloads < 0 ? [home, library] : [home, library, downloads], search};
}
