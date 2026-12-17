import React from 'react';
import AppIcon from '../ui/AppIcon';

export type AnimatedTabIconName =
  | 'home'
  | 'search'
  | 'watchlist'
  | 'download'
  | 'settings';

type AnimatedTabIconProps = {
  name: AnimatedTabIconName;
  active: boolean;
  color: string;
  size?: number;
};

export const AnimatedTabIcon = React.memo(function TabGlyph({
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
      tabTreatment={active ? 'fill' : 'outline'}
      strokeWidth={1.9}
      accessible={false}
    />
  );
});
