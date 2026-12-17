import React from 'react';
import {I18nManager, StyleSheet, View} from 'react-native';
import {useM3Colors} from '../../theme/M3PaletteContext';
import AppIcon, {type AppIconName} from './AppIcon';

const ROW_PADDING = 16;
const ICON_WIDTH = 24;
const ICON_GAP = 14;

const decorative = {
  pointerEvents: 'none' as const,
  accessible: false,
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants' as const,
};

export function SettingsRowGlyph({name}: {name: AppIconName}) {
  const colors = useM3Colors();
  return (
    <View {...decorative} testID="settings-row-icon" style={styles.glyph}>
      <AppIcon name={name} accessible={false} size={22} strokeWidth={1.9} color={colors.onSurface} />
    </View>
  );
}

export function SettingsRowChevron() {
  const colors = useM3Colors();
  return (
    <View {...decorative} testID="settings-row-chevron">
      <AppIcon
        name={I18nManager.isRTL ? 'chevron-left' : 'chevron-right'}
        accessible={false}
        size={20}
        color={colors.onSurfaceVariant}
      />
    </View>
  );
}

export function SettingsRowRule({withGlyph}: {withGlyph: boolean}) {
  const colors = useM3Colors();
  return (
    <View {...decorative} testID="settings-row-divider" style={{
      height: StyleSheet.hairlineWidth,
      marginStart: ROW_PADDING + (withGlyph ? ICON_WIDTH + ICON_GAP : 0),
      backgroundColor: colors.outlineVariant,
    }} />
  );
}

const styles = StyleSheet.create({
  glyph: {
    width: ICON_WIDTH,
    height: ICON_WIDTH,
    marginEnd: ICON_GAP,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
