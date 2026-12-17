import React, {useEffect, useRef, useState} from 'react';
import {BlurTargetView} from 'expo-blur';
import {Platform, StyleSheet, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import CinemaGlass from '../../../components/ui/CinemaGlass';
import SettingsSliderRow from '../../../components/ui/SettingsSliderRow';
import SettingsSwitchRow from '../../../components/ui/SettingsSwitchRow';
import AppText from '../../../components/ui/Text';
import useThemeStore from '../../../lib/zustand/themeStore';
import {isTV} from '../../../lib/tv';
import {useM3Colors} from '../../../theme/M3PaletteContext';
import {
  canUseGlassBackdrop,
  GLASS_INTENSITY_LABELS,
  normalizeGlassIntensity,
} from '../../../theme/glassMaterial';
import {isLightHex} from '../../../theme/seeds';

export default function GlassAppearanceSettings() {
  const colors = useM3Colors();
  const dark = !isLightHex(colors.background);
  const supported = canUseGlassBackdrop(Platform.OS, Platform.Version, isTV);
  const blurEnabled = useThemeStore(state => state.blurEnabled);
  const setBlurEnabled = useThemeStore(state => state.setBlurEnabled);
  const saved = useThemeStore(state => state.glassIntensity);
  const setSaved = useThemeStore(state => state.setGlassIntensity);
  const [draft, setDraft] = useState(() => normalizeGlassIntensity(saved));
  const blurTarget = useRef<View>(null);
  const [targetReady, setTargetReady] = useState(false);

  useEffect(() => setDraft(normalizeGlassIntensity(saved)), [saved]);

  const artwork = (
    <LinearGradient
      colors={['#385f92', '#6b91be', '#443853']}
      start={{x: 0, y: 0}}
      end={{x: 1, y: 1}}
      style={StyleSheet.absoluteFill}>
      <View style={styles.spark} />
      <View style={styles.disc} />
      <View style={styles.edge} />
    </LinearGradient>
  );

  return (
    <>
      <SettingsSliderRow
        title="Glass intensity"
        icon="tune-variant"
        description="Adjust the tint, highlight and available blur. Off keeps a solid finish."
        value={draft}
        min={0}
        max={3}
        step={1}
        widestValue="Balanced"
        valueDisplay={GLASS_INTENSITY_LABELS[draft]}
        accessibilityValueText={GLASS_INTENSITY_LABELS[draft]}
        onValueChange={value => setDraft(normalizeGlassIntensity(value))}
        onValueChangeFinished={setSaved}
        divider={false}
      />
      <View
        testID="glass-finish-preview"
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.preview}>
        {supported && Platform.OS === 'android' ? (
          <BlurTargetView
            ref={blurTarget}
            style={StyleSheet.absoluteFill}
            onLayout={() => setTargetReady(true)}>
            {artwork}
          </BlurTargetView>
        ) : artwork}
        <View style={styles.tile}>
          <CinemaGlass
            intensity={draft}
            dark={dark}
            live={Platform.OS === 'ios' || targetReady}
            blurTarget={blurTarget}
            cornerRadius={18}
          />
          <View style={[styles.glyph, {borderColor: dark ? '#d4e6ff' : '#2a4669'}]} />
          <AppText
            role="labelLargeEmphasized"
            style={{color: dark ? '#f1f6ff' : '#14243c'}}>
            Glass preview
          </AppText>
        </View>
      </View>
      {supported && (
        <SettingsSwitchRow
          title="Blur effects"
          icon="blur"
          description={
            dark
              ? 'Use live backdrop blur on supported surfaces. Turn off for a lighter glass finish.'
              : 'Use live backdrop blur in dark mode. Light mode uses the lightweight finish.'
          }
          value={blurEnabled}
          onValueChange={setBlurEnabled}
          divider={false}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  preview: {
    marginHorizontal: 16,
    marginBottom: 14,
    minHeight: 88,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 17,
    overflow: 'hidden',
  },
  tile: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '95%',
    borderRadius: 18,
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  spark: {position: 'absolute', top: 11, start: '17%', backgroundColor: '#c8e1ff', height: 19, width: 19, borderRadius: 10},
  disc: {position: 'absolute', top: -25, start: '43%', backgroundColor: '#84accf', height: 116, width: 116, borderRadius: 58},
  edge: {position: 'absolute', bottom: 0, end: '13%', width: 26, height: 88, backgroundColor: '#b0c6e7', transform: [{rotate: '24deg'}]},
  glyph: {height: 10, width: 10, borderRadius: 5, borderWidth: StyleSheet.hairlineWidth},
});
