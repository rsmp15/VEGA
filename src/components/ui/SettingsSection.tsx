import React, {ReactNode} from 'react';
import {View} from 'react-native';
import Surface from './Surface';
import SettingsSectionHeading from './SettingsSectionHeading';
import {isTV} from '../../lib/tv';

interface SettingsSectionProps {
  title: string;
  children: ReactNode;
  headerAction?: ReactNode;
}

const SettingsSection = ({title, children, headerAction}: SettingsSectionProps) => (
  <View className="mb-6">
    <SettingsSectionHeading title={title} action={headerAction} />
    <Surface level="default" style={isTV ? undefined : {borderRadius: 14}} className={isTV ? undefined : 'overflow-hidden'}>
      {children}
    </Surface>
  </View>
);

export default SettingsSection;
