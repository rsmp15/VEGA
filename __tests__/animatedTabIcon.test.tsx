import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {HugeiconsIcon} from '@hugeicons/react-native';
import {AnimatedTabIcon} from '../src/components/navigation/AnimatedTabIcon';
import AppIcon from '../src/components/ui/AppIcon';
import {hugeIconRegistry} from '../src/components/ui/hugeIconRegistry';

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
    expect(getIcon().props.tabTreatment).toBe('fill');
    const geometry = () => tree.root.findByType(HugeiconsIcon).props.icon;
    const activeGlyph = geometry();
    const painted = activeGlyph.filter(([, attrs]: any) => attrs.fill === 'currentColor');
    expect(painted).toHaveLength(1);
    expect(painted[0][1].d).toMatch(/Z$/i);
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
    expect(geometry()).not.toBe(activeGlyph);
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
