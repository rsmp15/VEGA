import React, {useCallback} from 'react';
import {StyleSheet, View} from 'react-native';
import Animated, {
  type SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';
import AppText from '../ui/Text';
import {AnimatedTabIcon, type AnimatedTabIconName} from './AnimatedTabIcon';
import {GLASS_BAR_PADDING} from './FloatingTabBarInsetContext';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {isLightHex} from '../../theme/seeds';

export interface GlassTabItem {
  key: string;
  label: string;
  icon: AnimatedTabIconName;
  accessibilityLabel?: string;
}

interface GlassTabBarItemProps {
  item: GlassTabItem;
  index: number;
  isFocused: boolean;
  groupSelectionVisible?: boolean;
  showLabels: boolean;
  compactText: boolean;
  reducedMotion: boolean;
  position: SharedValue<number>;
  onSelect: (index: number, options?: {skipHaptic?: boolean}) => boolean;
}

export const GlassTabBarItem = React.memo(function GlassItem({
  item,
  index,
  isFocused,
  groupSelectionVisible = true,
  showLabels,
  compactText,
  reducedMotion,
  position,
  onSelect,
}: GlassTabBarItemProps) {
  const colors = useM3Colors();
  const isLight = isLightHex(colors.background);
  const itemColor = isFocused
    ? isLight ? '#174A83' : '#BDDBFF'
    : isLight ? '#141820' : '#F4F7FF';

  const contentOpacityStyle = useAnimatedStyle(() => {
    if (!groupSelectionVisible) return {opacity: 1, transform: [{scale: 1}]};
    const focus = Math.max(0, 1 - Math.abs(position.get() - index));
    return {
      opacity: 0.74 + 0.26 * focus,
      transform: [{scale: reducedMotion ? 1 : 0.96 + 0.04 * focus}],
    };
  });

  const handleAccessibilityActivate = useCallback(() => {
    onSelect(index);
  }, [index, onSelect]);

  return (
    <View
      accessible
      accessibilityRole="tab"
      accessibilityState={isFocused ? {selected: true} : {}}
      accessibilityLabel={item.accessibilityLabel || item.label}
      accessibilityActions={[{name: 'activate'}]}
      onAccessibilityAction={handleAccessibilityActivate}
      style={[styles.tabItem, showLabels && styles.tabItemWithLabel]}>
      <Animated.View style={[styles.itemContent, contentOpacityStyle]}>
        <AnimatedTabIcon
          name={item.icon}
          active={isFocused}
          color={itemColor}
          size={24}
        />
        {showLabels ? (
          <AppText
            role={isFocused ? 'labelMediumEmphasized' : 'labelMedium'}
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={1.15}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
            style={{
              color: itemColor,
              fontSize: compactText ? 10.5 : 11.5,
              lineHeight: compactText ? 13 : 14,
              letterSpacing: compactText ? 0.1 : 0.15,
              fontWeight: isFocused ? '600' : '500',
              marginTop: 2,
              textAlign: 'center',
              alignSelf: 'stretch',
            }}>
            {item.label}
          </AppText>
        ) : null}
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  tabItem: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: GLASS_BAR_PADDING,
  },
  tabItemWithLabel: {
    paddingHorizontal: 6,
    paddingBottom: 6,
  },
  itemContent: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
