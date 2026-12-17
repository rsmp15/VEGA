import React, {useState} from 'react';
import {Image, Linking, Pressable, ScrollView, StyleSheet, View, useWindowDimensions} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import AppIcon from '../../../components/ui/AppIcon';
import AppText from '../../../components/ui/Text';
import SkeletonLoader from '../../../components/Skeleton';
import {Toast} from '../../../platform/feedback';
import {validateProviderUrl} from '../../../lib/sandbox/urlGuard';
import {useM3Colors} from '../../../theme/M3PaletteContext';
import {getMovieTrailerWidth, MOVIE_CONTENT_INSET, MOVIE_TRAILER_GAP} from './movieInfoGeometry';

export const MOVIE_MATTE = '#030E10';
export const MOVIE_WHITE = '#FAFAFA';
export const MOVIE_MUTED = '#BCC6CD';

type MovieTrailer = {url: string; label: string};

const metadataText = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
const publicHttpUrl = (value: unknown): string | undefined => {
  try {
    return validateProviderUrl(value).href;
  } catch {
    return undefined;
  }
};

export function getMovieTrailers(providerUrl: unknown, enhanced: unknown): MovieTrailer[] {
  const result: MovieTrailer[] = [];
  const add = (url: string, label: string) => {
    // Provider and enhanced metadata sometimes point at the same YouTube trailer.
    const identity = (uri: string) => {
      const parsed = new URL(uri);
      const host = parsed.hostname.replace(/^(www|m)\./, '');
      const [, section, video] = parsed.pathname.split('/');
      const id = host === 'youtu.be' ? section
        : host === 'youtube.com'
          ? (section === 'shorts' || section === 'embed' ? video : parsed.searchParams.get('v'))
          : null;
      return id && /^[\w-]{11}$/.test(id) ? `youtube:${id}` : parsed.href;
    };
    if (!result.some(item => identity(item.url) === identity(url))) result.push({url, label});
  };
  const first = publicHttpUrl(providerUrl);
  if (first) add(first, 'Trailer');
  if (Array.isArray(enhanced)) {
    for (const item of enhanced.slice(0, 24)) {
      if (result.length >= 4) break;
      const youtubeId = metadataText(item?.source);
      if (!/^[\w-]{11}$/.test(youtubeId)) continue;
      add(
        `https://www.youtube.com/watch?v=${youtubeId}`,
        metadataText(item?.name).slice(0, 92) || (result.length ? `Trailer ${result.length + 1}` : 'Trailer'),
      );
    }
  }
  return result;
}

export function getMovieCredits(...candidates: unknown[]): string[] {
  const names = new Map<string, string>();
  candidates.forEach(candidate => {
    if (!Array.isArray(candidate)) return;
    candidate.slice(0, 24).forEach(value => {
      if (names.size >= 12) return;
      const name = metadataText(value).replace(/\s+/g, ' ').slice(0, 96);
      if (name && !names.has(name.toLowerCase())) names.set(name.toLowerCase(), name);
    });
  });
  return [...names.values()];
}

export function getMovieYear(...candidates: unknown[]): string | undefined {
  for (const candidate of candidates) {
    const value = typeof candidate === 'number' && Number.isInteger(candidate) ? String(candidate) : metadataText(candidate);
    const match = value.match(/^((?:18|19|20|21)\d{2})(?:$|-\d{2}-\d{2}(?:T|$))/);
    if (match) return match[1];
  }
  return undefined;
}

export function getMovieRuntime(value: unknown): string | undefined {
  const runtime = metadataText(value);
  const match = runtime.match(/^(\d{1,4})\s*(?:min(?:ute)?s?|m)$/i);
  if (!match) return runtime || undefined;
  const totalMinutes = Number(match[1]);
  if (!totalMinutes) return undefined;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return [hours ? `${hours} hr` : '', minutes ? `${minutes} min` : ''].filter(Boolean).join(' ');
}

export function getMovieRating(value: unknown): string | undefined {
  const text = typeof value === 'number' && Number.isFinite(value) ? String(value) : metadataText(value);
  return text.match(/^(10(?:\.0+)?|[0-9](?:\.\d+)?)\s*(?:\/\s*10)?$/)?.[1];
}

const ReadMore = ({expanded, inLine, onToggle}: {expanded: boolean; inLine: boolean; onToggle: () => void}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={expanded ? 'Show less synopsis' : 'Read more synopsis'}
    accessibilityState={{expanded}}
    onPress={onToggle}
    style={({pressed}) => [styles.moreTouch, inLine && styles.moreInline, pressed && styles.pressed]}>
    {inLine ? <LinearGradient
      pointerEvents="none"
      start={{x: 0, y: 0.5}}
      end={{x: 1, y: 0.5}}
      colors={['rgba(3,14,16,0)', MOVIE_MATTE, MOVIE_MATTE]}
      locations={[0, 0.22, 1]}
      style={styles.moreFade}
    /> : null}
    <AppText role="labelLargeEmphasized" style={styles.moreLabel}>{expanded ? 'LESS' : 'MORE'}</AppText>
  </Pressable>
);

