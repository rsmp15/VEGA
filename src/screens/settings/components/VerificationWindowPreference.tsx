import React, {useCallback, useEffect, useState} from 'react';
import {Platform, useWindowDimensions} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {settingsStorage, type VerificationWindowPolicy} from '../../../lib/storage/SettingsStorage';
import SettingsChoiceDialog from '../../../components/ui/SettingsChoiceDialog';
import SettingsRow from '../../../components/ui/SettingsRow';
import {getNativeVerificationWindowPicker} from './NativeVerificationWindowPicker';
import {useVerificationConsentStore} from '../../../lib/zustand/verificationConsentStore';

const title = 'Provider verification windows';

const choices: {value: VerificationWindowPolicy; label: string; description: string}[] = [
  {value: 'ask', label: 'Ask each time', description: 'Ask before a provider opens its website. Recommended.'},
  {value: 'allow', label: 'Always allow', description: 'Allow websites to open without asking.'},
  {value: 'block', label: 'Block', description: 'Prevent provider websites from opening. Some providers may not work.'},
];

export type NativeVerificationWindowPickerProps = {
  title: string;
  choices: Readonly<typeof choices>;
  value: VerificationWindowPolicy;
  controlWidth: number;
  onSelect: (value: VerificationWindowPolicy) => void;
};

export default function VerificationWindowPreference() {
  const {width, fontScale} = useWindowDimensions();
  const [policy, setPolicy] = useState(() => settingsStorage.getVerificationWindowPolicy());
  const [open, setOpen] = useState(false);
  const refreshPolicy = useCallback(() => {setPolicy(settingsStorage.getVerificationWindowPolicy());}, []);
  useFocusEffect(refreshPolicy);

  const selectPolicy = useCallback((value: VerificationWindowPolicy) => {
    if (!choices.some(choice => choice.value === value)) return;
    if (settingsStorage.getVerificationWindowPolicy() !== value) {
      settingsStorage.setVerificationWindowPolicy(value);
    }
    setPolicy(value);
    setOpen(false);
  }, []);

  // A constrained iPad window or large Dynamic Type gets the existing
  // stacked dialog rather than clipping the separate native menu label.
  const NativeVerificationWindowPicker =
    Platform.OS === 'ios' && !Platform.isTV && width >= 360 && fontScale <= 1.2
      ? getNativeVerificationWindowPicker()
      : undefined;
  const usesNativePicker = Boolean(NativeVerificationWindowPicker);
  useEffect(() => {
    if (!usesNativePicker) return;
    // A remembered choice in the consent overlay can change this policy
    // without leaving Settings. Refresh after the request settles.
    const unsubscribe = useVerificationConsentStore.subscribe(refreshPolicy);
    refreshPolicy();
    return unsubscribe;
  }, [refreshPolicy, usesNativePicker]);
  if (NativeVerificationWindowPicker) {
    // Use the existing row to retain its search anchor. The native menu is the
    // only interactive target; keep the consequence of Block visible on-screen.
    return (
      <SettingsRow title={title} icon="open-in-new" divider={false}
        description="Ask first or allow without asking. Blocking may stop some providers from working."
        trailing={<NativeVerificationWindowPicker
          title={title}
          choices={choices}
          value={policy}
          controlWidth={Math.round(130 * Math.max(1, fontScale))}
          onSelect={selectPolicy}
        />} />
    );
  }

  return <>
    <SettingsRow title={title} icon="open-in-new" divider={false}
      description={`${choices.find(choice => choice.value === policy)?.label}. Controls website windows for all providers.`}
      onPress={() => {setPolicy(settingsStorage.getVerificationWindowPolicy()); setOpen(true);}} />
    {open && (
      <SettingsChoiceDialog
        title={title}
        choices={choices}
        selected={policy}
        onDismiss={() => setOpen(false)}
        onSelect={selectPolicy}
      />
    )}
  </>;
}
