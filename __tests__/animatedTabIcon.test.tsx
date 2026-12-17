import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {HugeiconsIcon} from '@hugeicons/react-native';
import {AnimatedTabIcon} from '../src/components/navigation/AnimatedTabIcon';
import AppIcon from '../src/components/ui/AppIcon';
import {hugeIconRegistry} from '../src/components/ui/hugeIconRegistry';
import Copy01Icon from '@hugeicons/core-free-icons/Copy01Icon';
import {resolveTabGlyph} from '../src/components/ui/hugeIconTabTreatment';

it.each(['home', 'search', 'watchlist', 'download', 'settings'] as const)(
  'renders one official Hugeicons glyph for %s without extra accessibility stops',
  name => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <AnimatedTabIcon name={name} active color="#fff" />,
      );
    });
    const getIcon = () => tree.root.findByType(AppIcon);
    expect(getIcon().props.name).toBe(name);
    expect(getIcon().props.accessible).toBe(false);
    expect(getIcon().props.tabTreatment).toBe(name === 'search' ? 'outline' : 'fill');
    const geometry = () => tree.root.findByType(HugeiconsIcon).props.icon;
    const activeGlyph = geometry();
    const painted = activeGlyph.filter(([, attrs]: any) => attrs.fill === 'currentColor');
    expect(painted).toHaveLength(name === 'search' ? 0 : 1);
    if (name !== 'search') expect(painted[0][1].d).toMatch(/Z$/i);
    if (name === 'settings') {
      expect(painted[0][1].fillRule).toBe('evenodd');
      expect(painted[0][1].d.match(/M/g)).toHaveLength(2);
    }
    if (name === 'search' || name === 'download') {
      expect(activeGlyph).toHaveLength(2);
    }
    expect(hugeIconRegistry[name].length).toBeGreaterThan(0);
    act(() => {
      tree.update(<AnimatedTabIcon name={name} active={false} color="#fff" />);
    });
    expect(getIcon().props.tabTreatment).toBe('outline');
    expect(geometry().every(([, attrs]: any) => attrs.fill !== 'currentColor')).toBe(true);
    if (name === 'search') {
      expect(geometry()).toBe(activeGlyph);
      expect(getIcon().props.strokeWidth).toBe(1.9);
    } else {
      expect(geometry()).not.toBe(activeGlyph);
    }
    act(() => tree.unmount());
  },
);

it('keeps seek durations distinct and guards unknown or inherited names', () => {
  for (const prefix of ['rewind', 'fast-forward'] as const) {
    const icons = ([5, 10, 15, 30, 60] as const).map(
      seconds => hugeIconRegistry[`${prefix}-${seconds}`],
    );
    expect(new Set(icons).size).toBe(5);
  }
  for (const name of ['unknown-icon', 'constructor', '__proto__']) {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<AppIcon name={name} />);
    });
    expect(tree.toJSON()).toMatchObject({
      props: {icon: hugeIconRegistry.information, size: 24, strokeWidth: 1.75},
    });
    act(() => tree.unmount());
  }
});

it('leaves the Search lens open and emphasizes it with stroke weight', () => {
  let tree!: renderer.ReactTestRenderer;
  act(() => {tree = renderer.create(<AnimatedTabIcon name="search" active color="#ABDAFF" />);});
  const search = tree.root.findByType(HugeiconsIcon);
  expect(search.props.color).toBe('#ABDAFF');
  expect(search.props.strokeWidth).toBe(2.4);
  expect(search.props.icon).toBe(resolveTabGlyph('search', 'outline'));
  expect(resolveTabGlyph('search', 'fill')).toBe(resolveTabGlyph('search', 'outline'));
  act(() => tree.unmount());
});

it('uses two overlapping cards only for the tab and preserves the front-card silhouette when active', () => {
  expect(resolveTabGlyph('watchlist', 'outline')).toBe(Copy01Icon);
  const active = resolveTabGlyph('watchlist', 'fill')!;
  expect(active[0][1].fill).toBe('currentColor');
  expect(active[1]).toEqual(Copy01Icon[1]);
  expect(hugeIconRegistry.watchlist).not.toBe(Copy01Icon);
});
