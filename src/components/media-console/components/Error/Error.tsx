import React from 'react';
import {Text, View} from 'react-native';
import AppIcon from '../../../ui/AppIcon';
import {styles} from './styles';

interface ErrorProps {
  error: boolean;
}

export const Error = ({error}: ErrorProps) => {
  if (error) {
    return (
      <View style={styles.container}>
        <AppIcon name="error-outline" size={48} color="tomato" />
        <Text style={styles.text}>Video unavailable</Text>
      </View>
    );
  }
  return null;
};
