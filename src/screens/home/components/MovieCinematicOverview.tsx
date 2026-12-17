import React, {useState} from 'react';
import {Image, Linking, Pressable, StyleSheet, View, useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import AppIcon from '../../../components/ui/AppIcon';
import AppText from '../../../components/ui/Text';
import CinemaGlassButton from '../../../components/ui/CinemaGlassButton';
import SkeletonLoader from '../../../components/Skeleton';
import {normalizeContentTags} from '../../../lib/contentTags';
import {Toast} from '../../../platform/feedback';
import {isSafeExternalUrl} from '../../../lib/sandbox/urlGuard';
import {M3PaletteContext, useM3Colors} from '../../../theme/M3PaletteContext';
import SynopsisText from './SynopsisText';

const DARK = '#0D0F13';
const WHITE = '#FAFAFA';
const MUTED = '#CDD0D5';
const SAVED_GREEN = '#50E787';

type Props = {
  title?: string;
  logo?: string;
  artwork?: string;
  alternateArtwork?: string;
  providerName?: string;
  year?: string;
  runtime?: string;
  rating?: string;
  genres?: string[];
  tags?: string[];
  inLibrary: boolean;
  libraryPickerOpen: boolean;
  isFollowing: boolean;
  downloadOpen: boolean;
  synopsis: string;
  synopsisLoading: boolean;
  readMore: boolean;
  primaryLabel: string;
  trailerUrl?: string;
  onBack: () => void;
  onOpenMenu: () => void;
  onPrimary?: () => void;
  onOpenLibrary: () => void;
  onToggleSynopsis: () => void;
  onOpenStory?: () => void;
  onFollowShow?: () => void;
  onDownload?: () => void;
  onOpenWeb?: () => void;
  onSearchTitle?: () => void;
};

const HeaderButton = ({icon, label, onPress}: {
  icon: string; label: string; onPress: () => void;
}) => (
  <CinemaGlassButton
    onPress={onPress}
    accessibilityLabel={label}
    cornerRadius={23}
    style={styles.circle}>
    <AppIcon name={icon} color={WHITE} size={22} />
  </CinemaGlassButton>
);

const SmallAction = ({icon, label, onPress, selected}: {
  icon: string; label: string; onPress: () => void; selected?: boolean;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    accessibilityState={selected === undefined ? undefined : {selected}}
    onPress={onPress}
    style={({pressed}) => [styles.utility, pressed && {opacity: 0.68}]}>
    <AppIcon name={icon} color={selected ? WHITE : MUTED} size={18} />
    <AppText role="labelLargeEmphasized" style={{color: selected ? WHITE : MUTED}}>{label}</AppText>
  </Pressable>
);

function MovieTitle({title, logo}: {title: string; logo?: string}) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  return (
    <View style={[styles.titleBlock, logo && status !== 'failed' && styles.titleBlockWithArt]}
      accessible accessibilityRole="header" accessibilityLabel={title}>
      {logo && status !== 'failed' ? (
        <Image
          testID="movie-title-artwork"
          accessible={false}
          source={{uri: logo}}
          style={[styles.titleArt, {opacity: status === 'ready' ? 1 : 0}]}
          onLoad={() => setStatus('ready')}
          onError={() => setStatus('failed')}
          resizeMode="contain"
          resizeMethod="resize"
        />
      ) : null}
      {(!logo || status !== 'ready') ? (
        <AppText role="headlineLargeEmphasized" style={styles.titleText}>
          {title}
        </AppText>
      ) : null}
    </View>
  );
}

function HeroArtwork({artwork, fallback, height}: {
  artwork?: string; fallback?: string; height: number;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const uri = [artwork, fallback].find(value => value && !failed.includes(value));
  return (
    <View pointerEvents="none" style={[styles.backdrop, {height}]}>
      {uri ? (
        <Image
          testID="movie-hero-artwork"
          accessibilityIgnoresInvertColors
          source={{uri}}
          accessible={false}
          onError={() => setFailed(previous => previous.includes(uri) ? previous : [...previous, uri])}
          resizeMode="cover"
          resizeMethod="resize"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <LinearGradient
        colors={['rgba(13,15,19,0.62)', 'rgba(13,15,19,0.06)', 'rgba(13,15,19,0.14)', 'rgba(13,15,19,0.86)', DARK]}
        locations={[0, 0.24, 0.53, 0.86, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

export default function MovieCinematicOverview(props: Props) {
  const {width, height} = useWindowDimensions();
  const {top} = useSafeAreaInsets();
  const colors = useM3Colors();
  const title = props.title?.trim() || 'Unknown title';
  const hasArtwork = Boolean(props.artwork || props.alternateArtwork);
  const artworkHeight = Math.min(542, Math.max(300, Math.round(Math.min(height * 0.66, width * 1.37))));
  const categories = normalizeContentTags(props.genres?.length ? props.genres : props.tags ?? []).slice(0, 2);
  const rating = props.rating?.trim().match(/^(10(?:\.0+)?|[0-9](?:\.\d+)?)\s*(?:\/\s*10)?$/)?.[1];
  const facts = normalizeContentTags([props.year, props.runtime]);
  const trailer = props.trailerUrl && isSafeExternalUrl(props.trailerUrl) ? props.trailerUrl : undefined;
  const play = props.primaryLabel === 'Play';
  const bodyColors = {...colors, background: DARK, onBackground: WHITE, onSurfaceVariant: MUTED, primary: WHITE} as const;

  return (
    <M3PaletteContext.Provider value={bodyColors}>
      <View testID="movie-cinematic-overview" style={styles.root}>
        <HeroArtwork
          key={JSON.stringify([props.artwork, props.alternateArtwork])}
          artwork={props.artwork} fallback={props.alternateArtwork} height={artworkHeight}
        />
        <View style={[styles.navigation, {top: top + 7}]}>
          <HeaderButton icon="arrow-left" label="Go back" onPress={props.onBack} />
          <HeaderButton icon="dots-vertical" label="More options" onPress={props.onOpenMenu} />
        </View>

        <View style={[styles.center, {paddingTop: hasArtwork ? Math.max(top + 68, artworkHeight - 116) : top + 68}]}>
          <MovieTitle key={JSON.stringify([title, props.logo])} title={title} logo={props.logo} />
          <AppText role="labelLargeEmphasized" style={styles.centerMetadata}>
            {['Movie', ...categories].join(' · ')}
          </AppText>
          {facts.length || rating ? (
            <View style={styles.facts}>
              {facts.length ? <AppText role="bodyMedium" style={styles.centerMetadata}>{facts.join(' · ')}</AppText> : null}
              {rating ? (
                <View accessible accessibilityLabel={`Rating ${rating} out of 10`} style={styles.score}>
                  <AppIcon name="star" color={MUTED} size={13} />
                  <AppText role="bodyMedium" style={styles.centerMetadata}>{rating}/10</AppText>
                </View>
              ) : null}
            </View>
          ) : null}
          <View style={styles.primaryRow}>
            {props.onPrimary ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={props.primaryLabel}
                testID="movie-hero-primary"
                onPress={props.onPrimary}
                style={({pressed}) => [styles.primary, pressed && {opacity: 0.8}]}>
                <AppIcon name={play ? 'play' : 'menu-down'} color={DARK} size={18} />
                <AppText role="labelLargeEmphasized" style={{color: DARK}}>{props.primaryLabel}</AppText>
              </Pressable>
            ) : null}
            <CinemaGlassButton
              testID="movie-hero-library"
              accessibilityLabel={props.inLibrary ? 'Saved to library. Edit collections' : 'Save to library'}
              accessibilityState={{expanded: props.libraryPickerOpen}}
              onPress={props.onOpenLibrary}
              cornerRadius={23}
              style={styles.circle}>
              <AppIcon
                name={props.inLibrary ? 'check' : 'plus'}
                color={props.inLibrary ? SAVED_GREEN : WHITE}
                size={25}
                strokeWidth={2.35}
              />
            </CinemaGlassButton>
          </View>
        </View>

        <View style={styles.details}>
          <AppText accessibilityRole="header" role="titleMediumEmphasized" style={{color: WHITE}}>Synopsis</AppText>
          {props.synopsisLoading ? (
            <View style={styles.skeleton}><SkeletonLoader show height={18} width="100%" /><SkeletonLoader show height={18} width="72%" /></View>
          ) : <SynopsisText synopsis={props.synopsis} expanded={props.readMore} onToggle={props.onToggleSynopsis} />}
          {props.providerName ? (
            <AppText role="bodyMedium" style={styles.provider}>{props.providerName}</AppText>
          ) : null}
          <View style={styles.utilityRow}>
            {trailer ? <SmallAction icon="movie-play-outline" label="Trailer" onPress={() => void Linking.openURL(trailer).catch(() => Toast.show('Could not open trailer', Toast.SHORT))} /> : null}
            {props.onDownload ? <SmallAction icon="download-outline" label="Download" selected={props.downloadOpen} onPress={props.onDownload} /> : null}
            {props.onOpenStory ? <SmallAction icon="book-open-page-variant-outline" label="Explore" onPress={props.onOpenStory} /> : null}
            {props.onFollowShow ? <SmallAction icon={props.isFollowing ? 'bell-ring' : 'bell-plus-outline'} label={props.isFollowing ? 'Following' : 'Follow'} selected={props.isFollowing} onPress={props.onFollowShow} /> : null}
            {props.onSearchTitle ? <SmallAction icon="magnify" label="Search" onPress={props.onSearchTitle} /> : null}
            {props.onOpenWeb ? <SmallAction icon="web" label="Web" onPress={props.onOpenWeb} /> : null}
          </View>
        </View>
        {colors.background !== DARK ? (
          <LinearGradient colors={[DARK, colors.background]} style={{height: 24}} pointerEvents="none" />
        ) : null}
      </View>
    </M3PaletteContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: {backgroundColor: DARK},
  backdrop: {position: 'absolute', top: 0, start: 0, end: 0, overflow: 'hidden'},
  navigation: {position: 'absolute', start: 14, end: 14, flexDirection: 'row', justifyContent: 'space-between', zIndex: 2},
  circle: {width: 46, height: 46, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(13,15,19,0.52)'},
  center: {alignItems: 'center', paddingHorizontal: 20, paddingBottom: 16, gap: 7},
  titleBlock: {width: '100%', minHeight: 55, maxWidth: 360, alignItems: 'center', justifyContent: 'center'},
  titleBlockWithArt: {minHeight: 88},
  titleArt: {height: 88, width: '91%', position: 'absolute'},
  titleText: {color: WHITE, textAlign: 'center'},
  centerMetadata: {color: MUTED, textAlign: 'center'},
  facts: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 10},
  score: {flexDirection: 'row', alignItems: 'center', gap: 4},
  primaryRow: {justifyContent: 'center', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', width: '100%', gap: 10, marginTop: 10},
  primary: {minHeight: 46, minWidth: 120, borderRadius: 24, backgroundColor: WHITE, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 22, paddingVertical: 7, maxWidth: '80%'},
  details: {paddingHorizontal: 20, paddingTop: 5},
  skeleton: {gap: 6, marginTop: 10},
  provider: {color: MUTED, marginTop: 8},
  utilityRow: {flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, marginTop: 8},
  utility: {minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4},
});
