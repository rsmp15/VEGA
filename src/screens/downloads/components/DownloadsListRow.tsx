import React, {useState} from 'react';
import {I18nManager, Image, StyleSheet, View} from 'react-native';
import type {LayoutChangeEvent} from 'react-native';
import AppIcon from '../../../components/ui/AppIcon';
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
  hasTVPreferredFocus?: boolean;
  nextFocusUp?: number | null;
  nextFocusRight?: number | null;
  onFocus?: () => void;
  onLayout?: (event: LayoutChangeEvent) => void;
  onPress: () => void;
  onLongPress: () => void;
};

const DownloadsListRow = React.forwardRef<View, Props>(function DownloadsListRow(
  {title, subtitle, poster, selectionMode, selected, last, ...handlers},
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
        isSelected && {backgroundColor: colors.surfaceContainerHigh},
      ]}>
      <View
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={[styles.art, {backgroundColor: colors.surfaceContainer}]}>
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
      <View style={styles.copy}>
        <AppText
          role="titleMediumEmphasized"
          style={{color: colors.onBackground}}
          numberOfLines={2}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText
            role="bodyMedium"
            style={{color: colors.onSurfaceVariant}}
            numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <AppIcon
        name={selectionMode
          ? isSelected ? 'check-circle' : 'checkbox-blank-circle-outline'
          : I18nManager.isRTL ? 'chevron-left' : 'chevron-right'}
        size={20}
        color={isSelected ? colors.primary : colors.onSurfaceVariant}
      />
      {!last ? (
        <View
          pointerEvents="none"
          style={[styles.divider, {backgroundColor: colors.outlineVariant}]}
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
