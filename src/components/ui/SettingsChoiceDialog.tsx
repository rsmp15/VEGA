import React from 'react';
import {Pressable, ScrollView, useWindowDimensions, View} from 'react-native';
import AppIcon from './AppIcon';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {TVFocusable} from '../tv';
import MaterialDialogSurface from './MaterialDialogSurface';
import AppText from './Text';
import {settingsType} from './settingsTypography';
import SettingsPressMotion from './SettingsPressMotion';
import {isTV} from '../../lib/tv/constants';
import {rippleColor} from './rippleColor';

type Props<T extends string> = {
  title: string;
  choices: readonly {value: T; label: string; description: string}[];
  selected: T;
  onSelect: (value: T) => void;
  onDismiss: () => void;
  scrollable?: boolean;
};

export default function SettingsChoiceDialog<T extends string>({
  title,
  choices,
  selected,
  onSelect,
  onDismiss,
  scrollable = false,
}: Props<T>) {
  const colors = useM3Colors();
  const {height} = useWindowDimensions();

  const rows = choices.map(choice => {
    const checked = choice.value === selected;
    const rowStyle = {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: 12,
      padding: 12,
      borderRadius: 12,
    };
    const label = `${choice.label}. ${choice.description}`;
    const content = (
      <>
        <AppIcon
          name={checked ? 'radio-button-checked' : 'radio-button-unchecked'}
          size={24}
          color={checked ? colors.primary : colors.onSurfaceVariant}
          accessible={false}
        />
        <View style={{flex: 1}}>
          <AppText role="bodyLarge" style={[!isTV && settingsType.rowTitle, {color: colors.onSurface}]}>
            {choice.label}
          </AppText>
          {choice.description ? (
            <AppText role="bodySmall" style={[!isTV && settingsType.rowSubtitle, {color: colors.onSurfaceVariant, marginTop: 4}]}>
              {choice.description}
            </AppText>
          ) : null}
        </View>
      </>
    );

    if (isTV) {
      return (
        <TVFocusable
          key={choice.value}
          registerScreenFocus={false}
          hasTVPreferredFocus={checked}
          accessibilityRole="radio"
          accessibilityLabel={label}
          accessibilityState={{checked}}
          borderRadius={12}
          onPress={() => onSelect(choice.value)}
          style={[rowStyle, {backgroundColor: checked ? colors.secondaryContainer : colors.surfaceContainerHighest}]}>
          {content}
        </TVFocusable>
      );
    }
    return (
      <Pressable
        key={choice.value}
        accessibilityRole="radio"
        accessibilityLabel={label}
        accessibilityState={{checked}}
        android_ripple={{color: rippleColor(colors.onSurface)}}
        onPress={() => onSelect(choice.value)}
        style={{borderRadius: 12, overflow: 'hidden',
          backgroundColor: checked ? colors.secondaryContainer : colors.surfaceContainerHighest}}>
        {({pressed}) => (
          <SettingsPressMotion pressed={pressed} style={rowStyle}>{content}</SettingsPressMotion>
        )}
      </Pressable>
    );
  });

  return (
    <MaterialDialogSurface visible onDismiss={onDismiss}>
      <AppText role="titleLarge" style={[!isTV && settingsType.dialogTitle, {color: colors.onSurface, marginBottom: 16}]}>
        {title}
      </AppText>
      {scrollable ? (
        <ScrollView style={{maxHeight: height * 0.62}} contentContainerStyle={{gap: 8}} focusable={false}>
          {rows}
        </ScrollView>
      ) : (
        <View style={{gap: 8}}>{rows}</View>
      )}
    </MaterialDialogSurface>
  );
}
