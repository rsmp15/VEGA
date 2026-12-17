import React from 'react';
import { View } from 'react-native';
import LoadingIndicator from '../../../ui/LoadingIndicator';
import { styles } from './styles';

interface LoaderProps {
  color?: string;
}

export const Loader = ({ color }: LoaderProps) => {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Loading video" style={styles.container}>
      <LoadingIndicator color={color} size={44} />
    </View>
  );
};
