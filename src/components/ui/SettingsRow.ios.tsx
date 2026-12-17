import {SettingsSearchAnchor} from './SettingsSearchTarget';
import type {AppIconName} from './AppIcon';
import {SettingsRowChevron, SettingsRowGlyph, SettingsRowRule} from './SettingsRowChrome';
import React, {ReactNode} from 'react';
import {Pressable, View} from 'react-native';
import {useM3Colors} from '../../theme/M3PaletteContext';
import AppText from './Text';
import {settingsType} from './settingsTypography';
import SettingsPressMotion from './SettingsPressMotion';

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
    const leadingIcon = icon ?? (onPress ? 'tune-variant' : undefined);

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
            {leadingIcon ? <SettingsRowGlyph name={leadingIcon} /> : null}
            <View style={{flex: 1, marginEnd: 12}}>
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
            {trailing || onPress ? (
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
                {trailing}
                {onPress ? <SettingsRowChevron /> : null}
              </View>
            ) : null}
          </View>
          {divider ? <SettingsRowRule withGlyph={!!leadingIcon} /> : null}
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
