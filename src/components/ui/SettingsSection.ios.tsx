import React, {ReactNode} from 'react';
import {StyleSheet, View} from 'react-native';
import {useM3Colors} from '../../theme/M3PaletteContext';
import AppText from './Text';

interface SettingsSectionProps {
  title: string;
  children: ReactNode;
  headerAction?: ReactNode;
}

const SettingsSection = ({
  title,
  children,
  headerAction,
}: SettingsSectionProps) => {
  const colors = useM3Colors();

  return (
    <View style={{marginBottom: 20}}>
      <View
        style={{
          marginBottom: 8,
          paddingHorizontal: 14,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
        <AppText
          accessibilityRole="header"
          role="titleMediumEmphasized"
          style={{
            color: colors.onSurface,
            flexShrink: 1,
          }}>
          {title}
        </AppText>
        {headerAction}
      </View>
      <View
        style={{
          borderRadius: 16,
          overflow: 'hidden',
          backgroundColor: colors.surfaceContainerLow,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.outlineVariant,
        }}>
        {children}
      </View>
    </View>
  );
};

export default SettingsSection;
