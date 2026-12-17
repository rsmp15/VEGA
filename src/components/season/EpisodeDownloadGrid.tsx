import React, {useEffect, useRef, useState} from 'react';
import {
  Animated, Modal, Platform, Pressable, ScrollView, StyleSheet, View,
  useWindowDimensions, type PressableProps, type StyleProp, type ViewStyle,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  distinctDownloadLabels, episodeDownloadVariants, matchEpisodeDownloadVariant,
  type EpisodeDownloadChoice, type EpisodeDownloadVariant,
} from '../../lib/episodeDownloadGrid';
import type {EpisodeLinkTarget, FetchEpisodeStreams} from '../../lib/episodeLinks';
import {useAppReducedMotion} from '../../lib/hooks/useAppReducedMotion';
import type {Stream} from '../../lib/providers/types';
import type {DownloadStatus} from '../../lib/zustand/downloadsStore';
import {useM3Colors} from '../../theme/M3PaletteContext';
import AppIcon from '../ui/AppIcon';
import Text from '../ui/Text';

export type DownloadGridEpisode = EpisodeLinkTarget & {
  key: string;
  label: string;
  status?: DownloadStatus;
};

type Props = {
  title: string;
  episodes: DownloadGridEpisode[];
  loading?: boolean;
  movie?: boolean;
  onClose: () => void;
  onDownloads: () => void;
  fetchStreams: FetchEpisodeStreams;
  prepareDownloads: () => Promise<boolean>;
  queueEpisode: (episode: EpisodeLinkTarget, stream: Stream, signal: AbortSignal) => Promise<boolean>;
};

const AP = Animated.createAnimatedComponent(Pressable);
const PAGE_SIZE = 30;

const Tap = ({children, style, ...props}: Omit<PressableProps, 'style' | 'children'> & {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) => {
  const reduced = useAppReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduced || props.disabled) {
      scale.stopAnimation();
      scale.setValue(1);
    }
  }, [reduced, props.disabled, scale]);
  const animate = (toValue: number) => {
    if (!reduced && !props.disabled) {
      Animated.timing(scale, {toValue, duration: 110, useNativeDriver: true}).start();
    }
  };
  return <AP {...props} style={[style, !reduced && {transform: [{scale}]}]}
    onPressIn={() => animate(0.95)} onPressOut={() => animate(1)}>{children}</AP>;
};

const statusLabel = (status?: DownloadStatus) => {
  switch (status) {
    case 'completed': return 'Downloaded';
    case 'queued': return 'Queued';
    case 'starting':
    case 'downloading':
    case 'finalizing': return 'Downloading';
    case 'pausing':
    case 'paused': return 'Paused';
    case 'canceling': return 'Canceling';
    case 'interrupted':
    case 'error': return 'Needs attention';
    default: return undefined;
  }
};

