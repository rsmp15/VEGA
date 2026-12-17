import Copy01Icon from '@hugeicons/core-free-icons/Copy01Icon';
import Download04Icon from '@hugeicons/core-free-icons/Download04Icon';
import type {HugeiconsProps} from '@hugeicons/react-native';
import {hugeIconRegistry} from './hugeIconRegistry';

type Geometry = HugeiconsProps['icon'];
type TabName = 'home' | 'search' | 'watchlist' | 'download' | 'settings';
type Treatment = 'outline' | 'fill';

const sources: Record<TabName, Geometry> = {
  home: hugeIconRegistry.home,
  search: hugeIconRegistry.search,
  watchlist: Copy01Icon,
  download: Download04Icon,
  settings: hugeIconRegistry.settings,
};

const closedFill = (icon: Geometry, index: number): Geometry =>
  icon.map(([tag, attrs], i) => [
    tag,
    i === index ? {...attrs, fill: 'currentColor'} : attrs,
  ] as const);

const settingsInner = sources.settings[0]?.[1]?.d;
const settingsOuter = sources.settings[1]?.[1]?.d;
const settingsPaint: Geometry =
  typeof settingsInner === 'string' && typeof settingsOuter === 'string'
    ? [['path', {
        ...sources.settings[1][1],
        d: settingsOuter + ' ' + settingsInner,
        fill: 'currentColor',
        fillRule: 'evenodd',
      }]]
    : sources.settings;

// VEGA paints Hugeicons Free geometry (MIT); these are not Hugeicons Pro Solid assets.
const filled: Record<TabName, Geometry> = {
  home: closedFill(sources.home, 0),
  // Keep a clear lens, including when explicitly asked for the active geometry.
  search: sources.search,
  watchlist: closedFill(sources.watchlist, 0),
  download: closedFill(sources.download, 0),
  settings: settingsPaint,
};

export function resolveTabGlyph(name: string, treatment?: Treatment): Geometry | undefined {
  if (!treatment || !Object.prototype.hasOwnProperty.call(sources, name)) return undefined;
  return (treatment === 'fill' ? filled : sources)[name as TabName];
}
