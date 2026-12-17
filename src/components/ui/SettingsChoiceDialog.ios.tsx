import React from 'react';
import {Pressable, ScrollView, StyleSheet, useWindowDimensions, View} from 'react-native';
import AppIcon from './AppIcon';
import {useM3Colors} from '../../theme/M3PaletteContext';
import MaterialDialogSurface from './MaterialDialogSurface';
import AppText from './Text';
import {settingsType} from './settingsTypography';
import SettingsPressMotion from './SettingsPressMotion';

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

  const rows = (
    <View
      style={{
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: colors.surfaceContainer,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.outlineVariant,
      }}>
      {choices.map((choice, index) => {
        const checked = choice.value === selected;
        return (
          <View key={choice.value}>
            <Pressable
              accessibilityRole="radio"
              accessibilityLabel={`${choice.label}. ${choice.description}`}
              accessibilityState={{checked}}
              onPress={() => onSelect(choice.value)}
              style={({pressed}) => ({
                backgroundColor: pressed
                  ? colors.surfaceContainerHighest
                  : checked ? colors.secondaryContainer : 'transparent',
              })}>
              {({pressed}) => (
                <SettingsPressMotion pressed={pressed} style={styles.option}>
                  <View style={{flex: 1}}>
                    <AppText
                      role="bodyLarge"
                      style={[settingsType.rowTitle, {color: checked ? colors.primary : colors.onSurface}]}>
                      {choice.label}
                    </AppText>
                    {choice.description ? (
                      <AppText
                        role="bodySmall"
                        style={[settingsType.rowSubtitle, {color: colors.onSurfaceVariant, marginTop: 2}]}>
                        {choice.description}
                      </AppText>
                    ) : null}
                  </View>
                  {checked ? (
                    <AppIcon name="check" size={20} color={colors.primary} accessible={false} />
                  ) : null}
                </SettingsPressMotion>
              )}
            </Pressable>
            {index < choices.length - 1 ? (
              <View
                style={{
                  height: StyleSheet.hairlineWidth,
                  marginLeft: 14,
                  backgroundColor: colors.outlineVariant,
                }}
              />
            ) : null}
          </View>
        );
      })}
    </View>
  );

  return (
    <MaterialDialogSurface visible onDismiss={onDismiss}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 14,
        }}>
        <AppText role="titleLarge" style={[settingsType.dialogTitle, {color: colors.onSurface}]}>
          {title}
        </AppText>
        <Pressable accessibilityRole="button" onPress={onDismiss} hitSlop={8}>
          <AppText
            role="labelLarge"
            style={{color: colors.primary, fontWeight: '600'}}>
            Done
          </AppText>
        </Pressable>
      </View>
      {scrollable ? (
        <ScrollView style={{maxHeight: height * 0.58}} showsVerticalScrollIndicator={false}>
          {rows}
        </ScrollView>
      ) : (
        rows
      )}
    </MaterialDialogSurface>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
});
