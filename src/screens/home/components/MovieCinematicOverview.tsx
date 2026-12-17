import React, {useState} from 'react';
import {Image, Pressable, StyleSheet, View, useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import AppIcon from '../../../components/ui/AppIcon';
import AppText from '../../../components/ui/Text';
import CinemaGlassButton from '../../../components/ui/CinemaGlassButton';
import {MovieLibraryAction, MoviePrimaryAction} from './MovieHeroActions';
import {getMovieHeroGeometry, MOVIE_ACTION_GAP} from './movieInfoGeometry';
import {normalizeContentTags} from '../../../lib/contentTags';
import {M3PaletteContext, useM3Colors} from '../../../theme/M3PaletteContext';
import {
  getMovieRating, MovieHeroSummary, MOVIE_MATTE as DARK,
  MOVIE_WHITE as WHITE, MOVIE_MUTED as MUTED,
} from './MovieInfoSections';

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
  hasTrailers: boolean;
  readMore: boolean;
  primaryLabel: string;
  onBack: () => void;
  onOpenMenu: () => void;
  onShare?: () => void;
  onPrimary?: () => void;
  onOpenLibrary: () => void;
  onToggleSynopsis: () => void;
};

const ARTWORK_EDGE = '#15262A';
const HeaderButton = ({icon, label, onPress, glass}: {
  icon: string; label: string; onPress: () => void; glass?: boolean;
}) => glass ? (
  <CinemaGlassButton
    onPress={onPress}
    accessibilityLabel={label}
    cornerRadius={18}
    hitSlop={4}
    style={styles.toolbarGlass}>
    <AppIcon name={icon} color={WHITE} size={22} />
  </CinemaGlassButton>
) : (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    style={({pressed}) => [styles.toolbarButton, pressed && styles.toolbarPressed]}>
    <AppIcon name={icon} color={WHITE} size={21} />
  </Pressable>
);

function MovieTitle({title, logo}: {title: string; logo?: string}) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  return (
    <View testID="movie-hero-title" style={styles.titleBlock}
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
    <View pointerEvents="none" testID="movie-hero-backdrop" style={[styles.backdrop, {height}]}>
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
        colors={['rgba(9,15,17,0.33)', 'rgba(9,15,17,0)', 'rgba(9,15,17,0.01)', 'rgba(21,38,42,0.78)', ARTWORK_EDGE]}
        locations={[0, 0.15, 0.65, 0.91, 1]}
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
  const geometry = getMovieHeroGeometry(width, height, top);
  const categories = normalizeContentTags(props.genres?.length ? props.genres : props.tags ?? []).slice(0, 2);
  const rating = getMovieRating(props.rating);
  const bodyColors = {...colors, background: DARK, onBackground: WHITE, onSurfaceVariant: MUTED, primary: WHITE} as const;

  return (
    <M3PaletteContext.Provider value={bodyColors}>
      <View testID="movie-cinematic-overview" style={styles.root}>
        {hasArtwork ? (
          <>
            <LinearGradient
              colors={[ARTWORK_EDGE, DARK]}
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, {top: geometry.artworkHeight}]}
            />
            <HeroArtwork
              key={JSON.stringify([props.artwork, props.alternateArtwork])}
              artwork={props.artwork} fallback={props.alternateArtwork} height={geometry.artworkHeight}
            />
          </>
        ) : null}
        <View testID="movie-hero-toolbar" style={[styles.navigation, {top: top + 3, left: left + 16, right: right + 16}]}>
          <HeaderButton glass icon="arrow-left" label="Go back" onPress={props.onBack} />
          <View style={styles.toolbarTrailing}>
            <HeaderButton icon="dots-vertical" label="More options" onPress={props.onOpenMenu} />
            {props.onShare ? <HeaderButton icon="share" label="Share title" onPress={props.onShare} /> : null}
          </View>
        </View>

        <View testID="movie-hero-center" style={[styles.center, hasArtwork
          ? {paddingTop: geometry.titleTop, paddingBottom: 42}
          : {paddingTop: geometry.artworkFreeTitleTop, paddingBottom: 18}]}>
          <MovieTitle key={JSON.stringify([title, props.logo])} title={title} logo={props.logo} />
          <AppText role="bodyLarge" style={styles.centerMetadata}>
            {['Movie', ...categories].join(' · ')}
          </AppText>
          <View testID="movie-hero-primary-row" style={styles.primaryRow}>
            {props.onPrimary ? (
              <MoviePrimaryAction label={props.primaryLabel} onPress={props.onPrimary} />
            ) : null}
            <MovieLibraryAction
              saved={props.inLibrary}
              expanded={props.libraryPickerOpen}
              onPress={props.onOpenLibrary}
            />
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
        {!props.hasTrailers && colors.background !== DARK ? (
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
  toolbarTrailing: {flexDirection: 'row', alignItems: 'center'},
  toolbarButton: {width: 44, height: 44, alignItems: 'center', justifyContent: 'center'},
  toolbarGlass: {width: 36, height: 36, margin: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(177,200,203,0.15)'},
  toolbarPressed: {opacity: 0.68},
  center: {alignItems: 'center', paddingHorizontal: 20},
  titleBlock: {width: '100%', minHeight: 73, maxWidth: 360, alignItems: 'center', justifyContent: 'center'},
  titleArt: {height: 68, width: '78%', maxWidth: 222, position: 'absolute'},
  titleText: {color: WHITE, textAlign: 'center'},
  centerMetadata: {color: MUTED, textAlign: 'center', lineHeight: 22, marginTop: 4, includeFontPadding: false},
  primaryRow: {justifyContent: 'center', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', width: '100%', gap: MOVIE_ACTION_GAP, marginTop: 19},
});
