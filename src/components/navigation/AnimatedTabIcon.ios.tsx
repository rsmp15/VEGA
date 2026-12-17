import React from 'react';
import {Platform, View} from 'react-native';
import {Host, Image} from '@expo/ui/swift-ui';
import {accessibilityHidden, font, frame} from '@expo/ui/swift-ui/modifiers';
import {
  TabGlyphFallback,
  type AnimatedTabIconName,
  type AnimatedTabIconProps,
} from './TabGlyphFallback';

export type {AnimatedTabIconName} from './TabGlyphFallback';
type SystemName = NonNullable<React.ComponentProps<typeof Image>['systemName']>;

export const APPLE_TAB_SYMBOLS = {
  home: ['house', 'house.fill'],
  search: ['magnifyingglass', 'magnifyingglass'],
  watchlist: ['rectangle.stack', 'rectangle.stack.fill'],
  download: ['arrow.down.circle', 'arrow.down.circle.fill'],
  settings: ['gearshape', 'gearshape.fill'],
} as const satisfies Record<AnimatedTabIconName, readonly [SystemName, SystemName]>;

export const AnimatedTabIcon = React.memo(function AppleTabGlyph({
  name,
  active,
  color,
  size = 24,
}: AnimatedTabIconProps) {
  if (Platform.isTV) {
    return <TabGlyphFallback name={name} active={active} color={color} size={size} />;
  }

  const box = {width: size, height: size};
  const modifiers = [frame(box), accessibilityHidden()];
  if (name === 'search') {
    // A heavier ring signals the active state without losing the lens opening.
    modifiers.unshift(font({size, weight: active ? 'semibold' : 'regular'}));
  }

  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={box}>
      <Host pointerEvents="none" style={box}>
        <Image
          systemName={APPLE_TAB_SYMBOLS[name][active ? 1 : 0]}
          size={size}
          color={color}
          modifiers={modifiers}
        />
      </Host>
    </View>
  );
});
