import type {NetworkState} from 'expo-network';
import {settingsStorage} from './storage';

// Only VEGA-managed starts and resumes pass through this gate. Transfers
// already owned by a native backend or another app are not interrupted.
export const restrictDownloadStarts = () =>
  settingsStorage.isDownloadLanOnly?.() === true;

export const isLocalTransport = (state: NetworkState) =>
  state.isConnected === true &&
  (state.type === 'WIFI' || state.type === 'ETHERNET');

// Old native builds may not include ExpoNetwork yet. Never assume Wi-Fi
// when the active transport is missing, unknown or cannot be queried.
const network = () => require('expo-network') as typeof import('expo-network');

export async function downloadStartAllowed() {
  if (!restrictDownloadStarts()) return true;
  try {
    const state = await network().getNetworkStateAsync();
    return !restrictDownloadStarts() || isLocalTransport(state);
  } catch {
    return !restrictDownloadStarts();
  }
}

export function watchDownloadNetwork(wake: () => void) {
  try {
    const subscription = network().addNetworkStateListener(state => {
      if (restrictDownloadStarts() && isLocalTransport(state)) wake();
    });
    return () => subscription.remove();
  } catch {
    // A foreground transition or a manual retry can still recheck the queue.
    return () => {};
  }
}
