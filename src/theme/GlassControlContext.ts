import {createContext, useContext} from 'react';
import type {GlassIntensity} from './glassMaterial';

export const GlassControlContext = createContext<GlassIntensity>(0);
export const useGlassControls = () => useContext(GlassControlContext);
