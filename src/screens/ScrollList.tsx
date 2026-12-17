import ScreenSafeArea from '../components/ui/ScreenSafeArea';
import {
  Image,
  View,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import AppIcon from '../components/ui/AppIcon';
import React, {
  useEffect,
  useState,
  useRef,
  useMemo,
  useCallback,
  memo,
} from 'react';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {HomeStackParamList, SearchStackParamList} from '../App';
import {Post} from '../lib/providers/types';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useBrowsingProvider} from '../lib/hooks/useVisibleProviders';
import {settingsStorage} from '../lib/storage';
import {FlashList} from '@shopify/flash-list';
import SkeletonLoader from '../components/Skeleton';
import {providerManager} from '../lib/services/ProviderManager';
import IconButton from '../components/ui/IconButton';
import AppText from '../components/ui/Text';
import {useM3Colors} from '../theme/M3PaletteContext';
import {isLightHex} from '../theme/seeds';
import {CINEMA_POSTER_RADIUS} from '../theme/cinema';
import {getCinemaCatalogGrid} from '../lib/cinemaCatalogGrid';
import CinemaGlassButton from '../components/ui/CinemaGlassButton';
import {useAppReducedMotion} from '../lib/hooks/useAppReducedMotion';
import {hexToRgba} from '../theme/ambientPalette';
import {
  getCatalogBackdropImages,
  getCatalogLabels,
} from '../lib/catalogPresentation';
import {parseAspectRatio} from '../components/MediaPosterCard';
import {isTV, useTVRemote} from '../lib/tv';
import {useTVFocusBorderColor} from '../lib/tv/useTVFocusBorderColor';
import {
  useSafeIsNavFocused,
  useTVNavFocusMemory,
} from '../lib/tv/useTVNavFocusMemory';
import {useFloatingTabBarInset} from '../components/navigation/FloatingTabBarInsetContext';

type Props = NativeStackScreenProps<HomeStackParamList, 'ScrollList'>;

type ListItem = Post | {id: string; isSkeleton: true};

const LIST_POSTER_WIDTH = 70;
const GRID_SCREEN_PADDING = isTV ? 20 : 12;
const GRID_ITEM_MARGIN = isTV ? 12 : 4;

