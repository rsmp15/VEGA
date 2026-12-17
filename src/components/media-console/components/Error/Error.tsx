import React from 'react';
import {View} from 'react-native';
import Text from '../../../ui/Text';
import AppIcon from '../../../ui/AppIcon';
import {styles} from './styles';

interface ErrorProps {
  error: boolean;
}

export const Error = ({error}: ErrorProps) => {
  if (error) {
    return (
      <View style={styles.container}>
        <AppIcon name="error-outline" size={40} color="#FDA9AC" />
        <Text role="titleMediumEmphasized" accessibilityRole="alert" style={styles.text}>Video unavailable</Text>
      </View>
    );
  }
  return null;
};
