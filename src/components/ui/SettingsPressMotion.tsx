import React, {useEffect, useRef, useState} from 'react';
import {Animated, type StyleProp, type ViewStyle} from 'react-native';
import {useAppReducedMotion} from '../../lib/hooks/AppMotionContext';
import {isTV} from '../../lib/tv';
import {useGlassControls} from '../../theme/GlassControlContext';

export default function SettingsPressMotion({
  pressed,
  children,
  style,
}: {
  pressed: boolean;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const reducedMotion = useAppReducedMotion();
  const glass = useGlassControls();
  const animate = !isTV && !reducedMotion && glass !== 0;
  const wasPressed = useRef(false);
  const [scale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!animate) {
      wasPressed.current = false;
      scale.setValue(1);
      return;
    }
    if (!pressed && !wasPressed.current) return;
    wasPressed.current = pressed;
    const spring = Animated.spring(scale, {
      toValue: pressed ? 0.986 : 1,
      stiffness: 420,
      damping: 32,
      mass: 0.64,
      isInteraction: false,
      useNativeDriver: true,
    });
    spring.start();
    return () => spring.stop();
  }, [animate, pressed, scale]);

  return (
    <Animated.View style={[style, animate ? {transform: [{scale}]} : null]}>
      {children}
    </Animated.View>
  );
}