const ScrollListCard = memo(
  ({
    item,
    viewType,
    gridPosterWidth,
    dominantRatio,
    hasTVPreferredFocus,
    onPress,
    onTVFocus,
  }: {
    item: Post;
    viewType: number;
    gridPosterWidth: number;
    dominantRatio: number;
    hasTVPreferredFocus: boolean;
    onPress: () => void;
    onTVFocus?: () => void;
  }) => {
    const colors = useM3Colors();
    const focusBorderColor = useTVFocusBorderColor();
    const reduceMotion = useAppReducedMotion();
    const [isFocused, setIsFocused] = useState(false);
    const [failedArtwork, setFailedArtwork] = useState<string>();
    const pressableRef = useRef<View>(null);
    const isNavFocused = useSafeIsNavFocused();
    const {
      preferredFocus,
      onFocus: rememberFocus,
      onBlur: forgetFocus,
    } = useTVNavFocusMemory({
      ref: pressableRef,
      isNavFocused,
      hasTVPreferredFocus,
    });

    const lastPressTime = useRef<number>(0);
    const handlePress = useCallback(() => {
      const now = Date.now();
      if (now - lastPressTime.current < 300) return;
      lastPressTime.current = now;
      onPress();
    }, [onPress]);

    useTVRemote(evt => {
      if (
        isFocused &&
        (evt.eventType === 'select' || evt.eventType === 'playPause') &&
        (evt.eventKeyAction === undefined || evt.eventKeyAction === 1)
      ) {
        handlePress();
      }
    }, isTV && isFocused);

    const itemRatio = parseAspectRatio(item.aspectRatio, dominantRatio);
    const cardHeight = Math.round(gridPosterWidth / itemRatio);
    const activeBorderRadius =
      typeof item.borderRadius === 'number' && item.borderRadius >= 0
        ? item.borderRadius
        : CINEMA_POSTER_RADIUS;
    const {tag, rating} = getCatalogLabels(item);
    const accessibleLabel = [
      item.title,
      tag,
      rating ? `Rating ${rating} out of 10` : null,
    ]
      .filter(Boolean)
      .join(', ');

    const listWidth = itemRatio > 1.2 ? 110 : LIST_POSTER_WIDTH;
    const listHeight = Math.round(listWidth / itemRatio);
    const posterWidth = viewType === 1 ? gridPosterWidth : listWidth;

    return (
      <Pressable
        ref={pressableRef}
        accessibilityRole="button"
        accessibilityLabel={accessibleLabel}
        focusable={true}
        isTVSelectable={true}
        hasTVPreferredFocus={preferredFocus}
        onFocus={() => {
          setIsFocused(true);
          rememberFocus();
          onTVFocus?.();
        }}
        onBlur={() => {
          setIsFocused(false);
          forgetFocus();
        }}
        onPress={handlePress}
        android_ripple={
          !isTV && !reduceMotion
            ? {color: 'rgba(255,255,255,0.16)', foreground: true}
            : undefined
        }
        style={({pressed}) => ({
          zIndex: isFocused ? 999 : 1,
          opacity: !isTV && pressed ? 0.84 : 1,
          transform: [
            {
              scale: reduceMotion
                ? 1
                : isTV && isFocused
                  ? 1.05
                  : !isTV && pressed
                    ? 0.985
                    : 1,
            },
          ],
          marginHorizontal: GRID_ITEM_MARGIN,
          marginVertical: viewType === 1 ? 8 : 5,
          ...(viewType === 1
            ? {width: gridPosterWidth}
            : {
                borderRadius: 18,
                borderColor: isFocused
                  ? focusBorderColor
                  : colors.outlineVariant,
                borderWidth: isFocused && isTV ? 2 : StyleSheet.hairlineWidth,
                backgroundColor: colors.surfaceContainerLow,
                padding: 9,
              }),
        })}
        className={
          viewType === 1 ? 'flex flex-col items-start' : 'flex-row items-center'
        }>
        <View
          style={{
            position: 'relative',
            width: posterWidth,
            height: viewType === 1 ? cardHeight : listHeight,
            borderRadius: activeBorderRadius,
            overflow: 'hidden',
            backgroundColor: colors.surfaceContainerHigh,
            // Fixed width so focus does not shrink the poster.
            borderWidth: isTV ? 3 : 1,
            borderColor: isFocused ? focusBorderColor : colors.outlineVariant,
          }}>
          {item.image && failedArtwork !== item.image ? (
            <Image
              source={{uri: item.image}}
              onError={() => setFailedArtwork(item.image)}
              resizeMode="cover"
              resizeMethod="resize"
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <View style={styles.posterFallback}>
              <AppIcon
                name="movie-outline"
                size={25}
                color={colors.onSurfaceVariant}
              />
            </View>
          )}
          {tag ? (
            <View pointerEvents="none" style={styles.tag}>
              <AppText
                role="labelSmallEmphasized"
                numberOfLines={1}
                style={styles.tagText}>
                {tag}
              </AppText>
            </View>
          ) : null}
          {rating ? (
            <View pointerEvents="none" style={styles.rating}>
              <AppText role="labelSmallEmphasized" style={styles.ratingText}>
                {rating}
              </AppText>
            </View>
          ) : null}
        </View>
        <AppText
          role={viewType === 1 ? 'bodyMediumEmphasized' : 'bodyLargeEmphasized'}
          numberOfLines={2}
          style={
            viewType === 1 ? {width: gridPosterWidth, marginTop: 6} : undefined
          }
          className={
            viewType === 1
              ? `text-left text-m3-on-surface ${isFocused ? 'font-bold' : ''}`
              : `ml-3.5 flex-1 text-m3-on-surface ${isFocused ? 'font-bold' : ''}`
          }>
          {item.title}
        </AppText>
        {viewType !== 1 && (
          <AppIcon
            name="chevron-right"
            size={21}
            color={colors.onSurfaceVariant}
          />
        )}
      </Pressable>
    );
  },
);

