import React from 'react';
import AppIcon from '../ui/AppIcon';

export type AnimatedTabIconName =
  | 'home'
  | 'search'
  | 'watchlist'
  | 'download'
  | 'settings';

export type AnimatedTabIconProps = {
  name: AnimatedTabIconName;
  active: boolean;
  color: string;
  size?: number;
};

export const TabGlyphFallback = React.memo(function TabGlyph({
  name,
  active,
  color,
  size = 24,
}: AnimatedTabIconProps) {
  return (
    <AppIcon
      name={name}
      color={color}
      size={size}
      tabTreatment={active && name !== 'search' ? 'fill' : 'outline'}
      strokeWidth={active && name === 'search' ? 2.4 : 1.9}
      accessible={false}
    />
  );
});
