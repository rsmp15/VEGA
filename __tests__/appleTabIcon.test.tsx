import React from 'react';
import {Platform, View} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import {Host, Image} from '@expo/ui/swift-ui';
import {AnimatedTabIcon} from '../src/components/navigation/AnimatedTabIcon.ios';
import AppIcon from '../src/components/ui/AppIcon';

jest.mock('@expo/ui/swift-ui', () => ({Host: 'NativeSwiftUIHost', Image: 'NativeSFSymbol'}));
jest.mock('@expo/ui/swift-ui/modifiers', () => ({
  frame: (props: object) => ({type: 'frame', ...props}),
  accessibilityHidden: () => ({type: 'accessibilityHidden', hidden: true}),
  font: (props: object) => ({type: 'font', ...props}),
}));

it.each([
  ['home', 'house', 'house.fill'],
  ['search', 'magnifyingglass', 'magnifyingglass'],
  ['watchlist', 'rectangle.stack', 'rectangle.stack.fill'],
  ['download', 'arrow.down.circle', 'arrow.down.circle.fill'],
  ['settings', 'gearshape', 'gearshape.fill'],
] as const)('renders native Apple symbols for %s at the same size and hides the glyph from VoiceOver', (name, outline, filled) => {
  const tv = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(false);
  let tree!: renderer.ReactTestRenderer;
  try {
    act(() => {tree = renderer.create(<AnimatedTabIcon name={name} active={false} color="#ABCDEF" />);});
    const native = () => tree.root.findByType(Image);
    expect(native().props).toMatchObject({
      systemName: outline,
      size: 24,
      color: '#ABCDEF',
      modifiers: expect.arrayContaining([
        expect.objectContaining({type: 'accessibilityHidden', hidden: true}),
        expect.objectContaining({type: 'frame', width: 24, height: 24}),
      ]),
    });
    expect(native().props.onPress).toBeUndefined();
    expect(tree.root.findByType(Host).props.pointerEvents).toBe('none');
    expect(tree.root.findAllByType(View).some(node =>
      node.props.accessibilityElementsHidden && node.props.pointerEvents === 'none')).toBe(true);
    if (name === 'search') {
      expect(native().props.modifiers).toContainEqual({type: 'font', size: 24, weight: 'regular'});
    }

    act(() => tree.update(<AnimatedTabIcon name={name} active color="#AAEEFF" />));
    expect(native().props).toMatchObject({systemName: filled, color: '#AAEEFF', size: 24});
    if (name === 'search') {
      expect(native().props.modifiers).toContainEqual({type: 'font', size: 24, weight: 'semibold'});
    }
    expect(tree.root.findAllByType(AppIcon)).toHaveLength(0);
  } finally {
    act(() => tree?.unmount());
    tv.mockRestore();
  }
});

it('falls back to the existing unlabelled Android/TV glyph path on TV', () => {
  const tv = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true);
  let tree!: renderer.ReactTestRenderer;
  try {
    act(() => {tree = renderer.create(<AnimatedTabIcon name="watchlist" active color="#fff" />);});
    expect(tree.root.findAllByType(Host)).toHaveLength(0);
    expect(tree.root.findByType(AppIcon).props).toMatchObject({
      accessible: false, tabTreatment: 'fill', size: 24, color: '#fff',
    });
  } finally {
    act(() => tree?.unmount());
    tv.mockRestore();
  }
});
