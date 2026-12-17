import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {NavigationContext} from '@react-navigation/native';
import {
  AppState,
  Platform,
  StyleSheet,
  UIManager,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type {LottieViewProps} from 'lottie-react-native';
import {useAppReducedMotion} from '../../lib/hooks/useAppReducedMotion';

type StateAccent = 'onboarding' | 'search' | 'library' | 'downloads';
type Props = {
  accent: StateAccent;
  color: string;
  size: number;
  enabled?: boolean;
  compact?: boolean;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

const OutsideNavigation =
  createContext<React.ContextType<typeof NavigationContext>>(undefined);

function hasNativeMotionView() {
  // TV uses the same static Hugeicons as reduced-motion mode. Also guard OTA
  // bundles rendered by an older binary whose Lottie view is not registered.
  if (Platform.isTV || (Platform.OS !== 'android' && Platform.OS !== 'ios')) {
    return false;
  }
  try {
    return UIManager.hasViewManagerConfig?.('LottieAnimationView') === true;
  } catch {
    // Bridgeless can report that its native component registry is unavailable.
    return false;
  }
}

function readComposition(accent: StateAccent): LottieViewProps['source'] {
  // Metro bundles these local JSONs, but only the mounted state parses its asset.
  switch (accent) {
    case 'onboarding':
      return require('../../../assets/motion/onboarding.json');
    case 'search':
      return require('../../../assets/motion/search.json');
    case 'library':
      return require('../../../assets/motion/library.json');
    case 'downloads':
      return require('../../../assets/motion/downloads.json');
  }
}

function AccentLayer({
  accent,
  color,
  onStart,
  onFinish,
}: Pick<Props, 'accent' | 'color'> & {
  onStart: () => void;
  onFinish: () => void;
}) {
  // Resolve the native dependency only after the platform and capability checks.
  const LottieView = require('lottie-react-native')
    .default as React.ComponentType<LottieViewProps>;
  const composition = useMemo(() => readComposition(accent), [accent]);
  const filters = useMemo(() => [{keypath: '**.Ink', color}], [color]);
  useEffect(onStart, [onStart]);

  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={StyleSheet.absoluteFill}>
      <LottieView
        testID="state-accent-motion"
        source={composition}
        colorFilters={filters}
        style={StyleSheet.absoluteFill}
        resizeMode="contain"
        speed={1}
        autoPlay
        loop={false}
        onAnimationFinish={onFinish}
        onAnimationFailure={onFinish}
      />
    </View>
  );
}

/**
 * A short decorative arrival, not a loading indicator. Its centered stage is
 * reserved in the layout so animation never draws over copy or actions.
 */
export default function StateAccentMotion({
  accent,
  color,
  size,
  enabled = true,
  compact = false,
  children,
  style,
}: Props) {
  const {height, fontScale} = useWindowDimensions();
  const frame = Platform.isTV
    ? size
    : Math.max(size, compact || height < 580 || fontScale > 1.3 ? 68 : 116);
  const reduceMotion = useAppReducedMotion();
  const navigation = useContext(NavigationContext ?? OutsideNavigation);
  const supported =
    enabled && !reduceMotion && hasNativeMotionView() && !!navigation;
  const [visible, setVisible] = useState(false);
  const [finished, setFinished] = useState(false);
  const started = useRef(false);
  const onStart = React.useCallback(() => {
    started.current = true;
  }, []);
  const onFinish = React.useCallback(() => {
    setFinished(true);
  }, []);

  useEffect(() => {
    if (!supported || !navigation || finished) return;
    let active = AppState.currentState === 'active';
    let focused = navigation.isFocused();
    const refresh = () => {
      const next = active && focused;
      setVisible(next);
      // Never re-play an interrupted accent on tab switches or resumes.
      if (!next && started.current) setFinished(true);
    };
    const activity = AppState.addEventListener('change', state => {
      active = state === 'active';
      refresh();
    });
    const focus = navigation.addListener('focus', () => {
      focused = true;
      refresh();
    });
    const blur = navigation.addListener('blur', () => {
      focused = false;
      refresh();
    });
    refresh();
    return () => {
      activity.remove();
      focus();
      blur();
    };
  }, [finished, navigation, supported]);

  useEffect(() => {
    if (!supported && started.current) setFinished(true);
  }, [supported]);

  return (
    <View
      testID="state-accent-stage"
      style={[styles.frame, {width: frame, height: frame}, style]}>
      {supported && visible && !finished ? (
        <AccentLayer
          accent={accent}
          color={color}
          onStart={onStart}
          onFinish={onFinish}
        />
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    alignSelf: 'center',
    flexShrink: 0,
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
