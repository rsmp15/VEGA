import React, {ReactNode} from 'react';
import {View} from 'react-native';
import Surface from './Surface';
import AppText from './Text';
import {isTV} from '../../lib/tv';

interface SettingsSectionProps {
  title: string;
  children: ReactNode;
  headerAction?: ReactNode;
}

const SettingsSection = ({title, children, headerAction}: SettingsSectionProps) => (
  <View className="mb-5">
    <View className="mb-2 flex-row items-center justify-between">
      <AppText accessibilityRole="header" role="titleMediumEmphasized" className="shrink text-m3-on-surface">
        {title}
      </AppText>
      {headerAction}
    </View>
    <Surface level="low" style={isTV ? undefined : {borderRadius: 16}} className={isTV ? undefined : 'overflow-hidden'}>
      {children}
    </Surface>
  </View>
);

export default SettingsSection;
