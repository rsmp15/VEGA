import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {StyleSheet, TextInput, View, findNodeHandle} from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {useAppReducedMotion} from '../../lib/hooks/useAppReducedMotion';
import {isTV} from '../../lib/tv';
import useThemeStore from '../../lib/zustand/themeStore';
import {normalizeGlassIntensity} from '../../theme/glassMaterial';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {isLightHex} from '../../theme/seeds';
import AppIcon from '../ui/AppIcon';
import CinemaGlass from '../ui/CinemaGlass';
import CinemaGlassButton from '../ui/CinemaGlassButton';
import SearchField, {type SearchFieldRef} from '../ui/SearchField';

type Props = React.ComponentPropsWithoutRef<typeof SearchField> & {presentation?: 'apple' | 'castle'};

const RADIUS = 999;
const PRESS_SPRING = {damping: 20, stiffness: 280, mass: 0.62};
const CLEAR_FADE = FadeIn.duration(140);

const MobileGlassSearchField = forwardRef<SearchFieldRef, Props>(
  function MobileGlassSearchField(
    {
      value,
      onChangeText,
      onSubmit,
      onClear,
      onFocusChange,
      onNodeHandle,
      placeholder = 'Search',
      presentation,
    },
    ref,
  ) {
    const input = useRef<TextInput>(null);
    const colors = useM3Colors();
    const dark = !isLightHex(colors.background);
    const intensity = useThemeStore(state => state.glassIntensity);
    const castle = presentation === 'castle';
    const radius = presentation === 'apple' ? 9 : RADIUS;
    const glassEnabled = !presentation && normalizeGlassIntensity(intensity) > 0;
    const reduceMotion = useAppReducedMotion();
    const animateGlass = glassEnabled && !reduceMotion;
    const [focused, setFocused] = useState(false);
    const scale = useSharedValue(1);
    const highlight = useSharedValue(0);
    const fieldMotion = useAnimatedStyle(() => ({
      transform: [{scale: scale.get()}],
    }));
    const ringMotion = useAnimatedStyle(() => ({opacity: highlight.get()}));

    useImperativeHandle(
      ref,
      () => ({
        focus: () => input.current?.focus(),
        blur: () => input.current?.blur(),
        getNodeHandle: () =>
          input.current ? findNodeHandle(input.current) : null,
      }),
      [],
    );

    useEffect(() => {
      if (!animateGlass) {
        scale.set(1);
      }
      const opacity = focused ? 1 : 0;
      highlight.set(
        animateGlass ? withTiming(opacity, {duration: 160}) : opacity,
      );
    }, [animateGlass, focused, highlight, scale]);

    const updateFocus = (next: boolean) => {
      setFocused(next);
      onFocusChange?.(next);
      if (!next) {
        scale.set(1);
      }
    };

    return (
      <View style={styles.row}>
        <Animated.View
          style={[
            styles.field,
            presentation && {borderRadius: radius, borderWidth: 0},
            glassEnabled
              ? {borderColor: 'transparent'}
              : {
                  backgroundColor: presentation && dark ? (castle ? '#25262C' : '#1C1C1E') : colors.surfaceContainerHigh,
                  borderColor: colors.outlineVariant,
                },
            fieldMotion,
          ]}>
          {glassEnabled && (
            <CinemaGlass
              dark={dark}
              intensity={intensity}
              cornerRadius={RADIUS}
            />
          )}
          <Animated.View
            testID="search-glass-focus-ring"
            pointerEvents="none"
            accessible={false}
            style={[
              styles.focusRing,
              {borderColor: colors.primary, borderRadius: radius},
              ringMotion,
            ]}
          />
          <TextInput
            ref={input}
            accessibilityLabel={placeholder}
            value={value}
            onChangeText={onChangeText}
            onSubmitEditing={event => onSubmit(event.nativeEvent.text)}
            onFocus={() => updateFocus(true)}
            onBlur={() => updateFocus(false)}
            onPressIn={() => {
              if (animateGlass) scale.set(withSpring(1.02, PRESS_SPRING));
            }}
            onPressOut={() => {
              if (animateGlass) scale.set(withSpring(1, PRESS_SPRING));
            }}
            onLayout={() =>
              onNodeHandle?.(
                input.current ? findNodeHandle(input.current) : null,
              )
            }
            placeholder={placeholder}
            placeholderTextColor={colors.onSurfaceVariant}
            selectionColor={colors.primary}
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
            style={[styles.input, presentation && {minHeight: castle ? 44 : 57}, {color: colors.onSurface}]}
          />
          <View
            pointerEvents="none"
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            style={styles.searchIcon}>
            <AppIcon
              name="magnify"
              size={22}
              strokeWidth={focused ? 2.2 : 1.75}
              color={focused ? colors.primary : colors.onSurfaceVariant}
            />
          </View>
        </Animated.View>
        {!!onClear && value.length > 0 && (
          <Animated.View entering={animateGlass ? CLEAR_FADE : undefined}>
            <CinemaGlassButton
              accessibilityLabel="Clear search"
              dark={dark}
              cornerRadius={RADIUS}
              style={styles.clearButton}
              onPress={() => {
                onChangeText('');
                onClear();
              }}>
              <AppIcon name="close" size={20} color={colors.onSurface} />
            </CinemaGlassButton>
          </Animated.View>
        )}
      </View>
    );
  },
);

// This screen opts into the glass field; other shared SearchField call sites
// (Settings, Results and TV navigation) keep their current rendering and focus.
export default forwardRef<SearchFieldRef, Props>(
  function GlassSearchField({presentation, ...props}, ref) {
    return isTV ? (
      <SearchField {...props} ref={ref} />
    ) : (
      <MobileGlassSearchField {...props} presentation={presentation} ref={ref} />
    );
  },
);

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: 8},
  field: {flex: 1, minWidth: 0, borderWidth: 1, borderRadius: RADIUS},
  input: {
    minHeight: 52,
    paddingStart: 48,
    paddingEnd: 14,
    paddingVertical: 10,
    fontSize: 16,
  },
  searchIcon: {
    position: 'absolute',
    start: 15,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  focusRing: {
    ...StyleSheet.absoluteFill,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: RADIUS,
  },
  clearButton: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
