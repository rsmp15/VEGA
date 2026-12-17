import React from 'react';
import {Pressable, StyleSheet} from 'react-native';
import AppIcon from '../../../components/ui/AppIcon';
import AppText from '../../../components/ui/Text';
import CinemaGlassButton from '../../../components/ui/CinemaGlassButton';
import {MOVIE_MATTE, MOVIE_WHITE} from './MovieInfoSections';

export const MOVIE_SAVED_GREEN = '#50E787';
export const MOVIE_PRIMARY_ACTION_ID = 'movie-hero-primary';
export const MOVIE_LIBRARY_ACTION_ID = 'movie-hero-library';

export type MoviePrimaryActionProps = {
  label: string;
  onPress: () => void;
};

export type MovieLibraryActionProps = {
  saved: boolean;
  expanded: boolean;
  onPress: () => void;
};

export const getMovieLibraryActionLabel = (saved: boolean) =>
  saved ? 'Saved to library. Edit collections' : 'Save to library';

export const getMoviePrimaryGlyph = (label: string) =>
  label === 'Play' ? 'play' : 'menu-down';

export function MoviePrimaryActionFallback({label, onPress}: MoviePrimaryActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={MOVIE_PRIMARY_ACTION_ID}
      onPress={onPress}
      style={({pressed}) => [styles.primary, pressed && styles.pressed]}>
      <AppIcon name={getMoviePrimaryGlyph(label)} color={MOVIE_MATTE} size={18} />
      <AppText role="labelLargeEmphasized" style={styles.primaryLabel}>{label}</AppText>
    </Pressable>
  );
}

export function MovieLibraryActionFallback({saved, expanded, onPress}: MovieLibraryActionProps) {
  return (
    <CinemaGlassButton
      testID={MOVIE_LIBRARY_ACTION_ID}
      accessibilityLabel={getMovieLibraryActionLabel(saved)}
      accessibilityState={{expanded}}
      onPress={onPress}
      cornerRadius={25}
      style={styles.libraryCircle}>
      <AppIcon
        name={saved ? 'check' : 'plus'}
        color={saved ? MOVIE_SAVED_GREEN : MOVIE_WHITE}
        size={25}
        strokeWidth={2.35}
      />
    </CinemaGlassButton>
  );
}

const styles = StyleSheet.create({
  primary: {
    minHeight: 50, minWidth: 148, borderRadius: 25, backgroundColor: MOVIE_WHITE,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
    paddingHorizontal: 22, paddingVertical: 7, maxWidth: '80%',
  },
  primaryLabel: {color: MOVIE_MATTE},
  libraryCircle: {
    width: 50, height: 50, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(13,15,19,0.52)',
  },
  pressed: {opacity: 0.8},
});
