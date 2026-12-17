import {createContext, useContext, useEffect, useState} from 'react';
import {AccessibilityInfo} from 'react-native';
import {useReducedMotion} from 'react-native-reanimated';

export const AppMotionContext = createContext(false);
export const useAppReducedMotion = () => useContext(AppMotionContext);

// Reanimated snapshots the OS preference at startup. Keep it live as well.
export function useMotionPreference(preference: boolean) {
  const initial = useReducedMotion();
  const [system, setSystem] = useState(initial);
  useEffect(() => {
    let acceptInitial = true;
    const listener = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      enabled => {
        acceptInitial = false;
        setSystem(enabled);
      },
    );
    AccessibilityInfo.isReduceMotionEnabled()
      .then(enabled => {
        if (acceptInitial) setSystem(enabled);
      })
      .catch(() => undefined);
    return () => {
      acceptInitial = false;
      listener.remove();
    };
  }, []);
  return preference || system;
}
