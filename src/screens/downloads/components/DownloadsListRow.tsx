import React, {useState} from 'react';
import {I18nManager, Image, StyleSheet, View} from 'react-native';
import type {LayoutChangeEvent} from 'react-native';
import AppIcon from '../../../components/ui/AppIcon';
import type {phoneDownloadsGeometry} from '../../../components/ui/phoneReferenceMetrics';
import AppText from '../../../components/ui/Text';
import {TVFocusable} from '../../../components/tv';
import {isTV} from '../../../lib/tv';
import {useM3Colors} from '../../../theme/M3PaletteContext';

type Props = {
  title: string;
  subtitle: string;
  poster?: string;
  selectionMode: boolean;
  selected: boolean;
  last: boolean;
  phoneGeometry?: ReturnType<typeof phoneDownloadsGeometry>;
  neutralDark?: boolean;
  hasTVPreferredFocus?: boolean;
  nextFocusUp?: number | null;
  nextFocusRight?: number | null;
  onFocus?: () => void;
  onLayout?: (event: LayoutChangeEvent) => void;
  onPress: () => void;
  onLongPress: () => void;
};

const DownloadsListRow = React.forwardRef<View, Props>(function DownloadsListRow(
  {title, subtitle, poster, selectionMode, selected, last, phoneGeometry, neutralDark, ...handlers},
  ref,
) {
  const colors = useM3Colors();
  const [failedPoster, setFailedPoster] = useState<string>();
  const showArt = Boolean(poster) && failedPoster !== poster;
  const isSelected = selectionMode && selected;

  return (
    <TVFocusable
      {...handlers}
      ref={ref}
      testID="download-list-row"
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle].filter(Boolean).join(', ')}
      accessibilityState={selectionMode ? {selected} : undefined}
      borderRadius={12}
      style={[
        styles.row,
        phoneGeometry && {
          gap: phoneGeometry.artworkGap, minHeight: phoneGeometry.rowMinHeight,
          paddingStart: 0, paddingEnd: 1, paddingVertical: 7,
        },
        isSelected && {backgroundColor: colors.surfaceContainerHigh},
      ]}>
      <View
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        testID="download-list-artwork"
        style={[styles.art, {backgroundColor: colors.surfaceContainer}, phoneGeometry && {
          width: phoneGeometry.posterWidth, height: phoneGeometry.posterHeight,
          aspectRatio: undefined, borderRadius: phoneGeometry.posterRadius,
        }]}>
        {showArt ? (
          <Image
            source={{uri: poster}}
            resizeMode="cover"
            fadeDuration={0}
            style={StyleSheet.absoluteFill}
            onError={() => setFailedPoster(poster)}
          />
        ) : (
          <AppIcon name="filmstrip" size={22} color={colors.onSurfaceVariant} />
        )}
      </View>
      <View style={[styles.copy, phoneGeometry && styles.phoneCopy]}>
        <AppText
          role="titleMediumEmphasized"
          style={[{color: colors.onBackground}, phoneGeometry && styles.phoneTitle]}
          numberOfLines={2}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText
            role="bodyMedium"
            style={[{color: colors.onSurfaceVariant}, phoneGeometry && styles.phoneCaption]}
            numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <AppIcon
        name={selectionMode
          ? isSelected ? 'check-circle' : 'checkbox-blank-circle-outline'
          : I18nManager.isRTL ? 'chevron-left' : 'chevron-right'}
        size={phoneGeometry ? 18 : 20}
        color={isSelected ? colors.primary : colors.onSurfaceVariant}
      />
      {!last ? (
        <View
          pointerEvents="none"
          style={[styles.divider, {backgroundColor: colors.outlineVariant}, phoneGeometry && {
            start: phoneGeometry.posterWidth + phoneGeometry.artworkGap, end: 1,
            ...(neutralDark ? {backgroundColor: '#151517', opacity: 0.68} : {opacity: 0.32}),
          }]}
        />
      ) : null}
    </TVFocusable>
  );
});

const POSTER_WIDTH = isTV ? 62 : 50;
const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: isTV ? 108 : 92,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  art: {
    width: POSTER_WIDTH,
    aspectRatio: 2 / 3,
    borderRadius: 8,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {flex: 1, justifyContent: 'center', gap: 3, minWidth: 0},
  phoneCopy: {gap: 1},
  phoneTitle: {fontSize: 16, lineHeight: 20, fontWeight: '500', letterSpacing: 0},
  phoneCaption: {fontSize: 12, lineHeight: 16, letterSpacing: 0},
  divider: {
    position: 'absolute',
    bottom: 0,
    start: 8 + POSTER_WIDTH + 14,
    end: 6,
    height: StyleSheet.hairlineWidth,
    opacity: 0.5,
  },
});

export default DownloadsListRow;
