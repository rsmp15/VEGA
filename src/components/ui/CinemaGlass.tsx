import React, {type RefObject} from 'react';
import {BlurView} from 'expo-blur';
import {Platform, StyleSheet, type View as NativeView, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import useThemeStore from '../../lib/zustand/themeStore';
import {isTV} from '../../lib/tv';
import {canUseGlassBackdrop, glassMaterial, type GlassIntensity} from '../../theme/glassMaterial';

interface CinemaGlassProps {
  dark: boolean;
  /** Use a local draft rather than changing the running app when previewing. */
  intensity?: GlassIntensity;
  /** Only a single explicit preview/backdrop should request live blur. */
  live?: boolean;
  blurTarget?: RefObject<NativeView | null>;
  cornerRadius?: number;
}

/** A tint, rim and highlight do all of the work for ordinary controls. */
export default function CinemaGlass({
  dark,
  intensity,
  live = false,
  blurTarget,
  cornerRadius = 0,
}: CinemaGlassProps) {
  const saved = useThemeStore(state => state.glassIntensity);
  const blurEnabled = useThemeStore(state => state.blurEnabled);
  const canBlur = live && dark && blurEnabled &&
    canUseGlassBackdrop(Platform.OS, Platform.Version, isTV) &&
    (Platform.OS === 'ios' || Boolean(blurTarget?.current));
  const material = glassMaterial(intensity ?? saved, dark, canBlur);

  return (
    <View pointerEvents="none" style={[styles.layer, {borderRadius: cornerRadius}]}>
      {material.enabled ? (
        <>
          {material.blur > 0 ? (
            <BlurView
              tint="systemChromeMaterialDark"
              intensity={material.blur}
              blurMethod="dimezisBlurViewSdk31Plus"
              blurTarget={blurTarget}
              style={StyleSheet.absoluteFill}
            />
          ) : null}
          <LinearGradient
            colors={[material.top, material.bottom]}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={[material.highlight, 'rgba(255,255,255,0)']}
            locations={[0, 0.56]}
            style={StyleSheet.absoluteFill}
          />
          <View
            style={[
              StyleSheet.absoluteFill,
              {borderColor: material.rim, borderWidth: StyleSheet.hairlineWidth, borderRadius: cornerRadius},
            ]}
          />
        </>
      ) : (
        <View style={[StyleSheet.absoluteFill, {backgroundColor: material.fill}]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden'},
});
