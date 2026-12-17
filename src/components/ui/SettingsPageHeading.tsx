import React from 'react';
import {StyleSheet} from 'react-native';
import {isTV} from '../../lib/tv';
import {useM3Colors} from '../../theme/M3PaletteContext';
import AppText from './Text';

export default function SettingsPageHeading({title}: {title: string}) {
  const colors = useM3Colors();
  return (
    <AppText
      accessibilityRole="header"
      role={isTV ? 'headlineLargeEmphasized' : 'displayMediumEmphasized'}
      style={[styles.heading, {color: colors.onBackground}]}>
      {title}
    </AppText>
  );
}

const styles = StyleSheet.create({
  heading: {flexShrink: 1, marginBottom: 14},
});

