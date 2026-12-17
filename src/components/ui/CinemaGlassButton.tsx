import React, {forwardRef, useEffect} from 'react';
import {Pressable, type PressableProps, type StyleProp, type View, type ViewStyle} from 'react-native';
import Animated, {useAnimatedStyle, useSharedValue, withSpring} from 'react-native-reanimated';
import useThemeStore from '../../lib/zustand/themeStore';
import {useAppReducedMotion} from '../../lib/hooks/useAppReducedMotion';
import {normalizeGlassIntensity} from '../../theme/glassMaterial';
import CinemaGlass from './CinemaGlass';

const Press = Animated.createAnimatedComponent(Pressable);
const RETURN_SPRING = {damping: 20, stiffness: 280, mass: 0.62, overshootClamping: true};
type GlassButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  children: React.ReactNode;
  dark?: boolean;
  cornerRadius?: number;
  style?: StyleProp<ViewStyle>;
};

/** Lightweight glass for phone CTAs and icon actions, never a live blur per button. */
const CinemaGlassButton = forwardRef<View, GlassButtonProps>(
  function CinemaGlassButton({
    children,
    dark = true,
    cornerRadius = 24,
    style,
    onPressIn,
    onPressOut,
    accessibilityRole = 'button',
    ...props
  }, ref) {
    const mode = useThemeStore(state => state.glassIntensity);
    const reducedMotion = useAppReducedMotion();
    const animate = normalizeGlassIntensity(mode) > 0 && !reducedMotion && !props.disabled;
    const scale = useSharedValue(1);
    const pressStyle = useAnimatedStyle(() => ({transform: [{scale: scale.get()}]}));

    useEffect(() => {
      if (!animate) scale.set(1);
    }, [animate, scale]);

    return (
      <Press
        {...props}
        ref={ref}
        accessibilityRole={accessibilityRole}
        onPressIn={event => {
          if (animate) scale.set(withSpring(0.96, RETURN_SPRING));
          onPressIn?.(event);
        }}
        onPressOut={event => {
          if (animate) scale.set(withSpring(1, RETURN_SPRING));
          onPressOut?.(event);
        }}
        style={[style, {borderRadius: cornerRadius, overflow: 'hidden'}, pressStyle]}>
        <CinemaGlass dark={dark} cornerRadius={cornerRadius} />
        {children}
      </Press>
    );
  },
);

export default CinemaGlassButton;