export function MovieHeroSummary({
  synopsis, loading, expanded, onToggle, year, runtime, rating,
}: {
  synopsis?: string; loading: boolean; expanded: boolean; onToggle: () => void;
  year?: string; runtime?: string; rating?: string;
}) {
  const {width, fontScale} = useWindowDimensions();
  const detail = synopsis?.trim();
  const glyphs = detail ? Array.from(detail) : [];
  const expandable = glyphs.length > 104;
  const collapsed = expandable && !expanded;
  const inLine = collapsed && width >= 330 && fontScale <= 1.25;
  const initial = collapsed ? glyphs.slice(0, 144).join('') : detail;
  const shortened = collapsed && initial && glyphs.length > 144
    ? `${initial.replace(/\s+\S*$/, '').trimEnd()}…`
    : initial;
  const facts = [year, runtime].filter(Boolean).join(' · ');
  if (!loading && !detail && !facts && !rating) return null;
  return (
    <View testID="movie-hero-summary" style={styles.heroSummary}>
      {loading ? (
        <View style={styles.synopsisSkeleton}>
          <SkeletonLoader show height={16} width="100%" />
          <SkeletonLoader show height={16} width="72%" />
        </View>
      ) : detail ? (
        <View style={styles.synopsisRow}>
          <AppText
            testID="movie-hero-synopsis"
            role="bodyLarge"
            numberOfLines={inLine ? 2 : undefined}
            style={[styles.synopsis, inLine && styles.synopsisInline]}>
            {shortened}
          </AppText>
          {expandable ? <ReadMore expanded={expanded} inLine={inLine} onToggle={onToggle} /> : null}
        </View>
      ) : null}
      {facts || rating ? (
        <View testID="movie-hero-facts" style={styles.facts}>
          {facts ? <AppText role="bodyLarge" style={styles.heroFact}>{facts}</AppText> : null}
          {rating ? (
            <View accessible accessibilityLabel={`Rating ${rating} out of 10`} style={styles.rating}>
              <AppIcon name="star" color={MOVIE_MUTED} size={13} />
              <AppText role="bodyLarge" style={styles.heroFact}>{rating}/10</AppText>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export function MovieSectionHeading({children}: {children: React.ReactNode}) {
  const colors = useM3Colors();
  return (
    <AppText accessibilityRole="header" role="titleLargeEmphasized" style={{color: colors.onSurface}}>
      {children}
    </AppText>
  );
}

function TrailerCard({item, artwork, width}: {item: MovieTrailer; artwork?: string; width: number}) {
  const colors = useM3Colors();
  const [failed, setFailed] = useState<string>();
  const preview = artwork;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.label}
      accessibilityHint="Opens in another app"
      onPress={() => void Linking.openURL(item.url).catch(() => Toast.show('Could not open trailer', Toast.SHORT))}
      style={({pressed}) => [{width}, pressed && styles.pressed]}>
      <View testID="movie-trailer-card-art" style={[styles.trailerArt, {backgroundColor: colors.surfaceContainerHighest, borderColor: colors.outlineVariant}]}>
        {preview && failed !== preview ? (
          <Image
            accessible={false}
            source={{uri: preview}}
            onError={() => setFailed(preview)}
            fadeDuration={0}
            resizeMode="cover"
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <LinearGradient colors={['rgba(13,15,19,0.05)', 'rgba(13,15,19,0.62)']} style={StyleSheet.absoluteFill} />
        <View pointerEvents="none" style={styles.trailerPlay}>
          <AppIcon name="play" color={MOVIE_WHITE} size={22} />
        </View>
      </View>
      <AppText role="labelLargeEmphasized" numberOfLines={2} style={{color: MOVIE_WHITE, marginTop: 8}}>
        {item.label}
      </AppText>
    </Pressable>
  );
}

export function MovieTrailerSection({
  trailers, artwork,
}: {
  trailers: MovieTrailer[]; artwork?: string;
}) {
  const {width} = useWindowDimensions();
  if (!trailers.length) return null;
  const cardWidth = getMovieTrailerWidth(width);
  return (
    <View testID="movie-trailer-section" style={styles.trailerSection}>
      <View style={styles.headingInset}>
        <AppText accessibilityRole="header" role="titleLargeEmphasized" style={styles.trailerHeading}>Trailers</AppText>
      </View>
      <ScrollView
        horizontal
        directionalLockEnabled
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.rail}>
        {trailers.map(item => <TrailerCard key={item.url} item={item} artwork={artwork} width={cardWidth} />)}
      </ScrollView>
    </View>
  );
}

export function MovieUtilityAction({
  icon, label, onPress, selected,
}: {
  icon: string; label: string; onPress: () => void; selected?: boolean;
}) {
  const colors = useM3Colors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : {selected}}
      onPress={onPress}
      style={({pressed}) => [styles.utility, {backgroundColor: colors.surfaceContainerHighest}, pressed && styles.pressed]}>
      <AppIcon name={icon} color={colors.onSurface} size={17} />
      <AppText role="labelLargeEmphasized" style={{color: colors.onSurface}}>{label}</AppText>
    </Pressable>
  );
}

export function MovieAboutSection({
  genres, cast, directors, year, runtime, providerName, onOpenStory, onOpenWeb, onSearchTitle,
}: {
  genres: string[]; cast: string[]; directors: string[];
  year?: string; runtime?: string; providerName?: string;
  onOpenStory?: () => void; onOpenWeb?: () => void; onSearchTitle?: () => void;
}) {
  const colors = useM3Colors();
  const facts = [
    {label: 'Released', value: year},
    {label: 'Runtime', value: runtime},
    {label: 'Genre', value: genres.join(', ')},
    {label: 'Director', value: directors.join(', ')},
    {label: 'Provider', value: providerName},
  ].filter(({value}) => value);
  const hasActions = Boolean(onOpenStory || onOpenWeb || onSearchTitle);
  return (
    <>
    {cast.length ? (
      <View testID="movie-cast-section" style={[styles.section, styles.sectionInset]}>
        <MovieSectionHeading>Cast</MovieSectionHeading>
        <AppText role="bodyMedium" style={{color: colors.onSurfaceVariant, lineHeight: 22}}>
          {cast.join(' · ')}
        </AppText>
      </View>
    ) : null}
    {facts.length || hasActions ? (
      <View testID="movie-about-section" style={[styles.section, styles.sectionInset]}>
        <MovieSectionHeading>About</MovieSectionHeading>
        {facts.length ? (
          <View style={[styles.infoCard, {backgroundColor: colors.surfaceContainerLow, borderColor: colors.outlineVariant}]}>
            {facts.map(({label, value}) => (
              <View key={label} style={styles.factRow}>
                <AppText role="labelLargeEmphasized" style={[styles.factLabel, {color: colors.onSurfaceVariant}]}>{label}</AppText>
                <AppText role="bodyMedium" style={[styles.factValue, {color: colors.onSurface}]}>{value}</AppText>
              </View>
            ))}
          </View>
        ) : null}
        {hasActions ? (
          <View style={styles.utilityRow}>
            {onOpenStory ? <MovieUtilityAction icon="book-open-page-variant-outline" label="Explore" onPress={onOpenStory} /> : null}
            {onSearchTitle ? <MovieUtilityAction icon="magnify" label="Search this title" onPress={onSearchTitle} /> : null}
            {onOpenWeb ? <MovieUtilityAction icon="web" label="Open provider site" onPress={onOpenWeb} /> : null}
          </View>
        ) : null}
      </View>
    ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  heroSummary: {width: '100%', maxWidth: 590, alignSelf: 'center', paddingHorizontal: MOVIE_CONTENT_INSET, paddingBottom: 14, gap: 6},
  synopsisRow: {position: 'relative'},
  synopsis: {color: MOVIE_MUTED, lineHeight: 21, includeFontPadding: false},
  synopsisInline: {minHeight: 42},
  synopsisSkeleton: {gap: 6, paddingVertical: 4},
  moreTouch: {alignSelf: 'flex-end', minHeight: 44, minWidth: 52, justifyContent: 'flex-end', alignItems: 'flex-end'},
  moreInline: {position: 'absolute', bottom: 0, end: 0, paddingStart: 12},
  moreFade: {position: 'absolute', bottom: 0, start: 0, end: 0, height: 21},
  moreLabel: {color: MOVIE_WHITE, backgroundColor: 'rgba(246,249,255,0.15)', fontSize: 14, lineHeight: 19, paddingHorizontal: 8, borderRadius: 10, overflow: 'hidden', includeFontPadding: false},
  facts: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 9, rowGap: 4, minHeight: 22},
  heroFact: {color: MOVIE_MUTED, lineHeight: 22, includeFontPadding: false},
  rating: {flexDirection: 'row', alignItems: 'center', gap: 4},
  section: {gap: 10, paddingTop: 15, paddingBottom: 6},
  sectionInset: {paddingHorizontal: 18},
  trailerSection: {backgroundColor: '#000000', gap: 12, paddingTop: 17, paddingBottom: 14},
  trailerHeading: {color: MOVIE_WHITE, fontSize: 23, lineHeight: 30, includeFontPadding: false},
  headingInset: {paddingHorizontal: MOVIE_CONTENT_INSET},
  rail: {paddingHorizontal: MOVIE_CONTENT_INSET, gap: MOVIE_TRAILER_GAP},
  trailerArt: {aspectRatio: 16 / 9, borderRadius: 14, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center'},
  trailerPlay: {backgroundColor: 'rgba(13,15,19,0.72)', width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center'},
  infoCard: {borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, paddingHorizontal: 13, paddingVertical: 5, gap: 1},
  factRow: {minHeight: 37, paddingVertical: 7, flexDirection: 'row', alignItems: 'baseline', gap: 10},
  factLabel: {flex: 1},
  factValue: {flex: 2.2},
  utilityRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  utility: {minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 22, paddingHorizontal: 12, paddingVertical: 8},
  pressed: {opacity: 0.68},
});
