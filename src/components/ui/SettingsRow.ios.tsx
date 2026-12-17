import {SettingsSearchAnchor} from './SettingsSearchTarget';
import AppIcon from './AppIcon';
import React, {ReactNode} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {useM3Colors} from '../../theme/M3PaletteContext';
import AppText from './Text';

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
              minHeight: 50,
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 14,
              paddingVertical: 12,
            }}>
            {icon ? (
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 10,
                  marginRight: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: colors.secondaryContainer,
                }}>
                <AppIcon
                  name={icon}
                  size={18}
                  color={colors.onSecondaryContainer}
                  pointerEvents="none"
                />
              </View>
            ) : null}
            <View style={{flex: 1, marginRight: 10}}>
              <AppText role="titleMedium" className="text-m3-on-surface">
                {title}
              </AppText>
              {description ? (
                <AppText
                  role="bodySmall"
                  className="mt-0.5 text-m3-on-surface-variant">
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
                marginLeft: icon ? 56 : 14,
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
        {content}
      </Pressable>
    );
  },
);

export default React.memo(SettingsRow);
