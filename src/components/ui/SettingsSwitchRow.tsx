import {SettingsSearchAnchor} from './SettingsSearchTarget';
import React, {useCallback, useRef, useState} from 'react';
import {findNodeHandle, I18nManager, Platform, Pressable, Switch, View} from 'react-native';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {isTV} from '../../lib/tv';
import {settingsStorage} from '../../lib/storage/SettingsStorage';
import {TVFocusable} from '../tv';
import AppText from './Text';
import {settingsType} from './settingsTypography';
import type {AppIconName} from './AppIcon';
import {SettingsRowGlyph, SettingsRowRule} from './SettingsRowChrome';
import {rippleColor} from './rippleColor';
import {getSwitchColors} from './switchColors';
import {useGlassControls} from '../../theme/GlassControlContext';
import {GlassToggleChrome} from './GlassFormChrome';

interface SettingsSwitchRowProps {
  title: string;
  icon?: AppIconName;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  divider?: boolean;
  nextFocusUp?: number | null;
}

const SettingsSwitchRow = React.forwardRef<View, SettingsSwitchRowProps>(({
  title,
  icon,
  description,
  value,
  onValueChange,
  divider = true,
  nextFocusUp,
}: SettingsSwitchRowProps, forwardedRef) => {
  const colors = useM3Colors();
  const glassIntensity = useGlassControls();
  const usesGlass = !isTV && glassIntensity !== 0;
  const touchStartX = useRef<number | null>(null);
  const rowRef = useRef<View>(null);
  const [rowHandle, setRowHandle] = useState<number | null>(null);
  const setRefs = useCallback((node: View | null) => {
    rowRef.current = node;
    if (typeof forwardedRef === 'function') forwardedRef(node);
    else if (forwardedRef) forwardedRef.current = node;
  }, [forwardedRef]);

  const onLayout = useCallback(() => {
    if (rowRef.current) {
      setRowHandle(findNodeHandle(rowRef.current));
    }
  }, []);

  const handleToggle = useCallback(
    (nextValue: boolean) => {
      onValueChange(nextValue);
      if (!isTV && settingsStorage.isHapticFeedbackEnabled()) {
        ReactNativeHapticFeedback.trigger('effectClick', {
          enableVibrateFallback: true,
          ignoreAndroidSystemSettings: false,
        });
      }
    },
    [onValueChange],
  );

  const toggle = (
    <Switch
      accessibilityLabel={title}
      value={value}
      disabled={isTV}
      accessible={Platform.OS !== 'ios'}
      focusable={false}
      pointerEvents={isTV ? 'none' : 'auto'}
      importantForAccessibility={isTV ? 'no' : 'auto'}
      onValueChange={isTV || Platform.OS === 'ios' ? undefined : handleToggle}
      {...getSwitchColors(colors, value)}
    />
  );

  const renderContent = (isFocused: boolean, pressed = false) => (
    <SettingsSearchAnchor label={title}>
      <View
        className="min-h-16 flex-row items-center px-4 py-3"
        style={{
          backgroundColor: isFocused
            ? colors.surfaceContainerHighest
            : 'transparent',
          borderRadius: isFocused ? 12 : 0,
          width: '100%',
        }}>
        {!isTV && icon ? <SettingsRowGlyph name={icon} /> : null}
        <View style={{flex: 1, marginEnd: 16}}>
          <AppText role="titleMedium" style={[!isTV && settingsType.rowTitle, {color: colors.onSurface}]}>
            {title}
          </AppText>
          {description ? (
            <AppText
              role="bodySmall"
              style={[!isTV && settingsType.rowSubtitle, {color: colors.onSurfaceVariant, marginTop: 3}]}>
              {description}
            </AppText>
          ) : null}
        </View>
        {usesGlass ? (
          <GlassToggleChrome value={value} intensity={glassIntensity} pressed={pressed} />
        ) : Platform.OS === 'ios' ? (
          // The row handles touch and VoiceOver. A directly touched UISwitch
          // can produce its own feedback outside Vega's haptics preference.
          <View pointerEvents="none" accessibilityElementsHidden>
            {toggle}
          </View>
        ) : toggle}
      </View>
      {divider ? <SettingsRowRule withGlyph={!isTV && !!icon} /> : null}
    </SettingsSearchAnchor>
  );

  if (isTV) {
    return (
      <TVFocusable
        ref={setRefs}
        onLayout={onLayout}
        onPress={() => handleToggle(!value)}
        nextFocusRight={rowHandle}
        nextFocusUp={nextFocusUp}
        focusScale={1.02}
        borderRadius={12}
        accessibilityRole="switch"
        accessibilityState={{checked: value}}
        accessibilityLabel={title}
        style={{width: '100%'}}>
        {({focused}) => renderContent(focused)}
      </TVFocusable>
    );
  }

  return (
    <Pressable
      testID={usesGlass ? 'glass-settings-switch' : undefined}
      accessibilityRole="switch"
      accessibilityState={{checked: value}}
      accessibilityLabel={title}
      onPressIn={Platform.OS === 'ios' || usesGlass ? event => {
        touchStartX.current = event.nativeEvent?.pageX ?? null;
      } : undefined}
      onPress={event => {
        const startX = touchStartX.current;
        touchStartX.current = null;
        const dx = startX == null ? 0 : (event.nativeEvent?.pageX ?? startX) - startX;
        const next = Math.abs(dx) > 12 ? (I18nManager.isRTL ? dx < 0 : dx > 0) : !value;
        if (next !== value) handleToggle(next);
      }}
      onAccessibilityTap={Platform.OS === 'ios' ? () => handleToggle(!value) : undefined}
      accessibilityActions={usesGlass && Platform.OS === 'android' ? [{name: 'activate'}] : undefined}
      onAccessibilityAction={usesGlass && Platform.OS === 'android' ? event => {
        if (event.nativeEvent.actionName === 'activate') handleToggle(!value);
      } : undefined}
      // Ripple keeps playing after a quick tap, unlike a pressed-state
      // opacity change that flips back before it can be seen.
      android_ripple={{color: rippleColor(colors.onSurface)}}>
      {({pressed}) => (
        <View
          style={{
            backgroundColor:
              pressed && Platform.OS !== 'android'
                ? colors.surfaceContainerHighest
                : 'transparent',
          }}>
          {renderContent(false, pressed)}
        </View>
      )}
    </Pressable>
  );
});

export default React.memo(SettingsSwitchRow);
