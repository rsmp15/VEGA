import {normalizeContentTags} from '../../../lib/contentTags';
import {fitArtworkSize} from '../../../lib/artworkLayout';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import AppIcon from '../../../components/ui/AppIcon';
import React, {useEffect, useMemo, useState} from 'react';
import {
  Image,
  Linking,
  StyleSheet,
  View,
  findNodeHandle,
  useWindowDimensions,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {useM3Colors} from '../../../theme/M3PaletteContext';
import {CINEMA_GUTTER} from '../../../theme/cinema';
import {isLightHex} from '../../../theme/seeds';
import type {ResolvedAmbientBackdrop} from '../../../theme/ambientPalette';
import {AmbientHeroScrim} from '../../../theme/AmbientBackdrop';
import SkeletonLoader from '../../../components/Skeleton';
import AppText from '../../../components/ui/Text';
import CinemaGlass from '../../../components/ui/CinemaGlass';
import CinemaGlassButton from '../../../components/ui/CinemaGlassButton';
import SynopsisText from './SynopsisText';
import {isTV} from '../../../lib/tv';
import {TVFocusGuide, TVFocusable} from '../../../components/tv';
import useTVNavigationStore from '../../../lib/zustand/tvNavigationStore';

export const shouldShowSearchInOverview = ({
  hasFollow,
  hasWeb,
  hasExploreOrTrailer,
  hasDownload,
}: {
  hasFollow: boolean;
  hasWeb: boolean;
  hasExploreOrTrailer: boolean;
  hasDownload?: boolean;
}): boolean => {
  // Save is always shown; move Search to the menu only when 3+ other actions fit on the page.
  const nonSearchActionCount =
    1 + (hasFollow ? 1 : 0) + (hasWeb ? 1 : 0) + (hasExploreOrTrailer ? 1 : 0) + (hasDownload ? 1 : 0);
  return nonSearchActionCount < 3;
};

interface ContentOverviewProps {
  ambientBackdrop?: ResolvedAmbientBackdrop | null;
  /** Sharp artwork fitted at its original ratio over the blurred backdrop. */
  headerPoster?: string;
  headerPosterAspectRatio?: number;
  genres?: string[];
  inLibrary: boolean;
  isFollowing?: boolean;
  isLoading: boolean;
  logo?: string;
  onBack: () => void;
  onFollowShow?: () => void;
  onDownload?: () => void;
  downloadOpen?: boolean;
  onOpenMenu?: () => void;
  backButtonRef?: React.RefObject<View | null>;
  onBackButtonLayout?: () => void;
  onOpenStory?: () => void;
  exploreRef?: React.RefObject<View | null>;
  onOpenWeb?: () => void;
  onSearchTitle?: () => void;
  onToggleLibrary: () => void;
  onToggleSynopsis: () => void;
  providerName: string;
  rating?: string;
  readMore: boolean;
  runtime?: string;
  synopsis: string;
  synopsisLoading: boolean;
  tags?: string[];
  title?: string;
  trailerUrl?: string;
  year?: string;
}

const HeaderIconButton = ({
  icon,
  label,
  onPress,
  focusRef,
  onLayout,
  preferredFocus = true,
}: {
  icon: React.ComponentProps<typeof AppIcon>['name'];
  label: string;
  onPress: () => void;
  focusRef?: React.RefObject<View | null>;
  onLayout?: () => void;
  preferredFocus?: boolean;
}) => {
  if (!isTV) {
    return (
      <CinemaGlassButton
        ref={focusRef}
        onLayout={onLayout}
        accessibilityLabel={label}
        accessibilityRole="button"
        onPress={onPress}
        cornerRadius={22}
        android_ripple={{color: 'rgba(255,255,255,0.17)'}}
        style={styles.headerButton}>
        <AppIcon name={icon} size={23} color="#FFFFFF" />
      </CinemaGlassButton>
    );
  }
  return (
    <TVFocusable
      ref={focusRef}
      onLayout={onLayout}
      onFocus={() => {
        if (isTV && focusRef?.current) {
          const handle = findNodeHandle(focusRef.current);
          if (handle)
            useTVNavigationStore.getState().setActiveScreenFocusHandle(handle);
        }
      }}
      hasTVPreferredFocus={isTV && preferredFocus}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      borderRadius={22}
      style={styles.headerButton}>
      <View pointerEvents="none" style={styles.headerGlass}>
        <CinemaGlass dark />
      </View>
      <AppIcon name={icon} size={23} color="#FFFFFF" />
    </TVFocusable>
  );
};

const InfoAction = ({
  icon,
  label,
  onPress,
  focusRef,
  selected,
  compact,
}: {
  icon: React.ComponentProps<typeof AppIcon>['name'];
  label: string;
  onPress: () => void;
  focusRef?: React.RefObject<View | null>;
  selected?: boolean;
  compact: boolean;
}) => {
  const colors = useM3Colors();

  return (
    <TVFocusable
      ref={focusRef}
      onFocus={() => {
        if (isTV && focusRef?.current) {
          const handle = findNodeHandle(focusRef.current);
          if (handle) {
            useTVNavigationStore.getState().setActiveScreenFocusHandle(handle);
          }
        }
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : {selected}}
      onPress={onPress}
      borderRadius={14}
      style={[styles.infoAction, compact && styles.compactAction]}>
      <View
        pointerEvents="none"
        style={[
          styles.actionIcon,
          {
            backgroundColor: selected
              ? colors.primaryContainer
              : colors.surfaceContainerHighest,
          },
        ]}>
        <AppIcon
          name={icon}
          size={21}
          color={selected ? colors.onPrimaryContainer : colors.onSurface}
        />
      </View>
      <AppText
        role="labelMediumEmphasized"
        numberOfLines={2}
        style={[
          styles.actionLabel,
          {color: selected ? colors.onSurface : colors.onSurfaceVariant},
        ]}>
        {label}
      </AppText>
    </TVFocusable>
  );
};

const CompactChip = ({label}: {label: string}) => {
  const colors = useM3Colors();

  return (
    <View
      style={[
        styles.tag,
        {
          backgroundColor: colors.surfaceContainerHigh,
          borderColor: colors.outlineVariant,
        },
      ]}>
      <AppText role="labelMediumEmphasized" style={{color: colors.onSurface}}>
        {label}
      </AppText>
    </View>
  );
};

const ContentOverview = ({
  ambientBackdrop,
  headerPoster,
  headerPosterAspectRatio,
  genres,
  inLibrary,
  isFollowing = false,
  isLoading,
  logo,
  onBack,
  onFollowShow,
  onDownload,
  downloadOpen,
  onOpenMenu,
  backButtonRef,
  onBackButtonLayout,
  onOpenStory,
  exploreRef,
  onOpenWeb,
  onSearchTitle,
  onToggleLibrary,
  onToggleSynopsis,
  providerName,
  rating,
  readMore,
  runtime,
  synopsis,
  synopsisLoading,
  tags,
  title,
  trailerUrl,
  year,
}: ContentOverviewProps) => {
  const insets = useSafeAreaInsets();
  const {
    width: screenWidth,
    height: viewportHeight,
    fontScale,
  } = useWindowDimensions();
  const artworkTop = (isTV ? 42 : insets.top + 12) + 8;
  const artworkSize = fitArtworkSize(
    headerPosterAspectRatio ?? 2 / 3,
    screenWidth - 48,
    340 - artworkTop - 20,
  );
  const colors = useM3Colors();
  const [logoFailed, setLogoFailed] = useState(false);
  const metadata = useMemo(
    () =>
      normalizeContentTags([
        year,
        runtime,
        ...(genres ?? []),
        ...(tags ?? []),
      ]).slice(0, 6),
    [genres, runtime, tags, year],
  );
  const summaryMeta = normalizeContentTags([year, runtime]);
  const categoryMeta = metadata.filter(item => !summaryMeta.includes(item));
  const compactActions = !isTV && (screenWidth < 345 || fontScale > 1.3);
  const isDark = !isLightHex(colors.background);
  const normalizedRating = rating?.replace(/\s*\/\s*10$/i, '').trim();
  const trimmedTrailerUrl = trailerUrl?.trim();
  const showSearchInline =
    Boolean(onSearchTitle) &&
    shouldShowSearchInOverview({
      hasFollow: Boolean(onFollowShow),
      hasWeb: Boolean(onOpenWeb),
      hasExploreOrTrailer: Boolean(onOpenStory || trimmedTrailerUrl),
      hasDownload: Boolean(onDownload),
    });

  useEffect(() => {
    setLogoFailed(false);
  }, [logo]);

  const actionRail = (
    <View style={[styles.actionRail, {borderColor: colors.outlineVariant}]}>
      {!isTV ? (
        <View pointerEvents="none" style={styles.railGlass}>
          <CinemaGlass dark={isDark} />
        </View>
      ) : null}
      <TVFocusGuide
        trapFocusRight
        style={[styles.actionRow, compactActions && styles.actionRowCompact]}>
        {onFollowShow ? (
          <InfoAction
            icon={isFollowing ? 'bell-ring' : 'bell-plus-outline'}
            label={isFollowing ? 'Following' : 'Follow'}
            selected={isFollowing}
            compact={compactActions}
            onPress={onFollowShow}
          />
        ) : null}
        {showSearchInline && onSearchTitle ? (
          <InfoAction
            icon="magnify"
            label="Search"
            compact={compactActions}
            onPress={onSearchTitle}
          />
        ) : null}
        {onOpenWeb ? (
          <InfoAction
            icon="web"
            label="Web"
            compact={compactActions}
            onPress={onOpenWeb}
          />
        ) : null}
        {onOpenStory ? (
          <InfoAction
            icon="book-open-page-variant-outline"
            label="Explore"
            compact={compactActions}
            focusRef={exploreRef}
            onPress={onOpenStory}
          />
        ) : trimmedTrailerUrl ? (
          <InfoAction
            icon="movie-play-outline"
            label="Trailer"
            compact={compactActions}
            onPress={() => Linking.openURL(trimmedTrailerUrl)}
          />
        ) : null}
        <InfoAction
          icon={inLibrary ? 'bookmark-check' : 'bookmark-plus-outline'}
          label={inLibrary ? 'Saved' : 'Save'}
          selected={inLibrary}
          compact={compactActions}
          onPress={onToggleLibrary}
        />
        {onDownload ? (
          <InfoAction icon={downloadOpen ? 'download' : 'download-outline'}
            label="Download" compact={compactActions} onPress={onDownload} selected={downloadOpen} />
        ) : null}
      </TVFocusGuide>
    </View>
  );

  return (
    <View>
      <View
        style={{
          height: 340,
          overflow: 'hidden',
          width: '100%',
        }}>
        {ambientBackdrop ? (
          <AmbientHeroScrim
            backdrop={ambientBackdrop}
            heroHeight={340}
            viewportHeight={viewportHeight}
          />
        ) : (
          <LinearGradient
            colors={['rgba(0,0,0,0.12)', 'rgba(0,0,0,0.1)', colors.background]}
            locations={[0, 0.58, 1]}
            style={{
              height: 340,
              left: 0,
              position: 'absolute',
              right: 0,
              top: 0,
            }}
          />
        )}

        {headerPoster ? (
          <View
            pointerEvents="none"
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              bottom: 20,
              left: 0,
              position: 'absolute',
              right: 0,
              top: artworkTop,
            }}>
            <View
              style={{
                width: artworkSize.width,
                height: artworkSize.height,
                borderRadius: 12,
                borderColor: 'rgba(255,255,255,0.20)',
                borderWidth: StyleSheet.hairlineWidth,
                elevation: 10,
                overflow: 'hidden',
              }}>
              <Image
                source={{uri: headerPoster}}
                resizeMode="contain"
                resizeMethod="resize"
                style={{height: '100%', width: '100%'}}
              />
            </View>
          </View>
        ) : null}

        {onOpenMenu && (
          <View
            style={{
              position: 'absolute',
              right: CINEMA_GUTTER,
              top: isTV ? 42 : insets.top + 12,
              zIndex: 2,
            }}>
            <HeaderIconButton
              icon="dots-vertical"
              label="More options"
              onPress={onOpenMenu}
              preferredFocus={false}
            />
          </View>
        )}
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            left: CINEMA_GUTTER,
            position: 'absolute',
            top: isTV ? 42 : insets.top + 12,
          }}>
          <HeaderIconButton
            focusRef={backButtonRef}
            onLayout={onBackButtonLayout}
            icon="arrow-left"
            label="Go back"
            onPress={onBack}
          />
        </View>
      </View>

      <View
        style={[
          styles.body,
          {
            backgroundColor: ambientBackdrop
              ? 'transparent'
              : colors.background,
          },
        ]}>
        {isLoading ? (
          <SkeletonLoader show height={38} width={190} marginVertical={0} />
        ) : logo && !logoFailed ? (
          <Image
            source={{uri: logo}}
            accessibilityLabel={title || 'Title artwork'}
            accessible
            onError={() => setLogoFailed(true)}
            resizeMode="contain"
            resizeMethod="resize"
            style={styles.titleArtwork}
          />
        ) : (
          <AppText
            accessibilityRole="header"
            role="headlineLargeEmphasized"
            numberOfLines={2}
            style={{color: colors.onBackground}}>
            {title || 'Unknown title'}
          </AppText>
        )}

        {normalizedRating || summaryMeta.length > 0 ? (
          <View style={styles.summaryLine}>
            {normalizedRating ? (
              <View
                accessible
                accessibilityLabel={`Rating ${normalizedRating} out of 10`}
                style={[
                  styles.rating,
                  {
                    backgroundColor: colors.surfaceContainerHigh,
                    borderColor: colors.outlineVariant,
                  },
                ]}>
                <AppIcon
                  name="star"
                  size={14}
                  color={colors.primary}
                />
                <AppText
                  role="labelLargeEmphasized"
                  style={{color: colors.onSurface}}>
                  {normalizedRating}
                  <AppText
                    role="labelSmall"
                    style={{color: colors.onSurfaceVariant}}>
                    {' /10'}
                  </AppText>
                </AppText>
              </View>
            ) : null}
            {summaryMeta.map(item => (
              <AppText
                key={item}
                role="labelLarge"
                style={{color: colors.onSurfaceVariant}}>
                {item}
              </AppText>
            ))}
          </View>
        ) : null}

        {categoryMeta.length > 0 ? (
          <View style={styles.tagRow}>
            {categoryMeta.map(item => (
              <CompactChip key={item} label={item} />
            ))}
          </View>
        ) : null}

        {!isTV ? actionRail : null}

        <View
          style={[styles.synopsis, {borderTopColor: colors.outlineVariant}]}>
          <View style={styles.synopsisHeading}>
            <AppText
              accessibilityRole="header"
              role="titleLargeEmphasized"
              style={{color: colors.onBackground}}>
              Synopsis
            </AppText>
            {providerName ? (
              <View
                style={[
                  styles.provider,
                  {
                    backgroundColor: colors.surfaceContainerHigh,
                    borderColor: colors.outlineVariant,
                  },
                ]}>
                <AppIcon
                  name="layers-outline"
                  size={15}
                  color={colors.onSurfaceVariant}
                />
                <AppText
                  role="labelMediumEmphasized"
                  numberOfLines={2}
                  style={[styles.providerLabel, {color: colors.onSurface}]}>
                  {providerName}
                </AppText>
              </View>
            ) : null}
          </View>
          {synopsisLoading ? (
            <View style={styles.synopsisSkeleton}>
              <SkeletonLoader
                show
                height={18}
                width="100%"
                marginVertical={0}
              />
              <SkeletonLoader show height={18} width="94%" marginVertical={0} />
              <SkeletonLoader show height={18} width="72%" marginVertical={0} />
            </View>
          ) : (
            <SynopsisText
              synopsis={synopsis}
              expanded={readMore}
              onToggle={onToggleSynopsis}
            />
          )}
        </View>

        {isTV ? actionRail : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  headerButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 44,
  },
  headerGlass: {
    ...StyleSheet.absoluteFill,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  body: {paddingHorizontal: CINEMA_GUTTER},
  titleArtwork: {height: 70, width: 240, maxWidth: '100%'},
  summaryLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  tagRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10},
  tag: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    maxWidth: '100%',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  actionRail: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: 16,
  },
  railGlass: {...StyleSheet.absoluteFill, overflow: 'hidden', borderRadius: 20},
  actionRow: {flexDirection: 'row', paddingHorizontal: 4, paddingVertical: 3},
  actionRowCompact: {flexWrap: 'wrap', justifyContent: 'center'},
  infoAction: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'flex-start',
    minWidth: 0,
    minHeight: 72,
    paddingHorizontal: 3,
    paddingVertical: 7,
  },
  compactAction: {flexBasis: '45%'},
  actionIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionLabel: {marginTop: 5, textAlign: 'center'},
  synopsis: {
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 18,
    paddingTop: 14,
    paddingBottom: 2,
  },
  synopsisHeading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 12,
    rowGap: 7,
  },
  provider: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  providerLabel: {flexShrink: 1},
  synopsisSkeleton: {gap: 6, marginTop: 10},
});

export default ContentOverview;
