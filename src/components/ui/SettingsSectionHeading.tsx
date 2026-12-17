import React from 'react';
import {isTV} from '../../lib/tv/constants';
import {StyleSheet, View} from 'react-native';
import {useM3Colors} from '../../theme/M3PaletteContext';
import AppText from './Text';
import {settingsType} from './settingsTypography';

export default function SettingsSectionHeading({
  title,
  action,
}: {
  title: string;
  action?: React.ReactNode;
}) {
  const colors = useM3Colors();
  return (
    <View style={styles.row}>
      <AppText accessibilityRole="header" role="labelMediumEmphasized"
        style={[styles.title, !isTV && settingsType.sectionLabel, {color: colors.onSurfaceVariant}]}>
        {title}
      </AppText>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginBottom: 8,
    paddingHorizontal: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {flexShrink: 1, textTransform: 'uppercase', letterSpacing: 1},
});