const CatalogBackdrop = memo(function CatalogBackdrop({
  artwork,
  background,
  light,
}: {
  artwork: string[];
  background: string;
  light: boolean;
}) {
  if (artwork.length === 0) return null;
  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={styles.backdrop}>
      <View style={StyleSheet.absoluteFill}>
        <View style={styles.artworkRow}>
          {artwork.map(uri => (
            <Image
              key={uri}
              source={{uri}}
              resizeMode="cover"
              resizeMethod="resize"
              fadeDuration={0}
              style={styles.artworkImage}
            />
          ))}
        </View>
      </View>
      <LinearGradient
        colors={[
          hexToRgba(background, light ? 0.55 : 0.59),
          hexToRgba(background, light ? 0.85 : 0.82),
          background,
        ]}
        locations={[0, 0.54, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
});

const ScrollList = ({route}: Props): React.ReactElement => {
  const provider = useBrowsingProvider();
  const {filter, providerValue} = route.params;
  const isSearch = Boolean(route.params.isSearch);
  const activeProviderValue = providerValue || provider?.value || '';
  // The same screen can be reused for a different shelf/query/provider. Reset
  // paging, cached art and pending requests together rather than revealing the
  // previous collection while its replacement is loading.
  return (
    <CatalogCollection
      key={JSON.stringify([activeProviderValue, filter, isSearch])}
      route={route}
      activeProviderValue={activeProviderValue}
      providerLabel={
        provider?.value === activeProviderValue
          ? provider.display_name
          : undefined
      }
    />
  );
};

function CatalogCollection({
  route,
  activeProviderValue,
  providerLabel,
}: {
  route: Props['route'];
  activeProviderValue: string;
  providerLabel?: string;
}): React.ReactElement {
  const colors = useM3Colors();
  const floatingTabBarInset = useFloatingTabBarInset();
  const {width: windowWidth} = useWindowDimensions();
  const navigation =
    useNavigation<NativeStackNavigationProp<SearchStackParamList>>();
  const [posts, setPosts] = useState<Post[]>([]);
  const {filter, title} = route.params;
  const isSearch = Boolean(route.params.isSearch);
  const carouselArtwork = useMemo(
    () => getCatalogBackdropImages(posts),
    [posts],
  );
  const isLight = isLightHex(colors.background);
  const [page, setPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isEnd, setIsEnd] = useState<boolean>(false);
  const [loadError, setLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [catalogWidth, setCatalogWidth] = useState(0);
  const [viewType, setViewType] = useState<number>(
    settingsStorage.getListViewType(),
  );
  // FlashList recycles cells, so "index === 0" turns true again whenever a
  // cell is reused for the first item. Only claim focus until a card has it.
  const [initialCardFocused, setInitialCardFocused] = useState(false);
  const markInitialCardFocused = useCallback(
    () => setInitialCardFocused(true),
    [],
  );

  // Compute dominant aspect ratio from posts to size grid columns appropriately
  const dominantRatio = useMemo(() => {
    const postWithRatio = posts.find(p => p && p.aspectRatio != null);
    return postWithRatio
      ? parseAspectRatio(postWithRatio.aspectRatio, 2 / 3)
      : 2 / 3;
  }, [posts]);

  const {columns: gridColumns, posterWidth: gridPosterWidth} =
    getCinemaCatalogGrid(
      catalogWidth || windowWidth - GRID_SCREEN_PADDING * 2,
      dominantRatio,
      GRID_ITEM_MARGIN,
    );
  const numColumns = viewType === 1 ? gridColumns : 1;

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const signal = controller.signal;

    const fetchPosts = async () => {
      if (isEnd) return;

      if (!activeProviderValue) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setLoadError(false);

      // Promise chain instead of try/catch/finally: React Compiler skips any
      // component with a finally clause or conditionals inside a try block.
      const getNewPosts = isSearch
        ? providerManager.getSearchPosts({
            searchQuery: filter,
            page,
            providerValue: activeProviderValue,
            signal,
          })
        : providerManager.getPosts({
            filter,
            page,
            providerValue: activeProviderValue,
            signal,
          });

      await getNewPosts
        .then(newPosts => {
          if (cancelled || signal.aborted) return;

          if (!newPosts || newPosts.length === 0) {
            setIsEnd(true);
            return;
          }

          setPosts(prev => (page === 1 ? newPosts : [...prev, ...newPosts]));
        })
        .catch(error => {
          if (
            cancelled ||
            signal.aborted ||
            (error as any)?.name === 'AbortError'
          )
            return;
          console.error('Error fetching posts:', error);
          setLoadError(true);
          setIsEnd(true);
        });

      if (!cancelled) {
        setIsLoading(false);
      }
    };

    fetchPosts();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [page, filter, activeProviderValue, isSearch, retryCount]);

  const retry = () => {
    setIsEnd(false);
    setIsLoading(true);
    setLoadError(false);
    setRetryCount(count => count + 1);
  };

  const onEndReached = async () => {
    // Don't trigger more loading if we're already loading, at the end, or initial posts haven't arrived
    if (isLoading || isEnd || posts.length === 0) {
      return;
    }
    setPage(prevPage => prevPage + 1);
  };

  const skeletons: ListItem[] = Array.from({
    length: viewType === 1 ? gridColumns * 3 : 6,
  }).map((_, i) => ({id: `skeleton-${i}`, isSkeleton: true}));
  const listData: ListItem[] =
    posts.length === 0 && isLoading ? skeletons : posts;

  const renderSkeletonItem = () => {
    const defaultSkeletonHeight = Math.round(gridPosterWidth / dominantRatio);
    const listSkeletonWidth = dominantRatio > 1.2 ? 110 : LIST_POSTER_WIDTH;
    const listSkeletonHeight = Math.round(listSkeletonWidth / dominantRatio);

    return (
      <View
        style={{marginHorizontal: GRID_ITEM_MARGIN, marginVertical: 10}}
        className={
          viewType === 1 ? 'flex flex-col items-start' : 'flex-row items-center'
        }>
        <SkeletonLoader
          height={viewType === 1 ? defaultSkeletonHeight : listSkeletonHeight}
          width={viewType === 1 ? gridPosterWidth : listSkeletonWidth}
          marginVertical={0}
        />
        <SkeletonLoader
          height={viewType === 1 ? 12 : 18}
          width={viewType === 1 ? gridPosterWidth : '65%'}
          marginVertical={viewType === 1 ? 8 : 0}
          style={viewType === 1 ? undefined : {marginLeft: 12}}
        />
      </View>
    );
  };

  // The footer sits outside the grid, so it is not laid out into columns.
  // Render a full row of placeholders instead of a single stray one.
  const renderLoadingMoreSkeletons = () => (
    <View className={viewType === 1 ? 'flex-row flex-wrap' : ''}>
      {Array.from({length: viewType === 1 ? gridColumns : 2}).map((_, i) => (
        <View key={`footer-skeleton-${i}`}>{renderSkeletonItem()}</View>
      ))}
    </View>
  );

  const renderCatalogNotice = (failed: boolean) => (
    <View
      style={[
        styles.notice,
        {
          backgroundColor: colors.surfaceContainerLow,
          borderColor: colors.outlineVariant,
        },
      ]}>
      <AppIcon
        name={failed ? 'cloud-alert-outline' : 'movie-search-outline'}
        size={27}
        color={colors.primary}
      />
      <AppText role="titleMediumEmphasized" style={{color: colors.onSurface}}>
        {failed ? 'Could not load titles' : 'No titles found'}
      </AppText>
      {failed ? (
        <Pressable
          accessibilityRole="button"
          onPress={retry}
          style={({pressed}) => [
            styles.retry,
            {
              backgroundColor: colors.primaryContainer,
              opacity: pressed ? 0.75 : 1,
            },
          ]}>
          <AppText
            role="labelLargeEmphasized"
            style={{color: colors.onPrimaryContainer}}>
            Try again
          </AppText>
        </Pressable>
      ) : (
        <AppText
          role="bodyMedium"
          style={{color: colors.onSurfaceVariant, textAlign: 'center'}}>
          {isSearch
            ? 'Try a different search from the previous screen.'
            : 'There are no titles in this collection right now.'}
        </AppText>
      )}
    </View>
  );

  const toggleView = () => {
    const next = viewType === 1 ? 2 : 1;
    setViewType(next);
    settingsStorage.setListViewType(next);
  };
  const viewLabel =
    viewType === 1 ? 'Switch to list view' : 'Switch to grid view';
  const viewIcon = viewType === 1 ? 'view-grid-outline' : 'view-list-outline';
  const heading = title?.trim() || (isSearch ? filter : 'Collection');
  const catalogSummary =
    providerLabel && providerLabel !== heading ? providerLabel : undefined;

  const listHeading = (
    <>
      <View style={styles.headingRow}>
        <View style={styles.headingText}>
          <AppText
            role="labelSmallEmphasized"
            style={{color: colors.onSurfaceVariant, letterSpacing: 1.4}}>
            {isSearch ? 'SEARCH RESULTS' : 'COLLECTION'}
          </AppText>
          <AppText
            accessibilityRole="header"
            role="headlineLargeEmphasized"
            numberOfLines={2}
            style={{color: colors.onSurface}}>
            {heading}
          </AppText>
        </View>
        {isTV ? (
          <IconButton icon={viewIcon} label={viewLabel} onPress={toggleView} />
        ) : (
          <CinemaGlassButton
            accessibilityLabel={viewLabel}
            onPress={toggleView}
            dark={!isLight}
            cornerRadius={22}
            style={[styles.viewButton, {borderColor: colors.outlineVariant}]}>
            <AppIcon name={viewIcon} size={16} color={colors.onSurface} />
            <AppText
              role="labelMediumEmphasized"
              style={{color: colors.onSurface}}>
              {viewType === 1 ? 'Grid' : 'List'}
            </AppText>
          </CinemaGlassButton>
        )}
      </View>
      {catalogSummary ? (
        <AppText
          role="bodyMedium"
          numberOfLines={1}
          style={[styles.summary, {color: colors.onSurfaceVariant}]}>
          {catalogSummary}
        </AppText>
      ) : null}
      {posts.length > 0 && (
        <View style={styles.countRow}>
          <View
            style={[
              styles.countDivider,
              {backgroundColor: colors.outlineVariant},
            ]}
          />
          <AppText
            role="labelSmallEmphasized"
            style={{color: colors.onSurfaceVariant}}>
            {`${posts.length} ${posts.length === 1 ? 'title' : 'titles'} loaded`}
          </AppText>
          <View
            style={[
              styles.countDivider,
              {backgroundColor: colors.outlineVariant},
            ]}
          />
        </View>
      )}
    </>
  );

  return (
    <ScreenSafeArea style={{backgroundColor: colors.background}}>
      <CatalogBackdrop
        artwork={carouselArtwork}
        background={colors.background}
        light={isLight}
      />
      <View style={styles.topBar}>
        <IconButton
          glass
          icon="arrow-left"
          label="Back"
          onPress={() => navigation.goBack()}
        />
      </View>
      <View style={styles.body}>
        <View
          style={styles.listArea}
          onLayout={event =>
            setCatalogWidth(Math.floor(event.nativeEvent.layout.width))
          }>
          <FlashList
            ListHeaderComponent={listHeading}
            ListEmptyComponent={
              !isLoading ? renderCatalogNotice(loadError) : null
            }
            ListFooterComponent={
              <View className={posts.length > 0 && isLoading ? 'mb-16' : ''}>
                {posts.length > 0 && isLoading
                  ? renderLoadingMoreSkeletons()
                  : posts.length > 0 && loadError
                    ? renderCatalogNotice(true)
                    : null}
                <View className="h-32" />
              </View>
            }
            data={listData}
            numColumns={numColumns}
            key={`view-type-${viewType}-${numColumns}-${Math.round(dominantRatio * 100)}`}
            contentContainerStyle={{paddingBottom: 80 + floatingTabBarInset}}
            keyExtractor={(item, i) =>
              'isSkeleton' in item ? item.id : `${item.title}-${i}`
            }
            renderItem={({item, index}) => {
              if ('isSkeleton' in item) {
                return renderSkeletonItem();
              }

              return (
                <ScrollListCard
                  item={item}
                  viewType={viewType}
                  gridPosterWidth={gridPosterWidth}
                  dominantRatio={dominantRatio}
                  hasTVPreferredFocus={
                    isTV && index === 0 && !initialCardFocused
                  }
                  onTVFocus={
                    initialCardFocused ? undefined : markInitialCardFocused
                  }
                  onPress={() =>
                    navigation.navigate('Info', {
                      link: item.link,
                      provider: activeProviderValue || undefined,
                      poster: item?.image,
                    })
                  }
                />
              );
            }}
            onEndReached={onEndReached}
            onEndReachedThreshold={0.5}
          />
        </View>
      </View>
    </ScreenSafeArea>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: isTV ? 224 : 272,
    overflow: 'hidden',
  },
  artworkRow: {flex: 1, flexDirection: 'row'},
  artworkImage: {flex: 1, height: '100%'},
  topBar: {paddingHorizontal: GRID_SCREEN_PADDING, paddingTop: isTV ? 6 : 2},
  body: {flex: 1, paddingHorizontal: GRID_SCREEN_PADDING},
  listArea: {flex: 1},
  headingRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-end',
    marginHorizontal: GRID_ITEM_MARGIN,
    paddingTop: 12,
    paddingBottom: 6,
  },
  headingText: {flex: 1, minWidth: 0, gap: 4},
  viewButton: {
    minHeight: 48,
    minWidth: 72,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  summary: {marginHorizontal: GRID_ITEM_MARGIN, marginBottom: 2},
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: GRID_ITEM_MARGIN,
    marginVertical: 9,
  },
  countDivider: {flex: 1, height: StyleSheet.hairlineWidth},
  tag: {
    position: 'absolute',
    top: 4,
    right: 4,
    maxWidth: '93%',
    borderRadius: 5,
    paddingHorizontal: 5,
    paddingVertical: 2,
    backgroundColor: 'rgba(10,13,19,0.8)',
  },
  tagText: {color: '#D8EAFF', fontSize: 10},
  rating: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    borderRadius: 5,
    paddingHorizontal: 5,
    paddingVertical: 2,
    backgroundColor: 'rgba(10,13,19,0.8)',
  },
  ratingText: {color: '#FFFFFF', fontSize: 11},
  notice: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
    margin: 6,
    padding: 24,
  },
  posterFallback: {alignItems: 'center', flex: 1, justifyContent: 'center'},
  retry: {
    alignItems: 'center',
    borderRadius: 16,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 18,
  },
});

export default ScrollList;
