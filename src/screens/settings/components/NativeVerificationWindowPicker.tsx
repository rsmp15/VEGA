import type {ComponentType} from 'react';
import type {NativeVerificationWindowPickerProps} from './VerificationWindowPreference';

// Android and platforms without the SwiftUI adapter use the existing dialog.
export function getNativeVerificationWindowPicker(): ComponentType<NativeVerificationWindowPickerProps> | undefined {
  return undefined;
}
