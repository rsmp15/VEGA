import React, {useState} from 'react';
import {Image, Pressable, StyleSheet, View, useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import AppIcon from '../../../components/ui/AppIcon';
import AppText from '../../../components/ui/Text';
import CinemaGlassButton from '../../../components/ui/CinemaGlassButton';
import {normalizeContentTags} from '../../../lib/contentTags';
import {M3PaletteContext, useM3Colors} from '../../../theme/M3PaletteContext';
import {
  getMovieRating, MovieHeroSummary, MOVIE_MATTE as DARK,
  MOVIE_WHITE as WHITE, MOVIE_MUTED as MUTED,
} from './MovieInfoSections';
const SAVED_GREEN = '#50E787';

type Props = {
  title?: string;
  logo?: string;
  artwork?: string;
  alternateArtwork?: string;
  year?: string;
  runtime?: string;
  rating?: string;
  genres?: string[];
  tags?: string[];
  inLibrary: boolean;
  libraryPickerOpen: boolean;
  synopsis?: string;
  synopsisLoading: boolean;
  readMore: boolean;
  primaryLabel: string;
  onBack: () => void;
  onOpenMenu: () => void;
  onShare?: () => void;
  onPrimary?: () => void;
  onOpenLibrary: () => void;
  onToggleSynopsis: () => void;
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
          fadeDuration={0}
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
          fadeDuration={0}
          onError={() => setFailed(previous => previous.includes(uri) ? previous : [...previous, uri])}
          resizeMode="cover"
          resizeMethod="resize"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <LinearGradient
        colors={['rgba(13,15,19,0.64)', 'rgba(13,15,19,0.05)', 'rgba(13,15,19,0.16)', 'rgba(13,15,19,0.88)', DARK]}
        locations={[0, 0.22, 0.51, 0.86, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

export default function MovieCinematicOverview(props: Props) {
  const {width, height} = useWindowDimensions();
  const {top, left = 0, right = 0} = useSafeAreaInsets();
  const colors = useM3Colors();
  const title = props.title?.trim() || 'Unknown title';
  const hasArtwork = Boolean(props.artwork || props.alternateArtwork);
  const artworkHeight = Math.min(542, Math.max(300, Math.round(Math.min(height * 0.65, width * 1.46))));
  const categories = normalizeContentTags(props.genres?.length ? props.genres : props.tags ?? []).slice(0, 2);
  const rating = getMovieRating(props.rating);
  const play = props.primaryLabel === 'Play';
  const bodyColors = {...colors, background: DARK, onBackground: WHITE, onSurfaceVariant: MUTED, primary: WHITE} as const;

  return (
    <M3PaletteContext.Provider value={bodyColors}>
      <View testID="movie-cinematic-overview" style={styles.root}>
        <HeroArtwork
          key={JSON.stringify([props.artwork, props.alternateArtwork])}
          artwork={props.artwork} fallback={props.alternateArtwork} height={artworkHeight}
        />
        <View style={[styles.navigation, {top: top + 7, left: left + 14, right: right + 14}]}>
          <HeaderButton icon="arrow-left" label="Go back" onPress={props.onBack} />
          <View style={styles.toolbarTrailing}>
            {props.onShare ? <HeaderButton icon="share" label="Share title" onPress={props.onShare} /> : null}
            <HeaderButton icon="dots-vertical" label="More options" onPress={props.onOpenMenu} />
          </View>
        </View>

        <View style={[styles.center, {paddingTop: hasArtwork ? Math.max(top + 68, artworkHeight - 111) : top + 68}]}>
          <MovieTitle key={JSON.stringify([title, props.logo])} title={title} logo={props.logo} />
          <AppText role="labelLargeEmphasized" style={styles.centerMetadata}>
            {['Movie', ...categories].join(' · ')}
          </AppText>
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
              cornerRadius={25}
              style={[styles.circle, styles.libraryCircle]}>
              <AppIcon
                name={props.inLibrary ? 'check' : 'plus'}
                color={props.inLibrary ? SAVED_GREEN : WHITE}
                size={25}
                strokeWidth={2.35}
              />
            </CinemaGlassButton>
          </View>
        </View>

        <MovieHeroSummary
          synopsis={props.synopsis}
          loading={props.synopsisLoading}
          expanded={props.readMore}
          onToggle={props.onToggleSynopsis}
          year={props.year}
          runtime={props.runtime}
          rating={rating}
        />
        {colors.background !== DARK ? (
          <LinearGradient colors={[DARK, colors.background]} style={{height: 13}} pointerEvents="none" />
        ) : null}
      </View>
    </M3PaletteContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: {backgroundColor: DARK},
  backdrop: {position: 'absolute', top: 0, start: 0, end: 0, overflow: 'hidden'},
  navigation: {position: 'absolute', flexDirection: 'row', justifyContent: 'space-between', zIndex: 2},
  toolbarTrailing: {flexDirection: 'row', alignItems: 'center', gap: 8},
  circle: {width: 46, height: 46, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(13,15,19,0.52)'},
  center: {alignItems: 'center', paddingHorizontal: 20, paddingBottom: 14, gap: 5},
  titleBlock: {width: '100%', minHeight: 55, maxWidth: 360, alignItems: 'center', justifyContent: 'center'},
  titleBlockWithArt: {minHeight: 76},
  titleArt: {height: 76, width: '92%', position: 'absolute'},
  titleText: {color: WHITE, textAlign: 'center'},
  centerMetadata: {color: MUTED, textAlign: 'center'},
  primaryRow: {justifyContent: 'center', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', width: '100%', gap: 10, marginTop: 10},
  libraryCircle: {width: 50, height: 50},
  primary: {minHeight: 50, minWidth: 148, borderRadius: 25, backgroundColor: WHITE, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 22, paddingVertical: 7, maxWidth: '80%'},
});
