import {useAppReducedMotion} from '../lib/hooks/useAppReducedMotion';
import {normalizeContentTags} from '../lib/contentTags';
import {fitArtworkSize} from '../lib/artworkLayout';
import AppIcon from './ui/AppIcon';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {settingsStorage} from '../lib/storage';
import {useIsFocused, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  useWindowDimensions,
  AppState,
  Image,
  StyleSheet,
  View,
  findNodeHandle,
} from 'react-native';
import {
  extractImageAmbientPalette,
  getCachedAmbientPalette,
} from '../lib/imageAccent';
import LinearGradient from 'react-native-linear-gradient';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  FadeInDown,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {HomeStackParamList} from '../App';
import {
  useArtworkShape,
  useHeroMetadata,
  useHeroRotation,
} from '../lib/hooks/useHomePageData';
import {useBrowsingProvider} from '../lib/hooks/useVisibleProviders';
import useAmbientArtworkStore from '../lib/zustand/ambientArtworkStore';
import useHeroStore from '../lib/zustand/herostore';
import useWatchListStore, {type WatchList} from '../lib/zustand/watchListStore';
import useNavigationPreferencesStore from '../lib/zustand/navigationPreferencesStore';
import LibraryCollectionDialog from './library/LibraryCollectionDialog';
import {useM3Colors} from '../theme/M3PaletteContext';
import {isLightHex, mixHex} from '../theme/seeds';
import {
  resolveAmbientFluidMode,
  resolveAppBackgroundStyle,
  resolveThemeBackground,
} from '../theme/backgrounds';
import {
  type AmbientArtworkColors,
} from '../theme/ambientPalette';
import {AmbientHeroScrim} from '../theme/AmbientBackdrop';
import {useAmbientBackdrop} from '../theme/ThemeBackdropContext';
import useThemeStore from '../lib/zustand/themeStore';
import {getCinemaHeroHeight, portraitHomeAnchors, resolveHeroLibraryButton, shouldUseHeroLibraryChooser, usesPortraitHomeHero} from '../theme/cinema';
import PortraitHomeFeature from './PortraitHomeFeature';

// Color of the theme backdrop (M3ThemeProvider draws it full-screen with stops at
// 0, 0.45 and 1) at a given fraction of the screen height.
const backdropColorAt = (stops: readonly string[], t: number): string => {
  const lerp = (a: string, b: string, k: number) => {
    const pa = a.replace('#', ''), pb = b.replace('#', '');
    const ch = (i: number) => Math.round(
      parseInt(pa.slice(i, i + 2), 16) * (1 - k) + parseInt(pb.slice(i, i + 2), 16) * k,
    ).toString(16).padStart(2, '0');
    return `#${ch(0)}${ch(2)}${ch(4)}`;
  };
  const x = Math.min(1, Math.max(0, t));
  return x <= 0.45 ? lerp(stops[0], stops[1], x / 0.45) : lerp(stops[1], stops[2], (x - 0.45) / 0.55);
};

import Button from './ui/Button';
import AppText from './ui/Text';
import {isTV} from '../lib/tv';
import {TVFocusable, TVFocusGuide} from './tv';
import {useTVFocusBorderColor} from '../lib/tv/useTVFocusBorderColor';

import HomeProviderSearch from './HomeProviderSearch';
import CinemaGlassButton from './ui/CinemaGlassButton';

interface HeroProps {
  externalControls?: boolean;
  isDrawerOpen: boolean;
  isVisible?: boolean;
  onOpenDrawer: () => void;
  onOpenSettings?: () => void;
}

const IMAGE_COLOR_FALLBACK = '#FFFFFF';

const hexToRgba = (hex: string, alpha: number): string => {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map(ch => ch + ch)
          .join('')
      : clean;
  const r = Number.parseInt(full.slice(0, 2), 16) || 0;
  const g = Number.parseInt(full.slice(2, 4), 16) || 0;
  const b = Number.parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const getReadableContentColor = (backgroundColor: string) => {
  const hex = backgroundColor.replace('#', '').slice(0, 6);
  if (hex.length !== 6) {
    return '#211F1E';
  }
  const red = parseInt(hex.slice(0, 2), 16);
  const green = parseInt(hex.slice(2, 4), 16);
  const blue = parseInt(hex.slice(4, 6), 16);
  return (red * 299 + green * 587 + blue * 114) / 1000 > 145
    ? '#211F1E'
    : '#FFFFFF';
};

// Kept outside the component: React Compiler cannot compile a component whose
// try block contains conditional expressions.
const extractHeroArtworkPalette = async (
  imageUri: string,
): Promise<
  {palette: AmbientArtworkColors; buttonColor: string} | undefined
> => {
  const palette = await extractImageAmbientPalette(
    imageUri,
    'shared-image-accent-v3:' + imageUri,
  );
  if (!palette) return undefined;
  return {
    palette,
    buttonColor: mixHex(palette.primary, '#FFFFFF', 0.72),
  };
};

const HERO_CONTENT_BOTTOM = 22;
const MIN_POSTER_HEIGHT = 110;

const useAppActive = () => {
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state =>
      setActive(state === 'active'),
    );
    return () => subscription.remove();
  }, []);
  return active;
};

