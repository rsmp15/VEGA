import {SettingsSearchAnchor} from './SettingsSearchTarget';
import type {AppIconName} from './AppIcon';
import {SettingsRowChevron, SettingsRowGlyph, SettingsRowRule} from './SettingsRowChrome';
import React, {ReactNode} from 'react';
import {findNodeHandle, Platform, Pressable, View} from 'react-native';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {isTV} from '../../lib/tv';
import {TVFocusable} from '../tv';
import AppText from './Text';
import {settingsType} from './settingsTypography';
import SettingsPressMotion from './SettingsPressMotion';
import {rippleColor} from './rippleColor';

import useTVNavigationStore from '../../lib/zustand/tvNavigationStore';
import {useSafeIsNavFocused} from '../../lib/tv/useTVNavFocusMemory';

interface SettingsRowProps {
  title: string;
  description?: string;
  icon?: AppIconName;
  onPress?: () => void;
  onFocus?: () => void;
  trailing?: ReactNode;
  divider?: boolean;
  hasTVPreferredFocus?: boolean;
}

interface SettingsRowContentProps {
  title: string;
  description?: string;
  icon?: AppIconName;
  trailing?: ReactNode;
  divider: boolean;
  isFocused: boolean;
  showChevron: boolean;
  colors: ReturnType<typeof useM3Colors>;
}

const SettingsRowContent = ({
  title,
  description,
  icon,
  trailing,
  divider,
  isFocused,
  showChevron,
  colors,
}: SettingsRowContentProps) => {
  const leadingIcon = icon ?? (!isTV && showChevron ? 'tune-variant' : undefined);
  return (
    <SettingsSearchAnchor label={title}>
      <View>
        <View
          className="min-h-[52px] flex-row items-center px-4 py-3"
          style={{
            backgroundColor: isFocused ? colors.surfaceContainerHighest : 'transparent',
            borderRadius: isFocused ? 12 : 0,
          }}>
          {leadingIcon ? <SettingsRowGlyph name={leadingIcon} /> : null}
          <View style={{flex: 1, marginEnd: 12}}>
            <AppText role="titleMedium" className="text-m3-on-surface" style={!isTV ? settingsType.rowTitle : undefined}>
              {title}
            </AppText>
            {description ? (
              <AppText
                role="bodySmall"
                className="mt-1 text-m3-on-surface-variant" style={!isTV ? settingsType.rowSubtitle : undefined}>
                {description}
              </AppText>
            ) : null}
          </View>
          {trailing || showChevron ? (
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
              {trailing}
              {showChevron ? <SettingsRowChevron /> : null}
            </View>
          ) : null}
        </View>
        {divider ? <SettingsRowRule withGlyph={!!leadingIcon} /> : null}
      </View>
    </SettingsSearchAnchor>
  );
};

const TVSettingsRow = React.forwardRef<View, SettingsRowProps>(({
  title,
  description,
  icon,
  onPress,
  onFocus,
  trailing,
  divider = true,
  hasTVPreferredFocus,
}: SettingsRowProps, ref) => {
  const colors = useM3Colors();
  const internalRowRef = React.useRef<View>(null);
  const rowRef = (ref as React.RefObject<View>) || internalRowRef;
  const [rowHandle, setRowHandle] = React.useState<number | null>(null);
  const isNavFocused = useSafeIsNavFocused();

  const onLayout = React.useCallback(() => {
    if (rowRef.current) {
      const handle = findNodeHandle(rowRef.current);
      setRowHandle(handle);
      if (hasTVPreferredFocus && handle && isNavFocused) {
        useTVNavigationStore.getState().setActiveScreenFocusHandle(handle);
      }
    }
  }, [rowRef, hasTVPreferredFocus, isNavFocused]);

  const handleFocus = React.useCallback(() => {
    if (rowRef.current) {
      const handle = findNodeHandle(rowRef.current);
      if (handle) {
        useTVNavigationStore.getState().setActiveScreenFocusHandle(handle);
      }
    }
    onFocus?.();
  }, [onFocus, rowRef]);

  if (!onPress) {
    return (
      <SettingsRowContent
        title={title}
        description={description}
        icon={icon}
        trailing={trailing}
        divider={divider}
        isFocused={false}
        showChevron={false}
        colors={colors}
      />
    );
  }

  return (
    <TVFocusable
      ref={rowRef}
      onLayout={onLayout}
      onPress={onPress}
      onFocus={handleFocus}
      hasTVPreferredFocus={hasTVPreferredFocus}
      nextFocusRight={rowHandle}
      focusScale={1.02}
      borderRadius={12}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={{width: '100%'}}>
      {({focused}) => (
        <SettingsRowContent
          title={title}
          description={description}
          icon={icon}
          trailing={trailing}
          divider={divider}
          isFocused={focused}
          showChevron={true}
          colors={colors}
        />
      )}
    </TVFocusable>
  );
});

const MobileSettingsRow = React.forwardRef<View, SettingsRowProps>(({
  title,
  description,
  icon,
  onPress,
  trailing,
  divider = true,
}: SettingsRowProps, ref) => {
  const colors = useM3Colors();

  if (!onPress) {
    return (
      <SettingsRowContent
        title={title}
        description={description}
        icon={icon}
        trailing={trailing}
        divider={divider}
        isFocused={false}
        showChevron={false}
        colors={colors}
      />
    );
  }

  return (
    <Pressable
      ref={ref as any}
      accessibilityRole="button"
      onPress={onPress}
      // Ripple keeps playing after a quick tap, unlike a pressed-state
      // opacity change that flips back before it can be seen.
      android_ripple={{color: rippleColor(colors.onSurface)}}
      style={({pressed}) => ({
        backgroundColor:
          pressed && Platform.OS !== 'android'
            ? colors.surfaceContainerHighest
            : 'transparent',
      })}>
      {({pressed}) => (
        <SettingsPressMotion pressed={pressed}>
          <SettingsRowContent
            title={title}
            description={description}
            icon={icon}
            trailing={trailing}
            divider={divider}
            isFocused={false}
            showChevron={true}
            colors={colors}
          />
        </SettingsPressMotion>
      )}
    </Pressable>
  );
});

const SettingsRow = React.memo(isTV ? TVSettingsRow : MobileSettingsRow);

export default SettingsRow;
