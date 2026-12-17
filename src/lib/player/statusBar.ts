import {Dimensions, Platform} from 'react-native';
import {settingsStorage} from '../storage';

// Use the physical screen rather than a split-screen window. Rotation should
// never change whether the phone-only preference applies.
export function isPlayerPhone() {
  const {width, height} = Dimensions.get('screen');
  return !Platform.isTV && Math.min(width, height) < 600;
}

export function hideLocalStatusBar() {
  return !isPlayerPhone() || (settingsStorage.hidePlayerStatusBar?.() ?? true);
}
