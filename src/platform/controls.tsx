import React from 'react';
import {
  Host as ComposeHost,
  type HostProps as ComposeHostProps,
  Slider as ComposeSlider,
  Switch,
  LoadingIndicator,
} from '@expo/ui/jetpack-compose';

type HostProps = ComposeHostProps & {accessibilityLabel?: string};

export function Host({
  accessibilityLabel: _accessibilityLabel,
  ...props
}: HostProps) {
  return <ComposeHost {...props} />;
}

type SliderProps = React.ComponentProps<typeof ComposeSlider> & {valueText?: string};
export function Slider({valueText: _valueText, ...props}: SliderProps) {
  return <ComposeSlider {...props} />;
}

export {Switch, LoadingIndicator};
