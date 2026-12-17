import React, {useState} from 'react';
import {Image, Pressable, StyleSheet, View} from 'react-native';
import AppIcon from './ui/AppIcon';
import AppText from './ui/Text';
import CinemaGlassButton from './ui/CinemaGlassButton';
import {normalizeContentTags} from '../lib/contentTags';
import {portraitHomeAnchors} from '../theme/cinema';

const WHITE = '#FFFFFF';
const META = '#E2E5EB';
const INK = '#11141A';

export function realHomeFeatureMetadata(type?: string, genres?: string[]): string {
  const typeKey = typeof type === 'string' ? type.trim().toLowerCase() : undefined;
  const mediaLabel = typeKey === 'movie' ? 'Movie'
    : typeKey === 'series' || typeKey === 'tv' || typeKey === 'tv show' ? 'TV Show'
    : typeKey === 'anime' ? 'Anime'
    : undefined;
  const labels = Array.isArray(genres) ? genres.filter(genre => typeof genre === 'string') : [];
  return normalizeContentTags([mediaLabel, ...labels]).slice(0, 3).join(' · ');
}

interface Props {
  title: string;
  logo?: string;
  mediaType?: string;
  genres: string[];
  width: number;
  heroHeight: number;
  saved: boolean;
  onOpen?: () => void;
  onSave?: () => void;
}

export default function PortraitHomeFeature({
  title, logo, mediaType, genres, width, heroHeight, saved, onOpen, onSave,
}: Props) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const anchors = portraitHomeAnchors(width, heroHeight);
  const metadata = realHomeFeatureMetadata(mediaType, genres);
  return (
    <View testID="portrait-home-feature" style={styles.content}>
      {title || logo ? (
        <View
          accessible
          accessibilityRole="header"
          accessibilityLabel={title || 'Featured title'}
          style={[styles.title, logo && status !== 'failed' && {minHeight: anchors.markHeight}]}>
          {logo && status !== 'failed' ? (
            <Image
              testID="portrait-home-title-artwork"
              accessible={false}
              source={{uri: logo}}
              resizeMode="contain"
              resizeMethod="resize"
              fadeDuration={0}
              onLoad={() => setStatus('ready')}
              onError={() => setStatus('failed')}
              style={{height: anchors.markHeight, width: '86%', position: 'absolute', opacity: status === 'ready' ? 1 : 0}}
            />
          ) : null}
          {!logo || status !== 'ready' ? (
            <AppText role="displaySmall" numberOfLines={2} style={styles.titleText}>{title}</AppText>
          ) : null}
        </View>
      ) : null}
      {metadata ? <AppText role="labelLarge" style={styles.metadata}>{metadata}</AppText> : null}
      {onOpen || onSave ? (
        <View style={styles.actions}>
          {onOpen ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Watch options"
              testID="portrait-home-watch-options"
              onPress={onOpen}
              android_ripple={{color: 'rgba(13,18,27,0.15)'}}
              style={({pressed}) => [
                styles.primary, {minWidth: anchors.primaryWidth}, pressed && styles.pressed,
              ]}>
              <AppIcon name="play" size={18} color={INK} />
              <AppText role="labelLargeEmphasized" style={styles.primaryLabel}>Watch options</AppText>
            </Pressable>
          ) : null}
          {onSave ? (
            <CinemaGlassButton
              testID="portrait-home-save"
              accessibilityLabel={saved ? 'Saved to Library' : 'Add to Library'}
              accessibilityState={{selected: saved}}
              onPress={onSave}
              cornerRadius={24}
              style={styles.save}>
              <AppIcon name={saved ? 'check' : 'plus'} size={21} color={saved ? '#79E7A4' : WHITE} />
            </CinemaGlassButton>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {width: '100%', alignItems: 'center'},
  title: {width: '100%', alignItems: 'center', justifyContent: 'center'},
  titleText: {color: WHITE, textAlign: 'center', fontWeight: '800', letterSpacing: -0.85},
  metadata: {marginTop: 6, color: META, textAlign: 'center'},
  actions: {flexDirection: 'row', flexWrap: 'wrap', gap: 11, justifyContent: 'center', alignItems: 'center', marginTop: 13, width: '100%'},
  primary: {minHeight: 48, maxWidth: '80%', flexShrink: 1, borderRadius: 24, flexDirection: 'row', gap: 7,
    backgroundColor: WHITE, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 5, overflow: 'hidden'},
  primaryLabel: {color: INK, flexShrink: 1, textAlign: 'center'},
  pressed: {opacity: 0.84},
  save: {height: 48, width: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(20,23,30,0.8)'},
});
