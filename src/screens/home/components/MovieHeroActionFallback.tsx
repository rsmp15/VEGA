import React from 'react';
import {Pressable, StyleSheet} from 'react-native';
import AppIcon from '../../../components/ui/AppIcon';
import AppText from '../../../components/ui/Text';
import CinemaGlassButton from '../../../components/ui/CinemaGlassButton';
import {MOVIE_MATTE, MOVIE_WHITE} from './MovieInfoSections';
import {MOVIE_ACTION_HEIGHT, MOVIE_PRIMARY_MIN_WIDTH} from './movieInfoGeometry';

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
      cornerRadius={MOVIE_ACTION_HEIGHT / 2}
      style={styles.libraryCircle}>
      <AppIcon
        name={saved ? 'check' : 'plus'}
        color={saved ? MOVIE_SAVED_GREEN : MOVIE_WHITE}
        size={22}
        strokeWidth={2.35}
      />
    </CinemaGlassButton>
  );
}

const styles = StyleSheet.create({
  primary: {
    minHeight: MOVIE_ACTION_HEIGHT, minWidth: MOVIE_PRIMARY_MIN_WIDTH, borderRadius: MOVIE_ACTION_HEIGHT / 2, backgroundColor: MOVIE_WHITE,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
    paddingHorizontal: 22, paddingVertical: 7, maxWidth: '80%',
  },
  primaryLabel: {color: MOVIE_MATTE, fontSize: 17, lineHeight: 22},
  libraryCircle: {
    width: MOVIE_ACTION_HEIGHT, height: MOVIE_ACTION_HEIGHT, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(246,249,255,0.16)',
  },
  pressed: {opacity: 0.8},
});
