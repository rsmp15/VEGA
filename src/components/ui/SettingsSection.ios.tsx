import React, {ReactNode} from 'react';
import {StyleSheet, View} from 'react-native';
import {useM3Colors} from '../../theme/M3PaletteContext';
import SettingsSectionHeading from './SettingsSectionHeading';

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
    <View style={{marginBottom: 24}}>
      <SettingsSectionHeading title={title} action={headerAction} />
      <View
        style={{
          borderRadius: 14,
          overflow: 'hidden',
          backgroundColor: colors.surfaceContainer,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.outlineVariant,
        }}>
        {children}
      </View>
    </View>
  );
};

export default SettingsSection;
