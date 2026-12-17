import React from 'react';
import {HugeiconsIcon, type HugeiconsProps} from '@hugeicons/react-native';
import {hugeIconRegistry} from './hugeIconRegistry';
import {resolveTabGlyph} from './hugeIconTabTreatment';

export type AppIconName = keyof typeof hugeIconRegistry;
type AppIconProps = Omit<HugeiconsProps, 'icon' | 'altIcon' | 'showAlt'> & {
  name: string;
  tabTreatment?: 'fill' | 'outline';
};

export default function AppIcon({
  name,
  size = 24,
  strokeWidth = 1.75,
  tabTreatment,
  ...props
}: AppIconProps) {
  const icon = resolveTabGlyph(name, tabTreatment) ??
    (Object.prototype.hasOwnProperty.call(hugeIconRegistry, name)
      ? hugeIconRegistry[name as AppIconName]
      : hugeIconRegistry.information);
  return (
    <HugeiconsIcon
      {...props}
      icon={icon}
      size={size}
      strokeWidth={strokeWidth}
    />
  );
}
