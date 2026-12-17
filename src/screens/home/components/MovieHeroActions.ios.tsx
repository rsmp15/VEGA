import React from 'react';
import {Platform, StyleSheet} from 'react-native';
import {requireOptionalNativeModule} from 'expo-modules-core';
import {Button, Host, HStack, Image, Text} from '@expo/ui/swift-ui';
import {
  accessibilityHidden,
  accessibilityIdentifier,
  accessibilityLabel,
  accessibilityValue,
  buttonBorderShape,
  buttonStyle,
  contentShape,
  controlSize,
  font,
  foregroundStyle,
  frame,
  shapes,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import {useAppReducedMotion} from '../../../lib/hooks/AppMotionContext';
import {
  getMovieLibraryActionLabel,
  MOVIE_LIBRARY_ACTION_ID,
  MOVIE_PRIMARY_ACTION_ID,
  MOVIE_SAVED_GREEN,
  MovieLibraryActionFallback,
  MoviePrimaryActionFallback,
  type MovieLibraryActionProps,
  type MoviePrimaryActionProps,
} from './MovieHeroActionFallback';
import {MOVIE_MATTE, MOVIE_WHITE} from './MovieInfoSections';
import {MOVIE_PRIMARY_MIN_WIDTH} from './movieInfoGeometry';

function useNativeButtonAppearance() {
  const reducedMotion = useAppReducedMotion();
  return {
    available: Platform.OS === 'ios' && !Platform.isTV && Boolean(requireOptionalNativeModule('ExpoUI')),
    // ExpoUI's Swift implementation still guards the Xcode 26 compiler/API.
    glass: Number.parseInt(String(Platform.Version), 10) >= 26 && !reducedMotion,
  };
}

export function MoviePrimaryAction(props: MoviePrimaryActionProps) {
  const {available, glass} = useNativeButtonAppearance();
  if (!available) return <MoviePrimaryActionFallback {...props} />;

  return (
    <Host matchContents colorScheme="dark" style={styles.host}>
      <Button
        onPress={props.onPress}
        modifiers={[
          buttonStyle(glass ? 'glassProminent' : 'borderedProminent'),
          buttonBorderShape('capsule'),
          controlSize('regular'),
          tint(MOVIE_WHITE),
          accessibilityLabel(props.label),
          accessibilityIdentifier(MOVIE_PRIMARY_ACTION_ID),
        ]}>
        <HStack
          alignment="center"
          spacing={7}
          modifiers={[frame({minWidth: MOVIE_PRIMARY_MIN_WIDTH - 32, minHeight: 44}), contentShape(shapes.capsule())]}>
          <Image
            systemName={props.label === 'Play' ? 'play.fill' : 'chevron.down'}
            size={16}
            color={MOVIE_MATTE}
            modifiers={[accessibilityHidden()]}
          />
          <Text modifiers={[font({textStyle: 'headline', weight: 'semibold'}), foregroundStyle(MOVIE_MATTE)]}>
            {props.label}
          </Text>
        </HStack>
      </Button>
    </Host>
  );
}

export function MovieLibraryAction(props: MovieLibraryActionProps) {
  const {available, glass} = useNativeButtonAppearance();
  if (!available) return <MovieLibraryActionFallback {...props} />;

  return (
    <Host matchContents colorScheme="dark">
      <Button
        onPress={props.onPress}
        modifiers={[
          buttonStyle(glass ? 'glass' : 'bordered'),
          buttonBorderShape('circle'),
          controlSize('regular'),
          accessibilityLabel(getMovieLibraryActionLabel(props.saved)),
          accessibilityValue(props.expanded ? 'Expanded' : 'Collapsed'),
          accessibilityIdentifier(MOVIE_LIBRARY_ACTION_ID),
        ]}>
        <Image
          systemName={props.saved ? 'checkmark' : 'plus'}
          size={22}
          color={props.saved ? MOVIE_SAVED_GREEN : MOVIE_WHITE}
          modifiers={[
            frame({width: 44, height: 44}),
            contentShape(shapes.circle()),
            accessibilityHidden(),
          ]}
        />
      </Button>
    </Host>
  );
}

const styles = StyleSheet.create({host: {maxWidth: '80%'}});
