import React from 'react';
import renderer, {act} from 'react-test-renderer';
import SettingsChoiceDialog from '../src/components/ui/SettingsChoiceDialog';
import SettingsChoiceDialogIOS from '../src/components/ui/SettingsChoiceDialog.ios';
import {GlassControlContext} from '../src/theme/GlassControlContext';

let mockTV = false;
jest.mock('../src/lib/tv/constants', () => ({get isTV() {return mockTV;}}));
jest.mock('../src/components/ui/MaterialDialogSurface', () => 'TestDialogSurface');
jest.mock('../src/components/ui/Text', () => require('react-native').Text);
jest.mock('../src/components/tv', () => ({TVFocusable: 'TestTVFocusable'}));
jest.mock('../src/theme/M3PaletteContext', () => ({useM3Colors: () => ({
  primary: '#A7CAFA', onSurface: '#E1E3EB', onSurfaceVariant: '#B3B5BF',
  surfaceContainer: '#252936', surfaceContainerHighest: '#323842',
  secondaryContainer: '#1F3C62', outlineVariant: '#434752',
})}));

const choices = [
  {value: 'automatic', label: 'Automatic', description: 'Match the device'},
  {value: 'dark', label: 'Dark', description: 'Always dark'},
] as const;

it.each([['Android', SettingsChoiceDialog], ['iOS', SettingsChoiceDialogIOS]] as const)(
  'keeps both %s appearance choices accessible and controlled',
  (_platform, Dialog) => {
    let tree!: renderer.ReactTestRenderer;
    const selected = jest.fn();
    const dismiss = jest.fn();
    const Screen = () => {
      const [value, setValue] = React.useState<(typeof choices)[number]['value']>('automatic');
      return (
        <GlassControlContext.Provider value={2}>
          <Dialog title="Theme" choices={choices} selected={value} onSelect={next => {
            setValue(next);
            selected(next);
          }} onDismiss={dismiss} />
        </GlassControlContext.Provider>
      );
    };
    const row = (label: string) => tree.root
      .findAllByProps({accessibilityRole: 'radio', accessibilityLabel: label})
      .find(node => typeof node.props.onPress === 'function')!.props;
    act(() => {tree = renderer.create(<Screen />);});
    expect(row('Automatic. Match the device').accessibilityState.checked).toBe(true);
    act(() => row('Dark. Always dark').onPress());
    expect(selected.mock.calls).toEqual([['dark']]);
    expect(row('Dark. Always dark').accessibilityState.checked).toBe(true);
    expect(row('Automatic. Match the device').accessibilityState.checked).toBe(false);
    act(() => tree.unmount());
  },
);

it('preserves the TV preferred focus of the current setting', () => {
  mockTV = true;
  let tree!: renderer.ReactTestRenderer;
  try {
    act(() => {
      tree = renderer.create(
        <SettingsChoiceDialog title="Theme" choices={choices}
          selected="dark" onSelect={jest.fn()} onDismiss={jest.fn()} />,
      );
    });
    const selected = tree.root.findByProps({accessibilityLabel: 'Dark. Always dark'});
    expect(selected.props.hasTVPreferredFocus).toBe(true);
    expect(selected.props.registerScreenFocus).toBe(false);
  } finally {
    act(() => tree?.unmount());
    mockTV = false;
  }
});
