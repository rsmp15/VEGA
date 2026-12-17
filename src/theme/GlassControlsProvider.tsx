import React from 'react';
import {GlassControlContext} from './GlassControlContext';
import {normalizeGlassIntensity} from './glassMaterial';
import useThemeStore from '../lib/zustand/themeStore';

export default function GlassControlsProvider({children}: {children: React.ReactNode}) {
  const intensity = useThemeStore(state => normalizeGlassIntensity(state.glassIntensity));
  return <GlassControlContext.Provider value={intensity}>{children}</GlassControlContext.Provider>;
}
