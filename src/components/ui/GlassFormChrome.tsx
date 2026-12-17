import React, {memo, useEffect, useRef, useState} from 'react';
import {Animated, I18nManager, StyleSheet, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {useAppReducedMotion} from '../../lib/hooks/AppMotionContext';
import {glassMaterial, type GlassIntensity} from '../../theme/glassMaterial';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {isLightHex} from '../../theme/seeds';

/** Decorative material only. Native inputs continue to own dragging, accessibility and commits. */
interface GlassFormMaterialProps {
  intensity: GlassIntensity;
  pressed?: boolean;
}

const LENS_WIDTH = 40;
const LENS_HEIGHT = 24;
const TRACK_WIDTH = 64;
const TRACK_HEIGHT = 28;
const spring = {
  stiffness: 320,
  damping: 23,
  mass: 0.65,
  useNativeDriver: true,
  isInteraction: false,
};
const hidden = {
  pointerEvents: 'none' as const,
  accessible: false,
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants' as const,
};

const GlassLens = memo(function GlassLens({
  intensity,
  pressed = false,
}: GlassFormMaterialProps) {
  const colors = useM3Colors();
  const dark = !isLightHex(colors.background);
  const material = glassMaterial(intensity, dark);
  const reducedMotion = useAppReducedMotion();
  const wasPressed = useRef(false);
  const [press] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reducedMotion || !material.enabled) {
      wasPressed.current = false;
      press.setValue(0);
      return;
    }
    if (!pressed && !wasPressed.current) return;
    wasPressed.current = pressed;
    const animation = Animated.spring(press, {...spring, toValue: pressed ? 1 : 0});
    animation.start();
    return () => animation.stop();
  }, [material.enabled, press, pressed, reducedMotion]);

  return (
    <Animated.View
      {...hidden}
      style={[
        styles.lens,
        {
          backgroundColor: material.fill,
          shadowColor: dark ? '#070D19' : '#1F2B3B',
          transform: reducedMotion ? undefined : [
            {scaleX: press.interpolate({inputRange: [0, 1], outputRange: [1, 1.13]})},
            {scaleY: press.interpolate({inputRange: [0, 1], outputRange: [1, 0.93]})},
          ],
        },
      ]}>
      <LinearGradient
        colors={dark ? ['#E2F0FF', '#AFC6E3', '#6F89AA'] : ['#FFFFFF', '#F8FBFF', '#D3DDEA']}
        locations={[0, 0.42, 1]}
        start={{x: 0.3, y: 0}}
        end={{x: 0.7, y: 1}}
        style={[StyleSheet.absoluteFill, styles.lensFill, {borderColor: material.rim}]}
      />
      <View style={[styles.reflection, {opacity: Math.min(0.84, 0.28 + material.intensity * 0.16)}]} />
    </Animated.View>
  );
});

export const GlassToggleChrome = memo(function GlassToggleChrome({
  value, intensity, pressed,
}: GlassFormMaterialProps & {value: boolean}) {
  const colors = useM3Colors();
  const dark = !isLightHex(colors.background);
  const material = glassMaterial(intensity, dark);
  const reducedMotion = useAppReducedMotion();
  const target = value ? 1 : 0;
  const lastTarget = useRef(target);
  const [travel] = useState(() => new Animated.Value(target));
  const distance = TRACK_WIDTH - LENS_WIDTH - 2 * 2;
  const direction = I18nManager.isRTL ? -1 : 1;

  useEffect(() => {
    if (reducedMotion || !material.enabled) {
      lastTarget.current = target;
      travel.setValue(target);
      return;
    }
    if (lastTarget.current === target) return;
    lastTarget.current = target;
    const animation = Animated.spring(travel, {...spring, overshootClamping: true, toValue: target});
    animation.start();
    return () => animation.stop();
  }, [material.enabled, reducedMotion, target, travel]);

  return (
    <View {...hidden} testID="glass-toggle-chrome" style={styles.toggle}>
      <View style={[StyleSheet.absoluteFill, styles.toggleTrack, {backgroundColor: value ? colors.primary : colors.surfaceContainerHighest, borderColor: value ? material.rim : colors.outlineVariant}]} />
      <LinearGradient colors={[material.highlight, 'transparent']} style={[StyleSheet.absoluteFill, styles.toggleTrack]} />
      <Animated.View style={[styles.toggleThumb, {
        transform: [{
          translateX: reducedMotion
            ? target * direction * distance
            : travel.interpolate({inputRange: [0, 1], outputRange: [0, direction * distance]}),
        }],
      }]}>
        <GlassLens intensity={intensity} pressed={pressed} />
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  lens: {
    width: LENS_WIDTH,
    height: LENS_HEIGHT,
    borderRadius: LENS_HEIGHT / 2,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.28,
    shadowRadius: 3,
    elevation: 2,
  },
  lensFill: {
    borderRadius: LENS_HEIGHT / 2,
    borderWidth: StyleSheet.hairlineWidth,
  },
  reflection: {
    position: 'absolute',
    top: 2,
    left: 7,
    right: 7,
    height: 2,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  toggle: {
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
  },
  toggleTrack: {
    borderRadius: TRACK_HEIGHT / 2,
    borderWidth: StyleSheet.hairlineWidth,
  },
  toggleThumb: {
    position: 'absolute',
    start: 2,
    top: 2,
  },
});