export const HeroWordmark = ({color, cinematic = false}: {color: string; cinematic?: boolean}) => (
  <AppText
    accessibilityRole="header"
    role={cinematic ? 'headlineMediumEmphasized' : 'titleMediumEmphasized'}
    numberOfLines={1}
    style={{color, flex: 1, alignSelf: 'center', letterSpacing: cinematic ? -0.45 : 4,
      marginHorizontal: cinematic ? 0 : 10, marginEnd: cinematic ? 6 : 10}}>
    VEGA
  </AppText>
);

export const HeroTopButton = React.forwardRef<
  View,
  {
    disabled?: boolean;
    filled?: boolean;
    icon: React.ComponentProps<typeof AppIcon>['name'];
    iconColor: string;
    label: string;
    onPress: () => void;
    nextFocusDown?: number | null;
    nextFocusLeft?: number | null;
    nextFocusRight?: number | null;
    nextFocusUp?: number | null;
    hasTVPreferredFocus?: boolean;
    onLayout?: (event: any) => void;
  }
>(
  (
    {
      disabled = false,
      filled = false,
      icon,
      iconColor,
      label,
      onPress,
      nextFocusDown,
      nextFocusLeft,
      nextFocusRight,
      nextFocusUp,
      hasTVPreferredFocus,
      onLayout,
    },
    ref,
  ) => {
    const focusBorderColor = useTVFocusBorderColor();

    if (isTV) {
      return (
        <TVFocusable
          ref={ref}
          onLayout={onLayout}
          accessibilityLabel={label}
          accessibilityRole="button"
          disabled={disabled}
          hasTVPreferredFocus={hasTVPreferredFocus}
          nextFocusDown={nextFocusDown}
          nextFocusLeft={nextFocusLeft}
          nextFocusRight={nextFocusRight}
          nextFocusUp={nextFocusUp}
          onPress={onPress}
          borderRadius={24}
          focusScale={1.18}
          focusBorderColor={focusBorderColor}
          style={{
            alignItems: 'center',
            backgroundColor: filled ? '#282828' : 'rgba(0, 0, 0, 0.45)',
            borderColor: filled ? '#404040' : 'rgba(255, 255, 255, 0.15)',
            borderRadius: 24,
            borderWidth: 1,
            height: 48,
            justifyContent: 'center',
            opacity: disabled ? 0 : 1,
            width: 48,
          }}>
          {({focused}) => (
            <AppIcon
              name={icon}
              size={28}
              color={filled ? '#FFFFFF' : focused ? '#FFFFFF' : iconColor}
            />
          )}
        </TVFocusable>
      );
    }

    const glassDark = filled || iconColor === '#FFFFFF' || iconColor === '#fff';
    return (
      <CinemaGlassButton
        ref={ref}
        onLayout={onLayout}
        accessibilityLabel={label}
        accessibilityState={{disabled}}
        disabled={disabled}
        onPress={onPress}
        dark={glassDark}
        android_ripple={{color: filled ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.18)', borderless: false}}
        style={{
          alignItems: 'center',
          height: 48,
          justifyContent: 'center',
          opacity: disabled ? 0 : 1,
          overflow: 'hidden',
          width: 48,
        }}>
        <AppIcon
          name={icon}
          size={filled ? 25 : 23}
          color={filled ? '#FFFFFF' : iconColor}
        />
      </CinemaGlassButton>
    );
  },
);

const Hero = memo(
  ({isDrawerOpen, isVisible = true, externalControls = false, onOpenDrawer, onOpenSettings}: HeroProps) => {
    const colors = useM3Colors();
    const insets = useSafeAreaInsets();
    const [logoFailed, setLogoFailed] = useState(false);
    const [searchActive, setSearchActive] = useState(false);
    const [libraryItem, setLibraryItem] = useState<WatchList | null>(null);
    const [searchButtonColor, setSearchButtonColor] = useState('#FFFFFF');
    const [loadedImageUri, setLoadedImageUri] = useState('');
    const [failedImageUri, setFailedImageUri] = useState('');
    const hamburgerRef = useRef<View>(null);
    const searchRef = useRef<View>(null);
    const watchNowRef = useRef<View>(null);

    const [hamburgerNode, setHamburgerNode] = useState<number | null>(null);
    const [searchNode, setSearchNode] = useState<number | null>(null);
    const [watchNowNode, setWatchNowNode] = useState<number | null>(null);

    const updateHamburgerNode = useCallback(() => {
      if (!isTV) return;
      if (hamburgerRef.current) {
        const handle = findNodeHandle(hamburgerRef.current);
        if (handle) setHamburgerNode(handle);
      }
    }, []);

    const updateSearchNode = useCallback(() => {
      if (!isTV) return;
      if (searchRef.current) {
        const handle = findNodeHandle(searchRef.current);
        if (handle) setSearchNode(handle);
      }
    }, []);

    const updateWatchNowNode = useCallback(() => {
      if (!isTV) return;
      if (watchNowRef.current) {
        const handle = findNodeHandle(watchNowRef.current);
        if (handle) setWatchNowNode(handle);
      }
    }, []);

    useEffect(() => {
      if (!isTV) return;
      const t = setTimeout(() => {
        updateHamburgerNode();
        updateSearchNode();
        updateWatchNowNode();
      }, 150);
      return () => clearTimeout(t);
    }, [
      updateHamburgerNode,
      updateSearchNode,
      updateWatchNowNode,
      isDrawerOpen,
    ]);

    const provider = useBrowsingProvider();
    const heroes = useHeroStore(state => state.heroes);
    const isFocused = useIsFocused();
    const appActive = useAppActive();
    const reduceMotion = useAppReducedMotion();
    const {
      post: hero,
      activeIndex,
      readyLinks,
      step,
    } = useHeroRotation(
      heroes,
      provider.value,
      searchActive || !!libraryItem || isDrawerOpen || !isVisible || !isFocused || !appActive,
      reduceMotion,
    );
    const navigation =
      useNavigation<NativeStackNavigationProp<HomeStackParamList>>();

    // Horizontal swipe changes the hero. The artwork follows the finger a
    // little, then springs back while the next hero fades in.
    const dragX = useSharedValue(0);
    const canSwipe = !isTV && readyLinks.length > 1;
    const swipeGesture = useMemo(
      () =>
        Gesture.Pan()
          .enabled(canSwipe)
          .activeOffsetX([-15, 15])
          .failOffsetY([-12, 12])
          .onUpdate(event => {
            dragX.set(reduceMotion ? 0 : event.translationX * 0.35);
          })
          .onEnd(event => {
            const passed =
              Math.abs(event.translationX) > 60 ||
              Math.abs(event.velocityX) > 600;
            if (passed) {
              runOnJS(step)(event.translationX < 0 ? 1 : -1);
            }
            dragX.set(reduceMotion ? 0 : withSpring(0, {damping: 20, stiffness: 220}));
          })
          .onFinalize(() => {
            if (dragX.get() !== 0) {
              dragX.set(reduceMotion ? 0 : withSpring(0, {damping: 20, stiffness: 220}));
            }
          }),
      [canSwipe, dragX, reduceMotion, step],
    );
    const dragStyle = useAnimatedStyle(() => ({
      opacity: 1 - Math.min(Math.abs(dragX.get()) / 300, 0.35),
      transform: [{translateX: dragX.get()}],
    }));
    const {data: heroData} = useHeroMetadata(
      hero?.link || '',
      provider.value,
    );

    const {width: viewportWidth, height: viewportHeight, fontScale} = useWindowDimensions();
    const portraitCinema = usesPortraitHomeHero(viewportWidth, viewportHeight, isTV);
    const heroHeight = getCinemaHeroHeight(viewportHeight, fontScale, isTV, viewportWidth);
    const portraitAnchors = portraitHomeAnchors(viewportWidth, heroHeight);
    const showHeroLibraryButton = useNavigationPreferencesStore(
      state => resolveHeroLibraryButton(portraitCinema, state.showHeroLibraryButton, state.heroLibraryPreferenceSet),
    );
    const showHamburgerMenu = useNavigationPreferencesStore(
      state => state.showHamburgerMenu ?? true,
    );
    const disableDrawer = useNavigationPreferencesStore(
      state => Boolean(state.disableDrawer),
    );
    const showMenuButton = showHamburgerMenu && (isTV || !disableDrawer);
    const effectiveHamburgerNode = showMenuButton ? hamburgerNode : null;
    const topFocusNode = effectiveHamburgerNode ?? searchNode ?? undefined;
    const inLibrary = useWatchListStore(
      state =>
        showHeroLibraryButton && state.watchList.some(item => item.link === hero?.link),
    );

    const toggleLibrary = () => {
      if (!hero?.link || !provider.value) {
        return;
      }
      if (settingsStorage.isHapticFeedbackEnabled()) {
        ReactNativeHapticFeedback.trigger('effectTick', {
          enableVibrateFallback: true,
          ignoreAndroidSystemSettings: false,
        });
      }
      const item = {
        title: heroData?.title || hero.title,
        poster: heroData?.poster || heroData?.image || hero.image || '',
        link: hero.link,
        provider: provider.value,
      };
      const {collections, removeItem, setItemCollections} =
        useWatchListStore.getState();
      if (shouldUseHeroLibraryChooser(portraitCinema, collections.length)) {
        setLibraryItem(item);
      } else if (inLibrary) {
        removeItem(item.link);
      } else {
        setItemCollections(item, [collections[0].id]);
      }
    };

    const imageSource = useMemo(
      () => ({
        uri:
          heroData?.background ||
          heroData?.image ||
          heroData?.poster ||
          hero?.image ||
          '',
      }),
      [hero?.image, heroData],
    );
    const imageUri = imageSource.uri;
    // Posters and small images are shown blurred instead of stretched sharp.
    // The image is drawn once its size is known, so it never jumps from sharp
    // to blurred.
    const {ready: artworkReady, posterLike, aspectRatio} =
      useArtworkShape(imageUri);
    const backgroundStyle =
      useThemeStore(state => state.backgroundStyle) ?? 'default';
    const rawAmbientFluidMode = useThemeStore(state => state.ambientFluidMode);
    const ambientFluidMode = resolveAmbientFluidMode(
      rawAmbientFluidMode,
      backgroundStyle,
    );
    const effectiveBackgroundStyle = resolveAppBackgroundStyle(
      backgroundStyle,
      ambientFluidMode,
    );
    const ambientBackdrop = useAmbientBackdrop();
    // The title block waits for the same measurement, so it appears once at
    // its final size instead of shrinking when poster mode kicks in.
    const textReady = !imageUri || failedImageUri === imageUri || artworkReady;
    // The poster fills the space between the top buttons and the title block.
    // It is left out when that space is too small to show it well.
    const [contentHeight, setContentHeight] = useState(0);
    // Poster mode also uses a smaller logo and title to leave it more room.
    const artworkInset = isTV ? 0 : insets.top + 64;
    const posterTop = isTV ? insets.top + 8 : artworkInset + 12;
    const posterBottom = HERO_CONTENT_BOTTOM + contentHeight + 10;
    const posterSize = fitArtworkSize(aspectRatio ?? 2 / 3, Math.max(0, viewportWidth - 80),
      Math.max(0, heroHeight - posterTop - posterBottom));
    const showPoster =
      !portraitCinema && posterLike &&
      failedImageUri !== imageUri &&
      contentHeight > 0 &&
      heroHeight - posterTop - posterBottom >= MIN_POSTER_HEIGHT;

    useEffect(() => {
      setSearchButtonColor(IMAGE_COLOR_FALLBACK);
    }, [hero?.link]);

    useEffect(() => {
      setLogoFailed(false);
    }, [heroData?.logo]);

    const updateSearchButtonColor = useCallback(
      () => setLoadedImageUri(imageUri || ''),
      [imageUri],
    );
    useEffect(() => {
      if (!imageUri || !isVisible || !isFocused || !appActive) return;
      const cached =
        getCachedAmbientPalette('shared-image-accent-v3:' + imageUri) ||
        getCachedAmbientPalette(`image:${imageUri}`);
      if (cached) {
        setSearchButtonColor(mixHex(cached.primary, '#FFFFFF', 0.72));
        if (effectiveBackgroundStyle === 'ambient-fluid') {
          useAmbientArtworkStore.getState().setArtworkPalette(imageUri, cached);
        }
      }
    }, [
      appActive,
      effectiveBackgroundStyle,
      imageUri,
      isFocused,
      isVisible,
    ]);

    useEffect(() => {
      if (
        !isVisible ||
        isDrawerOpen ||
        !isFocused ||
        !appActive ||
        !imageUri ||
        loadedImageUri !== imageUri
      )
        return;
      let cancelled = false;
      extractHeroArtworkPalette(imageUri).then(result => {
        if (!cancelled && result) {
          setSearchButtonColor(result.buttonColor);
          if (effectiveBackgroundStyle === 'ambient-fluid') {
            useAmbientArtworkStore
              .getState()
              .setArtworkPalette(imageUri, result.palette);
          }
        }
      });
      return () => {
        cancelled = true;
      };
    }, [
      imageUri,
      loadedImageUri,
      isVisible,
      isDrawerOpen,
      isFocused,
      appActive,
      effectiveBackgroundStyle,
    ]);
    const genres = useMemo(() => {
      // The compact line only displays source-backed labels, not fabricated badges.
      const rawGenres = heroData?.genre ?? heroData?.tags;
      const labels = Array.isArray(rawGenres) ? rawGenres.filter(value => typeof value === 'string') : [];
      return normalizeContentTags(labels).slice(0, portraitCinema || posterLike ? 2 : 3);
    }, [heroData, portraitCinema, posterLike]);
    const portraitTitle = typeof heroData?.title === 'string' ? heroData.title : hero?.title || '';
    const portraitLogo = typeof heroData?.logo === 'string' ? heroData.logo.trim() || undefined : undefined;
    const openDetails = useCallback(() => {
      if (!hero?.link) {
        return;
      }
      navigation.navigate('Info', {
        link: hero.link,
        provider: provider.value,
        poster: heroData?.poster || heroData?.image || heroData?.background,
      });
    }, [hero, heroData, navigation, provider.value]);

    const isLight = isLightHex(colors.background);
    const foreground = isTV && isLight ? colors.onBackground : '#FFFFFF';
    const topColor = '#FFFFFF';
    const scheme = isLight ? 'light' : 'dark';
    // The hero must fade into whatever the active background shows right below it,
    // including gradient presets, in both light and dark mode.
    const themeBackground = resolveThemeBackground(effectiveBackgroundStyle, scheme);
    const fadeColor = ambientBackdrop
      ? ambientBackdrop.baseColor
      : themeBackground.gradientColors
        ? backdropColorAt(themeBackground.gradientColors, heroHeight / Math.max(1, viewportHeight))
        : colors.background;
    const gradientColors = isLight
      ? [
          'rgba(0,0,0,0.22)',
          'rgba(0,0,0,0)',
          hexToRgba(fadeColor, 0),
          hexToRgba(fadeColor, 0.78),
          fadeColor,
        ]
      : [
          'rgba(0,0,0,0.2)',
          'rgba(0,0,0,0.08)',
          'rgba(0,0,0,0.72)',
          fadeColor,
        ];
    const gradientLocations = isLight
      ? [0, 0.24, 0.56, 0.82, 1]
      : [0, 0.28, 0.7, 1];

    const watchNowColor =
      isLight && searchButtonColor === IMAGE_COLOR_FALLBACK
        ? colors.primary
        : searchButtonColor;

    return (
      <GestureDetector gesture={swipeGesture}>
        <View
          testID={portraitCinema ? 'portrait-home-hero' : undefined}
          style={{
            backgroundColor: ambientBackdrop ? 'transparent' : fadeColor,
            height: heroHeight,
            overflow: 'hidden',
          }}>
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, styles.artFrame, {backgroundColor: '#111722'}]}>
            <Animated.View style={[StyleSheet.absoluteFill, dragStyle]}>
              {!imageUri || failedImageUri === imageUri ? (
                <View
                  style={{
                    flex: 1,
                    backgroundColor: isTV ? colors.surfaceContainer : '#171D2A',
                  }}
                />
              ) : !artworkReady ? null : (
                <Animated.View
                  key={`hero-image-${imageUri}-${posterLike && !portraitCinema ? 'blur' : 'sharp'}`}
                  entering={reduceMotion ? undefined : FadeIn.duration(400)}
                  style={{flex: 1}}>
                  <Image
                    source={imageSource}
                    onLoad={updateSearchButtonColor}
                    onError={() => {
                      setFailedImageUri(imageUri);
                    }}
                    resizeMode="cover"
                    resizeMethod="resize"
                    blurRadius={posterLike && !portraitCinema ? 20 : 0}
                    style={{
                      flex: 1,
                      opacity: posterLike && !portraitCinema ? 0.55 : 1,
                      width: '100%',
                    }}
                  />
                </Animated.View>
              )}
            </Animated.View>

            {isTV && ambientBackdrop ? (
              <AmbientHeroScrim
                backdrop={ambientBackdrop}
                heroHeight={heroHeight}
                viewportHeight={viewportHeight}
              />
            ) : (
              <LinearGradient
                colors={isTV ? gradientColors : portraitCinema ? [
                  'rgba(3,5,9,0.42)',
                  'rgba(3,5,9,0.02)',
                  'rgba(3,5,9,0.13)',
                  'rgba(3,5,9,0.68)',
                  'rgba(3,5,9,0.88)',
                  fadeColor,
                ] : [
                  'rgba(3,5,9,0.73)',
                  'rgba(3,5,9,0.03)',
                  'rgba(3,5,9,0.22)',
                  'rgba(3,5,9,0.90)',
                  'rgba(3,5,9,0.98)',
                  fadeColor,
                ]}
                locations={isTV ? gradientLocations : portraitCinema ? [0, 0.17, 0.55, 0.82, 0.98, 1] : [0, 0.19, 0.42, 0.75, 0.98, 1]}
                style={StyleSheet.absoluteFill}
              />
            )}
          </View>
          {showPoster ? (
            // The sharp poster sits over its blurred copy, between the top
            // buttons and the title block, never behind the text.
            <Animated.View
              pointerEvents="none"
              style={[
                {
                  alignItems: 'center',
                  justifyContent: 'center',
                  bottom: posterBottom,
                  left: 0,
                  position: 'absolute',
                  right: 0,
                  top: posterTop,
                },
                dragStyle,
              ]}>
              <Animated.View
                key={`poster-${imageUri}`}
                entering={reduceMotion ? undefined : FadeIn.duration(450)}
                style={{
                  width: posterSize.width,
                  height: posterSize.height,
                  borderRadius: 12,
                  elevation: 12,
                  overflow: 'hidden',
                }}>
                <Image
                  source={imageSource}
                  resizeMode="contain"
                  resizeMethod="resize"
                  style={{height: '100%', width: '100%'}}
                />
              </Animated.View>
            </Animated.View>
          ) : null}

          {!externalControls && <TVFocusGuide
            trapFocusUp={true}
            style={{
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: !isTV || showMenuButton ? 'space-between' : 'flex-end',
              left: isTV ? 24 : portraitCinema ? portraitAnchors.gutter : 16,
              position: 'absolute',
              right: isTV ? 48 : portraitCinema ? portraitAnchors.gutter : 16,
              top: insets.top + (isTV ? 16 : 6),
              zIndex: 30,
            }}>
            {portraitCinema && <HeroWordmark cinematic color={topColor} />}
            {showMenuButton ? (
              <HeroTopButton
                ref={hamburgerRef}
                onLayout={updateHamburgerNode}
                icon="menu"
                iconColor={isTV ? searchButtonColor : topColor}
                label="Open provider drawer"
                disabled={isDrawerOpen}
                hasTVPreferredFocus={isTV && !isDrawerOpen}
                nextFocusRight={searchNode ?? undefined}
                nextFocusDown={watchNowNode ?? undefined}
                nextFocusUp={effectiveHamburgerNode ?? undefined}
                onPress={onOpenDrawer}
              />
            ) : null}
            {!isTV && !portraitCinema && <HeroWordmark color={topColor} />}
            <HeroTopButton
              ref={searchRef}
              onLayout={updateSearchNode}
              icon="magnify"
              iconColor={isTV ? searchButtonColor : topColor}
              label={`Search in ${provider.display_name}`}
              hasTVPreferredFocus={isTV && !isDrawerOpen && !showMenuButton}
              nextFocusLeft={effectiveHamburgerNode ?? undefined}
              nextFocusRight={searchNode ?? undefined}
              nextFocusDown={watchNowNode ?? undefined}
              nextFocusUp={searchNode ?? undefined}
              onPress={() => setSearchActive(true)}
            />
            {!isTV && onOpenSettings ? (
              <HeroTopButton icon="cog-outline" iconColor={topColor} label="Settings" onPress={onOpenSettings} />
            ) : null}
          </TVFocusGuide>}

          {portraitCinema ? (
            <Animated.View
              key={hero?.link || 'portrait-empty'}
              entering={reduceMotion ? undefined : FadeIn.duration(280)}
              style={{
                position: 'absolute',
                left: portraitAnchors.gutter,
                right: portraitAnchors.gutter,
                bottom: portraitAnchors.contentBottom,
              }}>
              <PortraitHomeFeature
                key={portraitLogo || hero?.link || 'empty'}
                title={portraitTitle}
                logo={portraitLogo}
                mediaType={heroData?.type}
                genres={genres}
                width={viewportWidth}
                heroHeight={heroHeight}
                saved={inLibrary}
                onOpen={hero?.link ? openDetails : undefined}
                onSave={showHeroLibraryButton && hero?.link ? toggleLibrary : undefined}
              />
            </Animated.View>
          ) : <Animated.View
            entering={reduceMotion ? undefined : FadeInDown.delay(100)
              .springify()
              .damping(18)
              .stiffness(180)}
            onLayout={event =>
              setContentHeight(event.nativeEvent.layout.height)
            }
            style={{
              alignItems: 'center',
              bottom: HERO_CONTENT_BOTTOM,
              left: 20,
              position: 'absolute',
              right: 20,
            }}>
            {textReady ? (
              <Animated.View
                key={hero?.link || 'empty'}
                entering={reduceMotion ? undefined : FadeIn.duration(350)}
                style={{alignItems: isTV || posterLike ? 'center' : 'flex-start', width: '100%'}}>
                {!isTV && !showPoster && hero?.link && (
                  <View style={styles.featureTag}>
                    <View accessibilityElementsHidden importantForAccessibility="no" style={styles.featureDot} />
                    <AppText role="labelSmallEmphasized" style={styles.eyebrow}>
                      FEATURED
                    </AppText>
                  </View>
                )}
                {heroData?.logo && !logoFailed ? (
                  <Image
                    source={{uri: heroData.logo}}
                    onError={() => setLogoFailed(true)}
                    accessibilityLabel={heroData?.title || hero?.title}
                    resizeMode="contain"
                    resizeMethod="resize"
                    style={posterLike
                      ? {height: 54, width: '76%', maxWidth: 210}
                      : {height: 86, width: '86%', maxWidth: 285}}
                  />
                ) : heroData?.title || hero?.title ? (
                  <AppText
                    numberOfLines={posterLike ? 1 : 2}
                    accessibilityRole="header"
                    role={posterLike ? 'titleLargeEmphasized' : 'displaySmall'}
                    style={{
                      color: foreground,
                      maxWidth: '100%',
                      fontWeight: '800',
                      letterSpacing: posterLike ? -0.3 : -1.2,
                      textAlign: isTV || posterLike ? 'center' : 'left',
                    }}>
                    {heroData?.title || hero?.title}
                  </AppText>
                ) : null}

                {genres.length > 0 ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      gap: 8,
                      justifyContent: isTV || posterLike ? 'center' : 'flex-start',
                      marginTop: posterLike ? 6 : 9,
                    }}>
                    {genres.map((genre: string, index) => (
                      <View
                        key={genre}
                        style={{
                          backgroundColor: !isTV ? 'transparent' :
                            ambientBackdrop?.kind === 'ambient-fluid'
                              ? isLight
                                ? 'rgba(255,255,255,0.48)'
                                : 'rgba(255,255,255,0.12)'
                              : isLight
                                ? hexToRgba(colors.surfaceContainerHigh, 0.88)
                                : 'rgba(32, 28, 28, 0.82)',
                          borderColor: !isTV ? 'transparent' :
                            ambientBackdrop?.kind === 'ambient-fluid'
                              ? isLight
                                ? 'rgba(0,0,0,0.12)'
                                : 'rgba(255,255,255,0.24)'
                              : isLight
                                ? colors.outlineVariant
                                : 'rgba(255,255,255,0.24)',
                          borderRadius: !isTV || ambientBackdrop?.kind === 'ambient-fluid' ? 999 : 12,
                          borderWidth: isTV ? 1 : 0,
                          paddingHorizontal: isTV ? (posterLike ? 8 : 10) : 0,
                          paddingVertical: posterLike ? 3 : 6,
                        }}>
                        <AppText
                          role={
                            posterLike
                              ? 'labelSmallEmphasized'
                              : 'labelMediumEmphasized'
                          }
                          style={{color: isTV && isLight ? colors.onSurface : '#FFFFFF'}}>
                          {!isTV && index > 0 ? '·  ' : ''}{genre}
                        </AppText>
                      </View>
                    ))}
                  </View>
                ) : null}
              </Animated.View>
            ) : null}

            <View
              style={{
                alignItems: 'center',
                flexDirection: 'row',
                gap: 12,
                justifyContent: isTV || posterLike ? 'center' : 'flex-start',
                marginTop: posterLike ? 10 : 14,
                width: '100%',
              }}>
              {!hero?.link ? null : !isTV ? (
                <CinemaGlassButton
                  ref={watchNowRef}
                  onLayout={updateWatchNowNode}
                  accessibilityLabel="Watch options"
                  onPress={openDetails}
                  dark={false}
                  cornerRadius={12}
                  android_ripple={{color: 'rgba(18,29,55,0.14)'}}
                  style={styles.playButton}>
                  <AppIcon name="play" size={20} color="#111627" />
                  <AppText numberOfLines={1} role="labelLargeEmphasized" style={{color: '#111627'}}>
                    Watch options
                  </AppText>
                </CinemaGlassButton>
              ) : (
                <Button
                  ref={watchNowRef}
                  onLayout={updateWatchNowNode}
                  variant="filled"
                  containerColor={
                    ambientBackdrop ? ambientBackdrop.ctaFill : watchNowColor
                  }
                  contentColor={
                    ambientBackdrop
                      ? ambientBackdrop.ctaText
                      : getReadableContentColor(watchNowColor)
                  }
                  nextFocusUp={topFocusNode}
                  onPress={openDetails}>
                  Watch now
                </Button>
              )}
              {showHeroLibraryButton && hero?.link && (!isTV ? (
                <CinemaGlassButton
                  accessibilityLabel={inLibrary ? 'Saved to Library' : 'Add to Library'}
                  accessibilityState={{selected: inLibrary}}
                  onPress={toggleLibrary}
                  cornerRadius={12}
                  android_ripple={{color: 'rgba(255,255,255,0.18)'}}
                  style={styles.saveButton}>
                  <AppIcon name={inLibrary ? 'check' : 'plus'} size={19} color="#FFFFFF" />
                  <AppText numberOfLines={1} role="labelLargeEmphasized" style={{color: '#FFFFFF'}}>
                    {inLibrary ? 'Saved' : 'My List'}
                  </AppText>
                </CinemaGlassButton>
              ) : (
                <HeroTopButton
                  filled
                  icon={inLibrary ? 'check' : 'plus'}
                  iconColor="#FFFFFF"
                  label={inLibrary ? 'Saved to Library' : 'Add to Library'}
                  onPress={toggleLibrary}
                  nextFocusLeft={watchNowNode}
                  nextFocusUp={topFocusNode}
                />
              ))}
            </View>
          </Animated.View>}
          {/* The dots sit below the title block so they never take space from
            the poster. */}
          {readyLinks.length > 1 ? (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                alignSelf: isTV || posterLike || portraitCinema ? 'center' : 'flex-start',
                left: isTV || posterLike || portraitCinema ? undefined : 20,
                bottom: portraitCinema ? portraitAnchors.indicatorBottom : 9,
                flexDirection: 'row',
                gap: 6,
                position: 'absolute',
              }}>
              {heroes.map((post, index) =>
                readyLinks.includes(post.link) ? (
                  <View
                    key={post.link}
                    style={{
                      backgroundColor:
                        index === activeIndex
                          ? isTV && isLight
                            ? colors.onBackground
                            : '#FFFFFF'
                          : isTV && isLight
                            ? 'rgba(0,0,0,0.28)'
                            : 'rgba(255,255,255,0.4)',
                      borderRadius: 3,
                      height: 6,
                      width: index === activeIndex ? 18 : 6,
                    }}
                  />
                ) : null,
              )}
            </View>
          ) : null}

          {libraryItem && (
            <LibraryCollectionDialog
              visible
              item={libraryItem}
              onClose={() => setLibraryItem(null)}
            />
          )}

          {/* Full-screen Search Overlay with Auto-completion Suggestions */}
{!externalControls && <HomeProviderSearch searchActive={searchActive} setSearchActive={setSearchActive} />}
        </View>
      </GestureDetector>
    );
  },
);

const styles = StyleSheet.create({
  artFrame: {overflow: 'hidden', position: 'absolute'},
  featureTag: {alignItems: 'center', flexDirection: 'row', gap: 6, marginBottom: 5},
  featureDot: {width: 6, height: 6, borderRadius: 3, backgroundColor: '#A9D3FF'},
  eyebrow: {color: '#D2E5FF', letterSpacing: 1.8},
  saveButton: {
    alignItems: 'center',
    borderRadius: 11,
    flexDirection: 'row',
    flexShrink: 1,
    gap: 5,
    minHeight: 48,
    overflow: 'hidden',
    paddingHorizontal: 14,
  },
  playButton: {
    alignItems: 'center',
    borderRadius: 11,
    flexDirection: 'row',
    gap: 7,
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 16,
    flexShrink: 1,
  },
});

Hero.displayName = 'Hero';

export default Hero;
