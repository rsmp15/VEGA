import {useAppReducedMotion} from '../../lib/hooks/useAppReducedMotion';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {BlurView} from 'expo-blur';
import LinearGradient from 'react-native-linear-gradient';
import {GestureDetector} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {
  I18nManager,
  Keyboard,
  type LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  GLASS_BAR_BOTTOM_MARGIN,
  GLASS_BAR_HEIGHT_COMPACT,
  GLASS_BAR_HEIGHT_WITH_LABELS,
  GLASS_SPLIT_BAR_HEIGHT_COMPACT,
  GLASS_BAR_MIN_BOTTOM_INSET,
  GLASS_BAR_PADDING,
} from './FloatingTabBarInsetContext';
import {GlassTabBarItem, type GlassTabItem} from './GlassTabBarItem';
import {AnimatedTabIcon} from './AnimatedTabIcon';
import {useGlassTabBarGesture} from './useGlassTabBarGesture';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {isLightHex} from '../../theme/seeds';
import {useAmbientBackdrop} from '../../theme/ThemeBackdropContext';
import useThemeStore from '../../lib/zustand/themeStore';
import {canUseGlassBackdrop, glassMaterial, withGlassAlpha} from '../../theme/glassMaterial';

export type {GlassTabItem};

interface GlassTabBarProps {
  items: GlassTabItem[];
  selectedIndex: number;
  groupSelectionVisible?: boolean;
  standaloneSearch?: {
    item: GlassTabItem;
    selected: boolean;
    onSelect: () => boolean;
  };
  showLabels: boolean;
  hideOnKeyboard?: boolean;
  hidden?: boolean;
  blurTarget?: View;
  onSelect: (index: number, options?: {skipHaptic?: boolean}) => boolean;
}

const SUBPAGE_TRANSITION_MS = 200;
const GlassTabBarBackdrop = React.memo(function BarBackdrop({
  blurActive,
  blurTarget,
  isLight,
  blurStrength,
  gradientColors,
  materialEnabled,
}: {
  blurActive: boolean;
  blurTarget?: View;
  isLight: boolean;
  blurStrength: number;
  gradientColors: readonly [string, string];
  materialEnabled: boolean;
}) {
  const blurTargetRef = useMemo(
    () => (blurTarget ? {current: blurTarget} : undefined),
    [blurTarget],
  );

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {blurActive && (Platform.OS === 'ios' || blurTarget) && (
        <BlurView
          style={StyleSheet.absoluteFill}
          tint={isLight ? 'systemChromeMaterialLight' : 'systemChromeMaterialDark'}
          intensity={Math.max(1, blurStrength)}
          blurReductionFactor={3.5}
          blurMethod={blurTarget ? 'dimezisBlurViewSdk31Plus' : undefined}
          blurTarget={blurTargetRef}
        />
      )}
      {materialEnabled ? (
        <LinearGradient colors={[...gradientColors]} style={StyleSheet.absoluteFill} />
      ) : null}
    </View>
  );
});

