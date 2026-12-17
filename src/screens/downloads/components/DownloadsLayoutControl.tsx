import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import AppIcon from '../../../components/ui/AppIcon';
import AppText from '../../../components/ui/Text';
import {TVFocusable} from '../../../components/tv';
import {useM3Colors} from '../../../theme/M3PaletteContext';
import type {DownloadsLayout} from '../utils/downloadsPresentation';

const options = [
  {value: 'list', label: 'List', icon: 'view-list-outline'},
  {value: 'grid', label: 'Grid', icon: 'view-grid-outline'},
] as const;

export function DownloadsLayoutControl({
  layout,
  onChange,
  nextFocusDown,
  compact,
}: {
  layout: DownloadsLayout;
  onChange: (layout: DownloadsLayout) => void;
  nextFocusDown?: number | null;
  compact?: {diameter: number; background: string};
}) {
  const colors = useM3Colors();
  if (compact) {
    const current = options.find(option => option.value === layout)!;
    const target = options.find(option => option.value !== layout)!;
    return (
      <Pressable
        testID="downloads-layout-control"
        accessibilityRole="button"
        accessibilityLabel={`${target.label} view`}
        accessibilityValue={{text: `${current.label} view`}}
        style={({pressed}) => [styles.compactOption, pressed && {opacity: 0.68}]}
        onPress={() => onChange(target.value)}>
        <View pointerEvents="none" style={[
          styles.disc,
          {backgroundColor: compact.background, width: compact.diameter,
            height: compact.diameter, borderRadius: compact.diameter / 2},
        ]}>
          <AppIcon name={target.icon} color={colors.onSurface} size={16} />
        </View>
      </Pressable>
    );
  }
  return (
    <View
      testID="downloads-layout-control"
      style={[styles.shell, {backgroundColor: colors.surfaceContainer}]}>
      {options.map(({value, label, icon}) => {
        const selected = layout === value;
        const color = selected ? colors.onBackground : colors.onSurfaceVariant;
        return (
          <TVFocusable
            accessibilityRole="button"
            accessibilityLabel={`${label} view`}
            accessibilityState={{selected}}
            key={value}
            nextFocusDown={nextFocusDown}
            borderRadius={18}
            style={[styles.option, selected && {backgroundColor: colors.surfaceContainerHighest}]}
            onPress={() => onChange(value)}>
            <AppIcon name={icon} color={color} size={16} />
            <AppText role="labelLargeEmphasized" style={{color}}>
              {label}
            </AppText>
          </TVFocusable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  compactOption: {minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center'},
  disc: {alignItems: 'center', justifyContent: 'center'},
  shell: {alignSelf: 'flex-start', flexDirection: 'row', borderRadius: 22, padding: 3, gap: 2},
  option: {
    flexDirection: 'row',
    minHeight: 44,
    minWidth: 66,
    gap: 6,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 18,
    paddingHorizontal: 10,
  },
});
