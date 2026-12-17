import React from 'react';
import {isTV} from '../../lib/tv/constants';
import {StyleSheet} from 'react-native';
import {useM3Colors} from '../../theme/M3PaletteContext';
import AppText from './Text';
import {settingsType} from './settingsTypography';

export default function SettingsPageHeading({title}: {title: string}) {
  const colors = useM3Colors();
  return (
    <AppText
      accessibilityRole="header"
      role="headlineLargeEmphasized"
      style={[styles.heading, !isTV && settingsType.title, {color: colors.onBackground}]}>
      {title}
    </AppText>
  );
}

const styles = StyleSheet.create({
  heading: {flexShrink: 1, marginBottom: 14},
});
