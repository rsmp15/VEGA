import {SettingsSearchAnchor} from './SettingsSearchTarget';
import AppIcon from './AppIcon';
import React, {ReactNode} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {useM3Colors} from '../../theme/M3PaletteContext';
import AppText from './Text';
import {settingsType} from './settingsTypography';
import SettingsPressMotion from './SettingsPressMotion';

interface SettingsRowProps {
  title: string;
  description?: string;
  icon?: React.ComponentProps<typeof AppIcon>['name'];
  onPress?: () => void;
  onFocus?: () => void;
  trailing?: ReactNode;
  divider?: boolean;
  hasTVPreferredFocus?: boolean;
}

const SettingsRow = React.forwardRef<View, SettingsRowProps>(
  (
    {
      title,
      description,
      icon,
      onPress,
      trailing,
      divider = true,
    },
    ref,
  ) => {
    const colors = useM3Colors();

    const content = (
      <SettingsSearchAnchor label={title}>
        <View>
          <View
            style={{
              minHeight: 52,
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 16,
              paddingVertical: 12,
            }}>
            {icon ? (
              <View
                style={{
                  width: 24,
                  height: 24,
                  marginEnd: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <AppIcon
                  name={icon}
                  size={21}
                  color={colors.onSurfaceVariant}
                  pointerEvents="none"
                />
              </View>
            ) : null}
            <View style={{flex: 1, marginRight: 10}}>
              <AppText role="titleMedium" className="text-m3-on-surface" style={settingsType.rowTitle}>
                {title}
              </AppText>
              {description ? (
                <AppText
                  role="bodySmall"
                  className="mt-0.5 text-m3-on-surface-variant" style={settingsType.rowSubtitle}>
                  {description}
                </AppText>
              ) : null}
            </View>
            {trailing ? (
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                {trailing}
                {onPress ? (
                  <AppIcon
                    name="chevron-right"
                    size={20}
                    color={colors.onSurfaceVariant}
                    pointerEvents="none"
                  />
                ) : null}
              </View>
            ) : onPress ? (
              <AppIcon
                name="chevron-right"
                size={20}
                color={colors.onSurfaceVariant}
                pointerEvents="none"
              />
            ) : null}
          </View>
          {divider ? (
            <View
              style={{
                height: StyleSheet.hairlineWidth,
                marginStart: icon ? 54 : 16,
                backgroundColor: colors.outlineVariant,
              }}
            />
          ) : null}
        </View>
      </SettingsSearchAnchor>
    );

    if (!onPress) {
      return <View ref={ref}>{content}</View>;
    }

    return (
      <Pressable
        ref={ref as any}
        accessibilityRole="button"
        onPress={onPress}
        style={({pressed}) => ({
          backgroundColor: pressed
            ? colors.surfaceContainerHighest
            : 'transparent',
        })}>
        {({pressed}) => <SettingsPressMotion pressed={pressed}>{content}</SettingsPressMotion>}
      </Pressable>
    );
  },
);

export default React.memo(SettingsRow);