export default function EpisodeDownloadGrid({
  title, episodes, loading, movie = false, onClose, onDownloads, fetchStreams, prepareDownloads, queueEpisode,
}: Props) {
  const colors = useM3Colors();
  const reduced = useAppReducedMotion();
  const insets = useSafeAreaInsets();
  const {width, height, fontScale} = useWindowDimensions();
  const columns = movie
    ? Math.min(3, Math.max(2, Math.floor((Math.min(width, 640) - 32) / 142)))
    : Math.min(6, Math.max(3, Math.floor((Math.min(width, 640) - 32) / (fontScale > 1.25 ? 64 : 54))));
  const [page, setPage] = useState(0);
  const [choice, setChoice] = useState<EpisodeDownloadChoice>({});
  const [openChoice, setOpenChoice] = useState<'language' | 'quality' | null>(null);
  const [options, setOptions] = useState<Pick<EpisodeDownloadVariant, 'quality' | 'languages'>[]>([]);
  const [probeLoading, setProbeLoading] = useState(false);
  const [busyKey, setBusyKey] = useState<string>();
  const [sentKeys, setSentKeys] = useState<string[]>([]);
  const [notice, setNotice] = useState('');
  const request = useRef<AbortController | null>(null);
  const previewRequest = useRef<AbortController | null>(null);
  const initialEpisode = episodes[0]?.link;
  const allowTorrent = Platform.OS === 'android';
  // Show format choices from one available episode, not an N-request crawl.
  // A tap below always resolves the exact target again before enqueueing.
  useEffect(() => {
    if (!initialEpisode) return;
    const probe = new AbortController();
    previewRequest.current = probe;
    setProbeLoading(true);
    void fetchStreams(initialEpisode, probe.signal).then(streams => {
      if (!probe.signal.aborted) {
        setOptions(episodeDownloadVariants(streams, allowTorrent).map(
          ({quality, languages}) => ({quality, languages}),
        ));
      }
    }).catch(() => {
      // A failed options preview does not disable the per-episode action.
    }).finally(() => {
      if (!probe.signal.aborted) setProbeLoading(false);
      if (previewRequest.current === probe) previewRequest.current = null;
    });
    return () => {
      probe.abort();
      if (previewRequest.current === probe) previewRequest.current = null;
    };
    // The open season is keyed by its caller. A new callback identity on a
    // store refresh must not refetch metadata.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialEpisode, allowTorrent]);
  useEffect(() => () => request.current?.abort(), []);

  const languages = distinctDownloadLabels(options.flatMap(option => option.languages));
  const qualities = distinctDownloadLabels(options
    .filter(option => !choice.language || option.languages.some(l => l.toLowerCase() === choice.language?.toLowerCase()))
    .map(option => option.quality));
  const pageIndex = Math.min(page, Math.max(0, Math.ceil(episodes.length / PAGE_SIZE) - 1));
  const shown = episodes.slice(pageIndex * PAGE_SIZE, (pageIndex + 1) * PAGE_SIZE);
  const tileSize = Math.floor((Math.min(width, 640) - 32 - (columns - 1) * 8) / columns);

  const onEpisode = async (episode: DownloadGridEpisode) => {
    if (request.current || statusLabel(episode.status) || sentKeys.includes(episode.key)) return;
    const controller = new AbortController();
    request.current = controller;
    previewRequest.current?.abort();
    setProbeLoading(false);
    setOpenChoice(null);
    setNotice('');
    setBusyKey(episode.key);
    try {
      const streams = await fetchStreams(episode.link, controller.signal);
      if (controller.signal.aborted) return;
      const variants = episodeDownloadVariants(streams, allowTorrent);
      if (!variants.length) {
        setNotice('No downloadable source is available for this episode.');
        return;
      }
      const picked = matchEpisodeDownloadVariant(variants, choice);
      if (!picked) {
        // Expose additional confirmed choices only when needed. Never change
        // the chosen language or quality silently to start a different file.
        setOptions(variants.map(({quality, languages}) => ({quality, languages})));
        setNotice('That combination is not available for this episode. Pick another option and tap it again.');
        return;
      }
      setOptions(current => current.length ? current : variants.map(({quality, languages}) => ({quality, languages})));
      const allowed = await prepareDownloads();
      if (controller.signal.aborted) return;
      if (!allowed) {
        setNotice('A download location is required.');
        return;
      }
      const queued = await queueEpisode(episode, picked.stream, controller.signal);
      if (controller.signal.aborted) return;
      if (queued) setSentKeys(current => [...current, episode.key]);
      setNotice(queued ? 'Added to Downloads.' : 'Already in Downloads.');
    } catch {
      if (!controller.signal.aborted) setNotice('Could not queue this episode. Try again or choose another source.');
    } finally {
      if (request.current === controller) {
        request.current = null;
        if (!controller.signal.aborted) setBusyKey(undefined);
      }
    }
  };

  const picker = (kind: 'quality' | 'language') => {
    const key = kind === 'quality' ? 'Quality' : 'Language';
    const value = choice[kind] || (kind === 'quality' ? 'Auto' : 'Any');
    return (
      <Tap
        accessibilityRole="button"
        accessibilityLabel={`${key}, ${value}`}
        accessibilityState={{expanded: openChoice === kind}}
        disabled={!!busyKey}
        onPress={() => setOpenChoice(prev => prev === kind ? null : kind)}
        style={[styles.filter, {backgroundColor: colors.surfaceContainerHighest, borderColor: colors.outlineVariant}]}>
        <Text numberOfLines={1} style={{color: colors.onSurfaceVariant}}>{key}</Text>
        <Text numberOfLines={1} style={{color: colors.primary, flexShrink: 1, fontWeight: '700'}}>{value}</Text>
        <AppIcon name={openChoice === kind ? 'chevron-up' : 'chevron-down'} size={14} color={colors.onSurfaceVariant} />
      </Tap>
    );
  };
  const dismiss = () => {
    request.current?.abort();
    previewRequest.current?.abort();
    onClose();
  };
  const openDownloads = () => {
    request.current?.abort();
    previewRequest.current?.abort();
    onDownloads();
  };

  return (
    <Modal transparent visible animationType={reduced ? 'none' : 'slide'} onRequestClose={dismiss}>
      <View style={styles.overlay}>
        <Pressable accessible={false} importantForAccessibility="no"
          style={StyleSheet.absoluteFill} onPress={dismiss} />
        <View accessibilityViewIsModal style={[styles.sheet, {
          backgroundColor: colors.surfaceContainerHigh,
          maxHeight: height * 0.83, paddingBottom: Math.max(14, insets.bottom),
        }]}>
          <View style={styles.header}>
            <View style={{flex: 1}}>
              <Text accessibilityRole="header" role="titleLargeEmphasized" style={{color: colors.onSurface}}>
                {movie ? 'Download' : 'Download episodes'}
              </Text>
              <Text style={{color: colors.onSurfaceVariant}} numberOfLines={2}>{title}</Text>
            </View>
            <Tap accessibilityRole="button" accessibilityLabel="Close download grid"
              style={[styles.iconButton, {backgroundColor: colors.surfaceContainerHighest}]} onPress={dismiss}>
              <AppIcon name="close" color={colors.onSurface} size={19} />
            </Tap>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={styles.scroll}
            contentContainerStyle={styles.content}>
            <View style={styles.filters}>
              {picker('quality')}
              {languages.length || choice.language ? picker('language') : null}
            </View>
            {openChoice ? (
              <View style={[styles.options, {borderColor: colors.outlineVariant}]}>
                {[undefined, ...(openChoice === 'quality' ? qualities : languages)].map(option => {
                  const kind = openChoice;
                  const active = choice[kind] === option;
                  const label = option || (kind === 'quality' ? 'Auto' : 'Any');
                  return <Tap key={label} accessibilityRole="button" accessibilityState={{selected: active}}
                    accessibilityLabel={`${kind === 'quality' ? 'Quality' : 'Language'} option ${label}`}
                    style={[styles.option, {backgroundColor: active ? colors.primaryContainer : colors.surfaceContainerHighest}]}
                    onPress={() => {
                      setChoice(prev => kind === 'language'
                        ? {language: option, quality: undefined}
                        : {...prev, quality: option});
                      setOpenChoice(null);
                    }}>
                    <Text numberOfLines={1} style={{color: active ? colors.onPrimaryContainer : colors.onSurface}}>{label}</Text>
                    {active && <AppIcon name="checkmark" strokeWidth={2.5} size={16} color={colors.onPrimaryContainer} />}
                  </Tap>;
                })}
                {openChoice === 'quality' && !qualities.length && (
                  <Text style={{color: colors.onSurfaceVariant, margin: 6}}>
                    The source does not list a quality. Auto uses the first downloadable source.
                  </Text>
                )}
              </View>
            ) : null}
            <Text style={{color: colors.onSurfaceVariant}}>
              {loading ? 'Loading episodes…' : probeLoading ? 'Checking source options…' :
                episodes.length ? (movie ? 'Tap a source to download.' : 'Tap an episode to download. Options vary by episode.') : 'No sources are ready to download.'}
            </Text>
            <View style={styles.grid} accessibilityLabel="Episode downloads">
              {shown.map(episode => {
                const status = statusLabel(episode.status) || (sentKeys.includes(episode.key) ? 'Queued' : undefined);
                const busy = busyKey === episode.key;
                const active = !!status || busy;
                const open = () => status ? openDownloads() : void onEpisode(episode);
                const colored = active ? colors.onPrimaryContainer : colors.onSurface;
                return <Tap key={episode.key} accessibilityRole="button"
                  accessibilityLabel={`${status ? `${status}, open Downloads for` : 'Download'} ${episode.title || `episode ${episode.label}`}`}
                  accessibilityState={{busy, disabled: !!busyKey, selected: active}}
                  disabled={!!busyKey} onPress={open}
                  style={[styles.tile, movie && styles.sourceTile, {width: tileSize, backgroundColor: active ? colors.primaryContainer : colors.surfaceContainerHighest,
                    borderColor: active ? colors.primary : colors.outlineVariant}]}>
                  <Text numberOfLines={movie ? 2 : 1} role={movie ? 'labelMediumEmphasized' : 'titleMediumEmphasized'}
                    style={{color: colored, textAlign: 'center'}}>{episode.label}</Text>
                  <View style={styles.tileIcon} importantForAccessibility="no-hide-descendants">
                    <AppIcon name={status === 'Downloaded' ? 'check-circle' : active ? 'clock-outline' : 'download-outline'}
                      size={15} color={colored} strokeWidth={active ? 2.5 : 1.65} />
                  </View>
                </Tap>;
              })}
            </View>
            {episodes.length > PAGE_SIZE && (
              <View style={styles.pagination}>
                <Tap accessibilityRole="button" accessibilityLabel="Previous episodes"
                  onPress={() => setPage(pageIndex - 1)} disabled={pageIndex === 0 || !!busyKey} style={styles.iconButton}>
                  <AppIcon name="chevron-left" color={colors.onSurface} size={20} />
                </Tap>
                <Text style={{color: colors.onSurfaceVariant}}>Page {pageIndex + 1} of {Math.ceil(episodes.length / PAGE_SIZE)}</Text>
                <Tap accessibilityRole="button" accessibilityLabel="Next episodes"
                  onPress={() => setPage(pageIndex + 1)} disabled={(pageIndex + 1) * PAGE_SIZE >= episodes.length || !!busyKey} style={styles.iconButton}>
                  <AppIcon name="chevron-right" color={colors.onSurface} size={20} />
                </Tap>
              </View>
            )}
            {notice ? <Text accessibilityLiveRegion="polite" style={{color: colors.onSurface}}>{notice}</Text> : null}
          </ScrollView>
          <Tap accessibilityRole="button" accessibilityLabel="Download list" onPress={openDownloads}
            style={[styles.footer, {borderTopColor: colors.outlineVariant}]}>
            <AppIcon name="download-outline" size={18} color={colors.primary} />
            <Text role="labelLargeEmphasized" style={{color: colors.onSurface}}>Download List</Text>
            <AppIcon name="chevron-right" size={17} color={colors.onSurfaceVariant} />
          </Tap>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {flex: 1, justifyContent: 'flex-end', backgroundColor: '#0009'},
  sheet: {maxWidth: 640, width: '100%', alignSelf: 'center', borderTopLeftRadius: 24, borderTopRightRadius: 24},
  header: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 13, paddingBottom: 9},
  iconButton: {minWidth: 44, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center'},
  scroll: {flexGrow: 0, flexShrink: 1},
  content: {paddingHorizontal: 16, paddingBottom: 12, gap: 12},
  filters: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  filter: {flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 6, borderWidth: 1, borderRadius: 20, paddingHorizontal: 11, maxWidth: '100%'},
  options: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, borderRadius: 14, borderWidth: 1, padding: 6},
  option: {minHeight: 44, borderRadius: 10, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 5},
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  tile: {aspectRatio: 1, minHeight: 44, borderWidth: 1, borderRadius: 8, alignItems: 'center', justifyContent: 'center'},
  sourceTile: {aspectRatio: 1.65, paddingHorizontal: 8, paddingBottom: 11},
  tileIcon: {position: 'absolute', end: 5, bottom: 4},
  pagination: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  footer: {borderTopWidth: StyleSheet.hairlineWidth, flexDirection: 'row', minHeight: 48, justifyContent: 'center', alignItems: 'center', gap: 9},
});