export const GlassTabBar = React.memo(function GlassBar({
  items,
  selectedIndex,
  groupSelectionVisible = true,
  standaloneSearch,
  showLabels,
  hideOnKeyboard = false,
  hidden = false,
  blurTarget,
  onSelect,
}: GlassTabBarProps) {
  const colors = useM3Colors();
  const isLight = isLightHex(colors.background);
  const blurSetting = useThemeStore(state => state.blurEnabled);
  const glassIntensity = useThemeStore(state => state.glassIntensity);
  const ambientBackdrop = useAmbientBackdrop();
  // Dark phones may opt into real blur. Android 9–11 and light/TV layouts
  // keep the contrast veil without the cost of an older blur pipeline.
  const blurSupported = canUseGlassBackdrop(Platform.OS, Platform.Version, false);
  const material = glassMaterial(glassIntensity, !isLight, blurSetting && !isLight && blurSupported);
  const backdropGradientColors = useMemo<readonly [string, string]>(
    () =>
      ambientBackdrop
        ? [
            withGlassAlpha(ambientBackdrop.glassSurface, material.tint),
            withGlassAlpha(ambientBackdrop.glassSurfaceBottom, Math.min(1, material.tint + 0.07)),
          ]
        : [material.top, material.bottom],
    [ambientBackdrop, material.bottom, material.tint, material.top],
  );
  const useBlur = material.blur > 0;
  const insets = useSafeAreaInsets();
  const {width: windowWidth} = useWindowDimensions();
  const reducedMotion = Boolean(useAppReducedMotion());
  const rtl = I18nManager.isRTL;
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [blurActive, setBlurActive] = useState(!hidden);
  const hiddenRef = useRef(hidden);

  useEffect(() => {
    hiddenRef.current = hidden;
  }, [hidden]);

  useEffect(() => {
    if (!hideOnKeyboard) {
      setKeyboardVisible(false);
      return;
    }
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => {
      setKeyboardVisible(true);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [hideOnKeyboard]);

  const hideProgress = useSharedValue(hidden ? 1 : 0);
  const windowWidthShared = useSharedValue(windowWidth);

  useEffect(() => {
    windowWidthShared.set(windowWidth);
  }, [windowWidth, windowWidthShared]);

  const handleHideFinished = useCallback(() => {
    if (hiddenRef.current) {
      setBlurActive(false);
    }
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      hideProgress.set(hidden ? 1 : 0);
      setBlurActive(!hidden);
      return;
    }
    if (!hidden) {
      setBlurActive(true);
    }
    hideProgress.set(
      withTiming(
        hidden ? 1 : 0,
        {
          duration: SUBPAGE_TRANSITION_MS,
          easing: Easing.inOut(Easing.cubic),
        },
        finished => {
          'worklet';
          if (finished && hidden) {
            runOnJS(handleHideFinished)();
          }
        },
      ),
    );
  }, [handleHideFinished, hidden, hideProgress, reducedMotion]);

  const subpageStyle = useAnimatedStyle(() => {
    const progress = hideProgress.get();
    const direction = rtl ? 1 : -1;
    const offset = progress * windowWidthShared.get() * direction;
    return {
      opacity: 1 - progress,
      transform: [{translateX: offset === 0 ? 0 : offset}],
    };
  });

  const {barWidth, position, gesture, lens, pressHighlight, handleBarLayout} =
    useGlassTabBarGesture({
      itemCount: items.length,
      selectedIndex,
      selectionVisible: groupSelectionVisible,
      reducedMotion,
      rtl,
      hidden,
      onSelect,
    });

  const onBarLayout = useCallback(
    (event: LayoutChangeEvent) => {
      handleBarLayout(event.nativeEvent.layout.width);
    },
    [handleBarLayout],
  );

  if (hideOnKeyboard && keyboardVisible) {
    return null;
  }

  const pillHeight = showLabels
    ? GLASS_BAR_HEIGHT_WITH_LABELS
    : standaloneSearch ? GLASS_SPLIT_BAR_HEIGHT_COMPACT : GLASS_BAR_HEIGHT_COMPACT;
  const pillRadius = pillHeight / 2;
  const selectionRadius = showLabels ? 28 : standaloneSearch ? 25 : 22;
  const compactText = items.length >= 5;
  const selectionFill = material.enabled
    ? ambientBackdrop
      ? withGlassAlpha(ambientBackdrop.glassSelection, material.intensity === 3 ? 0.23 : 0.16)
      : material.selection
    : colors.surfaceContainerHighest;
  const sidePadding = standaloneSearch ? Math.max(14, Math.min(24, Math.round(windowWidth * 0.051))) : 16;
  const paddingLeft = Math.max(insets.left, sidePadding);
  const paddingRight = Math.max(insets.right, sidePadding);
  const splitWidth = Math.max(0, Math.min(500, windowWidth - paddingLeft - paddingRight));
  const searchGap = 8;
  const tabWidth =
    barWidth > 0
      ? Math.max(0, barWidth - GLASS_BAR_PADDING * 2) /
        Math.max(1, items.length)
      : 0;

  return (
    <Animated.View
      pointerEvents={hidden ? 'none' : 'box-none'}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      style={[
        styles.overlay,
        {
          paddingBottom:
            Math.max(insets.bottom, GLASS_BAR_MIN_BOTTOM_INSET) +
            GLASS_BAR_BOTTOM_MARGIN,
          paddingLeft,
          paddingRight,
        },
        subpageStyle,
      ]}>
      <View style={[styles.barRow, standaloneSearch && {width: splitWidth, gap: searchGap}]}>
        <View
          style={[
            styles.shadowShell,
            isLight && styles.lightShadowShell,
            {
              borderRadius: pillRadius,
              width: standaloneSearch
                ? Math.max(0, splitWidth - pillHeight - searchGap)
                : items.length * 68 + GLASS_BAR_PADDING * 2,
            },
          ]}>
          <GestureDetector gesture={gesture}>
            <View
              onLayout={onBarLayout}
              style={[
                styles.glassBar,
                isLight && styles.lightGlassBar,
                {
                  height: pillHeight,
                  borderRadius: pillRadius,
                  paddingHorizontal: GLASS_BAR_PADDING,
                  borderColor: material.enabled ? material.rim : colors.outlineVariant,
                  backgroundColor: material.enabled ? 'transparent' : colors.surfaceContainer,
                },
              ]}>
              <GlassTabBarBackdrop
                blurStrength={material.blur}
                blurActive={useBlur && blurActive}
                blurTarget={blurTarget}
                isLight={isLight}
                gradientColors={backdropGradientColors}
                materialEnabled={material.enabled}
              />
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.glassSelection,
                  isLight && styles.lightGlassSelection,
                  {
                    width: tabWidth,
                    borderRadius: selectionRadius,
                    backgroundColor: selectionFill,
                    borderColor: material.enabled ? material.rim : colors.outlineVariant,
                  },
                  lens,
                ]}>
                <Animated.View
                  pointerEvents="none"
                  style={[
                    StyleSheet.absoluteFill,
                    styles.glassSelectionHighlight,
                    isLight && styles.lightGlassSelectionHighlight,
                    {
                      borderRadius: selectionRadius,
                      backgroundColor: material.selectionHighlight,
                      borderColor: material.rim,
                    },
                    pressHighlight,
                  ]}
                />
              </Animated.View>
              {items.map((item, index) => (
                <GlassTabBarItem
                  key={item.key}
                  item={item}
                  index={index}
                  isFocused={groupSelectionVisible && index === selectedIndex}
                  groupSelectionVisible={groupSelectionVisible}
                  showLabels={showLabels}
                  compactText={compactText}
                  reducedMotion={reducedMotion}
                  position={position}
                  onSelect={onSelect}
                />
              ))}
            </View>
          </GestureDetector>
        </View>
        {standaloneSearch ? (
          <View
            style={[styles.shadowShell, isLight && styles.lightShadowShell,
              {width: pillHeight, height: pillHeight, borderRadius: pillRadius}]}>
            <Pressable
              testID="standalone-search-tab"
              accessibilityRole="tab"
              accessibilityLabel={standaloneSearch.item.accessibilityLabel || standaloneSearch.item.label}
              accessibilityState={{selected: standaloneSearch.selected}}
              onPress={standaloneSearch.onSelect}
              style={({pressed}) => [styles.searchCircle,
                {
                  borderRadius: pillRadius,
                  borderColor: material.enabled ? material.rim : colors.outlineVariant,
                  backgroundColor: material.enabled ? 'transparent' : colors.surfaceContainer,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}>
              <GlassTabBarBackdrop
                blurStrength={material.blur}
                blurActive={useBlur && blurActive}
                blurTarget={blurTarget}
                isLight={isLight}
                gradientColors={backdropGradientColors}
                materialEnabled={material.enabled}
              />
              {standaloneSearch.selected ? (
                <View pointerEvents="none" style={[
                  styles.searchSelection,
                  {
                    borderRadius: selectionRadius,
                    backgroundColor: selectionFill,
                    borderColor: material.enabled ? material.rim : colors.outlineVariant,
                  },
                ]} />
              ) : null}
              <AnimatedTabIcon
                name={standaloneSearch.item.icon}
                active={standaloneSearch.selected}
                color={standaloneSearch.selected
                  ? isLight ? '#174A83' : '#BDDBFF'
                  : isLight ? '#141820' : '#F4F7FF'}
                size={24}
              />
            </Pressable>
          </View>
        ) : null}
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
    zIndex: 20,
  },
  barRow: {flexDirection: 'row', alignItems: 'center', alignSelf: 'center', maxWidth: '100%'},
  searchCircle: {
    flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  searchSelection: {
    position: 'absolute',
    top: GLASS_BAR_PADDING, right: GLASS_BAR_PADDING,
    bottom: GLASS_BAR_PADDING, left: GLASS_BAR_PADDING,
    borderWidth: StyleSheet.hairlineWidth,
  },
  shadowShell: {
    maxWidth: '100%',
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 14,
  },
  lightShadowShell: {
    shadowOpacity: 0.14,
  },
  glassBar: {
    alignItems: 'center',
    flexDirection: 'row',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.09)',
    overflow: 'hidden',
  },
  lightGlassBar: {
    borderColor: 'rgba(20, 20, 24, 0.1)',
  },
  glassSelection: {
    position: 'absolute',
    top: GLASS_BAR_PADDING,
    bottom: GLASS_BAR_PADDING,
    start: GLASS_BAR_PADDING,
    borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  lightGlassSelection: {
    backgroundColor: 'rgba(20, 20, 24, 0.08)',
    borderColor: 'rgba(20, 20, 24, 0.06)',
  },
  glassSelectionHighlight: {
    borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  lightGlassSelectionHighlight: {
    backgroundColor: 'rgba(255, 255, 255, 0.36)',
    borderColor: 'rgba(20, 20, 24, 0.14)',
  },
});
