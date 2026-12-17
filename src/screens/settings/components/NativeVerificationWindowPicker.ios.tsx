import React from 'react';
import {requireOptionalNativeModule} from 'expo-modules-core';
import {useM3HostTheme} from '../../../theme/M3PaletteContext';
import type {VerificationWindowPolicy} from '../../../lib/storage/SettingsStorage';
import type {NativeVerificationWindowPickerProps} from './VerificationWindowPreference';

export function getNativeVerificationWindowPicker() {
  return requireOptionalNativeModule('ExpoUI') ? NativeVerificationWindowPicker : undefined;
}

function NativeVerificationWindowPicker({
  title,
  choices,
  value,
  controlWidth,
  onSelect,
}: NativeVerificationWindowPickerProps) {
  const hostTheme = useM3HostTheme();
  // Load the bridge only after checking the installed native module. Older
  // builds missing ExpoUI keep rendering the preexisting settings dialog.
  const {Host, Picker, Text} = require('@expo/ui/swift-ui') as typeof import('@expo/ui/swift-ui');
  const {
    accessibilityHint, accessibilityLabel, accessibilityValue,
    frame, labelsHidden, pickerStyle, tag,
  } = require('@expo/ui/swift-ui/modifiers') as typeof import('@expo/ui/swift-ui/modifiers');
  return (
    <Host matchContents={{vertical: true}} colorScheme={hostTheme.colorScheme} style={{width: controlWidth}}>
      <Picker<VerificationWindowPolicy>
        label={title}
        selection={value}
        onSelectionChange={onSelect}
        modifiers={[
          pickerStyle('menu'),
          labelsHidden(),
          frame({minWidth: 44, minHeight: 44, maxWidth: controlWidth, alignment: 'trailing'}),
          accessibilityLabel(title),
          accessibilityValue(choices.find(choice => choice.value === value)?.label ?? value),
        ]}>
        {choices.map(choice => (
          <Text key={choice.value} modifiers={[tag(choice.value), accessibilityHint(choice.description)]}>
            {choice.label}
          </Text>
        ))}
      </Picker>
    </Host>
  );
}
