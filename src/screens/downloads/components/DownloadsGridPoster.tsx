import React, {useState} from 'react';
import {Image, StyleSheet, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import AppIcon from '../../../components/ui/AppIcon';
import {TVFocusable} from '../../../components/tv';
import {useM3Colors} from '../../../theme/M3PaletteContext';

type Props = {
  title: string;
  subtitle: string;
  poster?: string;
  width: number;
  selected: boolean;
  selectionMode: boolean;
  onPress: () => void;
  onLongPress: () => void;
};

const EDGE_COLORS = ['rgba(0,0,0,0.16)', 'transparent', 'transparent', 'rgba(0,0,0,0.16)'];
const SIDE_COLORS = ['rgba(0,0,0,0.10)', 'transparent', 'transparent', 'rgba(0,0,0,0.10)'];
const STOPS = [0, 0.18, 0.82, 1];
const RADIUS = 12;

export default function DownloadsGridPoster({
  title, subtitle, poster, width, selected, selectionMode, onPress, onLongPress,
}: Props) {
  const colors = useM3Colors();
  const [failedPoster, setFailedPoster] = useState<string>();
  const showArt = Boolean(poster) && failedPoster !== poster;
  const isSelected = selectionMode && selected;

  return (
    <TVFocusable
      testID="downloads-grid-poster"
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle].filter(Boolean).join(', ')}
      accessibilityState={selectionMode ? {selected} : undefined}
      borderRadius={RADIUS}
      style={[styles.frame, {width, backgroundColor: colors.surfaceContainer}]}
      onPress={onPress}
      onLongPress={onLongPress}>
      <View
        testID="downloads-grid-artwork"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={styles.clippedArtwork}>
        {showArt ? (
          <Image
            source={{uri: poster}}
            resizeMode="cover"
            resizeMethod="resize"
            style={StyleSheet.absoluteFill}
            fadeDuration={0}
            onError={() => setFailedPoster(poster)}
          />
        ) : (
          <AppIcon name="filmstrip" size={26} color={colors.onSurfaceVariant} />
        )}
        {showArt ? (
          <View
            testID="downloads-grid-inner-shadow"
            pointerEvents="none"
            style={StyleSheet.absoluteFill}>
            <LinearGradient colors={EDGE_COLORS} locations={STOPS} style={StyleSheet.absoluteFill} />
            <LinearGradient
              colors={SIDE_COLORS}
              locations={STOPS}
              start={{x: 0, y: 0.5}}
              end={{x: 1, y: 0.5}}
              style={StyleSheet.absoluteFill}
            />
          </View>
        ) : null}
        {selectionMode ? (
          <>
            {isSelected ? (
              <View
                pointerEvents="none"
                style={[StyleSheet.absoluteFill, styles.selectedBorder, {borderColor: colors.primary}]}
              />
            ) : null}
            <View
              pointerEvents="none"
              style={[styles.check, {backgroundColor: isSelected ? colors.primary : 'rgba(0,0,0,0.62)'}]}>
              <AppIcon
                name={isSelected ? 'check' : 'checkbox-blank-circle-outline'}
                size={15}
                color={isSelected ? colors.onPrimary : '#FFF'}
              />
            </View>
          </>
        ) : null}
      </View>
    </TVFocusable>
  );
}

const styles = StyleSheet.create({
  frame: {aspectRatio: 2 / 3, borderRadius: RADIUS, marginBottom: 10},
  clippedArtwork: {flex: 1, overflow: 'hidden', borderRadius: RADIUS, alignItems: 'center', justifyContent: 'center'},
  selectedBorder: {borderWidth: 2, borderRadius: RADIUS},
  check: {position: 'absolute', top: 6, end: 6, width: 23, height: 23, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center'},
});
