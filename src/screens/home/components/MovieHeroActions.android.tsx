import React from 'react';
import {Platform, StyleSheet, View} from 'react-native';
import {requireOptionalNativeModule} from 'expo-modules-core';
import {Button, Host, RNHostView, Row, Text} from '@expo/ui/jetpack-compose';
import {defaultMinSize, testID} from '@expo/ui/jetpack-compose/modifiers';
import AppIcon from '../../../components/ui/AppIcon';
import {
  getMoviePrimaryGlyph,
  MOVIE_PRIMARY_ACTION_ID,
  MoviePrimaryActionFallback,
  type MoviePrimaryActionProps,
} from './MovieHeroActionFallback';
import {MOVIE_MATTE, MOVIE_WHITE} from './MovieInfoSections';
import {MOVIE_ACTION_HEIGHT, MOVIE_PRIMARY_MIN_WIDTH} from './movieInfoGeometry';

// Compose's exported Button merges the visible Text into its native accessible
// button node. Its semantics modifier in 57.0.9 only accepts contentType; it
// has no expanded state for the collection chooser. Keep that action in RN.
export {MovieLibraryActionFallback as MovieLibraryAction} from './MovieHeroActionFallback';

export function MoviePrimaryAction(props: MoviePrimaryActionProps) {
  if (Platform.OS !== 'android' || Platform.isTV || !requireOptionalNativeModule('ExpoUI')) {
    return <MoviePrimaryActionFallback {...props} />;
  }

  return (
    <Host colorScheme="dark" matchContents style={styles.host}>
      <Button
        onClick={props.onPress}
        colors={{containerColor: MOVIE_WHITE, contentColor: MOVIE_MATTE}}
        contentPadding={{start: 20, end: 20, top: 10, bottom: 10}}
        modifiers={[defaultMinSize({minWidth: MOVIE_PRIMARY_MIN_WIDTH, minHeight: MOVIE_ACTION_HEIGHT}), testID(MOVIE_PRIMARY_ACTION_ID)]}>
        <Row horizontalArrangement={{spacedBy: 7}} verticalAlignment="center">
          <RNHostView matchContents>
            <View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={styles.icon}>
              <AppIcon name={getMoviePrimaryGlyph(props.label)} color={MOVIE_MATTE} size={18} />
            </View>
          </RNHostView>
          <Text color={MOVIE_MATTE} style={{typography: 'labelLarge', fontSize: 17, fontWeight: '700'}}>
            {props.label}
          </Text>
        </Row>
      </Button>
    </Host>
  );
}

const styles = StyleSheet.create({
  host: {maxWidth: '80%'},
  icon: {height: 18, width: 18},
});
