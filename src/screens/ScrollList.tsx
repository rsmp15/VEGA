import ScreenSafeArea from '../components/ui/ScreenSafeArea';
import {View, Pressable, StyleSheet, useWindowDimensions} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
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
import {Image} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useBrowsingProvider} from '../lib/hooks/useVisibleProviders';
import {settingsStorage} from '../lib/storage';
import {FlashList} from '@shopify/flash-list';
import {PosterCornerTag} from '../components/PosterCornerTag';
import SkeletonLoader from '../components/Skeleton';
import {providerManager} from '../lib/services/ProviderManager';
import IconButton from '../components/ui/IconButton';
import AppText from '../components/ui/Text';
import {useM3Colors} from '../theme/M3PaletteContext';
import {isLightHex} from '../theme/seeds';
import {CINEMA_POSTER_RADIUS} from '../theme/cinema';
import {getCinemaCatalogGrid} from '../lib/cinemaCatalogGrid';
import CinemaGlass from '../components/ui/CinemaGlass';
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
const GRID_SCREEN_PADDING = 16;
const GRID_ITEM_MARGIN = isTV ? 12 : 6;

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
    const rawTag =
      item.cornerTag ?? item.tag ?? (item as any).badge ?? (item as any).rating;
    const activeTag = rawTag != null ? String(rawTag).trim() : '';

    const listWidth = itemRatio > 1.2 ? 110 : LIST_POSTER_WIDTH;
    const listHeight = Math.round(listWidth / itemRatio);
    const posterWidth = viewType === 1 ? gridPosterWidth : listWidth;

    return (
      <Pressable
        ref={pressableRef}
        accessibilityRole="button"
        accessibilityLabel={item.title}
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
        style={{
          zIndex: isFocused ? 999 : 1,
          transform: [{scale: isFocused ? 1.05 : 1}],
          marginHorizontal: GRID_ITEM_MARGIN,
          marginVertical: viewType === 1 ? 10 : 5,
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
        }}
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
              <MaterialCommunityIcons
                name="movie-outline"
                size={25}
                color={colors.onSurfaceVariant}
              />
            </View>
          )}
          {activeTag.length > 0 ? (
            <PosterCornerTag
              tag={activeTag}
              posterWidth={posterWidth}
              posterBorderRadius={activeBorderRadius}
              zIndex={10}
            />
          ) : null}
        </View>
        <AppText
          role={viewType === 1 ? 'bodySmallEmphasized' : 'bodyLargeEmphasized'}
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
          <MaterialCommunityIcons
            name="chevron-right"
            size={21}
            color={colors.onSurfaceVariant}
          />
        )}
      </Pressable>
    );
  },
);

const ScrollList = ({route}: Props): React.ReactElement => {
  const colors = useM3Colors();
  const floatingTabBarInset = useFloatingTabBarInset();
  const {width: windowWidth} = useWindowDimensions();
  const navigation =
    useNavigation<NativeStackNavigationProp<SearchStackParamList>>();
  const [posts, setPosts] = useState<Post[]>([]);
  const {filter, providerValue} = route.params;
  const [page, setPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isEnd, setIsEnd] = useState<boolean>(false);
  const [loadError, setLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [catalogWidth, setCatalogWidth] = useState(0);
  const provider = useBrowsingProvider();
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

  const isSearch = Boolean(route.params?.isSearch);
  const activeProviderValue = providerValue || provider?.value || '';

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
      <MaterialCommunityIcons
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

  return (
    <ScreenSafeArea className="h-full w-full bg-m3-background p-4">
      <View
        style={[
          styles.header,
          {
            borderColor: colors.outlineVariant,
            backgroundColor: colors.surfaceContainerHigh,
          },
        ]}>
        <CinemaGlass dark={!isLightHex(colors.background)} />
        <IconButton
          icon="arrow-left"
          label="Back"
          onPress={() => navigation.goBack()}
        />
        <View style={styles.headerTitle}>
          <AppText
            role="labelSmallEmphasized"
            style={{color: colors.onSurfaceVariant, letterSpacing: 2}}>
            {isSearch ? 'SEARCH RESULTS' : 'COLLECTION'}
          </AppText>
          <AppText
            accessibilityRole="header"
            role="titleLargeEmphasized"
            numberOfLines={2}
            style={{color: colors.onSurface}}>
            {route.params.title}
          </AppText>
        </View>
        <IconButton
          icon={viewType === 1 ? 'view-grid-outline' : 'view-list-outline'}
          label={viewType === 1 ? 'Switch to list view' : 'Switch to grid view'}
          onPress={() => {
            const newViewType = viewType === 1 ? 2 : 1;
            setViewType(newViewType);
            settingsStorage.setListViewType(newViewType);
          }}
        />
      </View>
      <View
        className="flex-1 w-full"
        onLayout={event =>
          setCatalogWidth(Math.floor(event.nativeEvent.layout.width))
        }>
        <FlashList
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
                hasTVPreferredFocus={isTV && index === 0 && !initialCardFocused}
                onTVFocus={
                  initialCardFocused ? undefined : markInitialCardFocused
                }
                onPress={() =>
                  navigation.navigate('Info', {
                    link: item.link,
                    provider: route.params.providerValue || provider.value,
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
    </ScreenSafeArea>
  );
};

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 7,
    marginBottom: 13,
    overflow: 'hidden',
    padding: 7,
  },
  headerTitle: {flex: 1, minWidth: 0, gap: 2},
  notice: {
    alignItems: 'center',
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
    margin: 6,
    padding: 24,
  },
  posterFallback: {alignItems: 'center', flex: 1, justifyContent: 'center'},
  retry: {
    alignItems: 'center',
    borderRadius: 22,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 18,
  },
});

export default ScrollList;
