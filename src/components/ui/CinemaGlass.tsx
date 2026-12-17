import React from 'react';
import {BlurView} from 'expo-blur';
import {Platform, StyleSheet, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import useThemeStore from '../../lib/zustand/themeStore';

/** Decorative only: a contrast veil remains when native blur is unavailable. */
export default function CinemaGlass({dark}: {dark: boolean}) {
  const blurEnabled = useThemeStore(state => state.blurEnabled);
  const blurStrength = useThemeStore(state => state.blurStrength);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Platform.OS === 'ios' && blurEnabled && blurStrength > 0 && (
        <BlurView
          tint={dark ? 'dark' : 'light'}
          intensity={Math.min(60, blurStrength)}
          style={StyleSheet.absoluteFill}
        />
      )}
      <LinearGradient
        colors={
          dark
            ? ['rgba(44,50,65,0.86)', 'rgba(16,20,32,0.92)']
            : ['rgba(255,255,255,0.94)', 'rgba(234,238,247,0.9)']
        }
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}
