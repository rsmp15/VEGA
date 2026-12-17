import {createContext, useContext} from 'react';

export const AppMotionContext = createContext(false);
export const useAppReducedMotion = () => useContext(AppMotionContext);
