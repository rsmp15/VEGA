import React from 'react';
import renderer, {act} from 'react-test-renderer';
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
    expect(getIcon().props.strokeWidth).toBe(2.45);
    expect(hugeIconRegistry[name].length).toBeGreaterThan(0);
    act(() => {
      tree.update(<AnimatedTabIcon name={name} active={false} color="#fff" />);
    });
    expect(getIcon().props.strokeWidth).toBe(1.9);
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
