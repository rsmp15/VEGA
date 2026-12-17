import CinemaGlass from '../../components/ui/CinemaGlass';
import AppIcon from '../../components/ui/AppIcon';
import {useFocusEffect, useIsFocused, useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import FocusedStatusBar from '../../components/ui/FocusedStatusBar';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import React, {useCallback, useContext, useEffect, useMemo, useRef, useState} from 'react';
import {
  BackHandler,
  Platform,
  useWindowDimensions,
  FlatList,
  findNodeHandle,
  View,
} from 'react-native';
import ReactNativeHapticFeedback, {
  HapticFeedbackTypes,
} from 'react-native-haptic-feedback';
import type {DownloadsStackParamList} from '../../App';
import MediaPosterCard from '../../components/MediaPosterCard';
import AppText from '../../components/ui/Text';
import {TVFocusable, TVFocusGuide} from '../../components/tv';
import {isTV} from '../../lib/tv';
import {useTVFocusBorderColor} from '../../lib/tv/useTVFocusBorderColor';
import useTVNavigationStore from '../../lib/zustand/tvNavigationStore';
import {
  DownloadedMediaGroup,
  groupCompletedDownloads,
} from '../../lib/downloadLibrary';
import {useDownloadsMaintenance} from '../../lib/hooks/useDownloadsMaintenance';
import {deleteLocalEpisodes} from '../../lib/localContent/delete';
import {localLibraryItem, localContentId} from '../../lib/localContent/library';
import {settingsStorage} from '../../lib/storage';
import {showAppDialog} from '../../lib/zustand/appDialogStore';
import useDownloadsStore, {
  selectCompletedDownloads,
  selectCurrentDownloads,
  selectMissingDownloads,
} from '../../lib/zustand/downloadsStore';
import useLocalContentStore from '../../lib/zustand/localContentStore';
import {useShallow} from 'zustand/react/shallow';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {ThemeBackdropDataContext, useThemeBackdrop} from '../../theme/ThemeBackdropContext';
import {isLightHex} from '../../theme/seeds';
import CurrentDownloadsSection from '../settings/components/CurrentDownloadsSection';
import MissingDownloadsSection from '../settings/components/MissingDownloadsSection';
import DownloadsEmptyState from './components/DownloadsEmptyState';
import DownloadsSelectionBottomBar from './components/DownloadsSelectionBottomBar';
import DownloadsSelectionHeader from './components/DownloadsSelectionHeader';
import {isBlackReferenceCanvas, phoneDownloadsGeometry} from '../../components/ui/phoneReferenceMetrics';
import DownloadsListRow from './components/DownloadsListRow';
import DownloadsGridPoster from './components/DownloadsGridPoster';
import {DownloadsLayoutControl} from './components/DownloadsLayoutControl';
import {
  downloadedCaption,
  getDownloadsLayout,
  localCaption,
  saveDownloadsLayout,
  type DownloadsLayout,
} from './utils/downloadsPresentation';
import {useFloatingTabBarInset} from '../../components/navigation/FloatingTabBarInsetContext';
import {deleteDownloadedMediaGroups} from './utils/deleteDownloadGroups';

const useTVIsFocused = isTV ? useIsFocused : () => false;

const Downloads = () => {
  const insets = useSafeAreaInsets();
  const colors = useM3Colors();
  const ThemeBackdrop = useThemeBackdrop();
  const backdrop = useContext(ThemeBackdropDataContext);
  const statusBarStyle = isLightHex(colors?.background) ? 'dark' : 'light';
  const floatingTabBarInset = useFloatingTabBarInset();
  const focusBorderColor = useTVFocusBorderColor();
  const navigation =
    useNavigation<NativeStackNavigationProp<DownloadsStackParamList>>();
  const screenFocused = useTVIsFocused();
  useDownloadsMaintenance();
  const completed = useDownloadsStore(useShallow(selectCompletedDownloads));
  const currentDownloads = useDownloadsStore(useShallow(selectCurrentDownloads));
  const missingDownloads = useDownloadsStore(useShallow(selectMissingDownloads));
  const groups = useMemo(() => groupCompletedDownloads(completed), [completed]);
  const localTitles = useLocalContentStore(state => state.titles);
  // Imported local content, as listed in Library. It opens the same Info page.
  const localItems = useMemo(
    () =>
      localTitles
        .filter(title => title.inLibrary !== false)
        .map(title => ({...localLibraryItem(title), caption: localCaption(title)})),
    [localTitles],
  );
  const allCardIds = [...groups.map(group => group.id), ...localItems.map(item => item.link)];
  // Without downloads, the first local card takes the first card's focus role.
  const hasCards = groups.length > 0 || localItems.length > 0;
  const showEmptyState = !hasCards && currentDownloads.length === 0;
  const [selectedGroupIds, setSelectedGroupIds] = useState<Set<string>>(
    new Set(),
  );
  const [isSelectionModeActive, setIsSelectionModeActive] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [layout, setLayout] = useState(() => getDownloadsLayout(isTV));
  const isGrid = layout === 'grid';

  const selectButtonRef = useRef<View>(null);
  const firstCardRef = useRef<View>(null);
  const currentDownloadActionRef = useRef<View>(null);
  const exploreButtonRef = useRef<View>(null);
  const [selectButtonNode, setSelectButtonNode] = useState<number | null>(null);
  const [firstCardNode, setFirstCardNode] = useState<number | null>(null);
  const [currentDownloadActionNode, setCurrentDownloadActionNode] = useState<number | null>(null);
  const [exploreButtonNode, setExploreButtonNode] = useState<number | null>(null);

  const isSelectionMode = isSelectionModeActive || selectedGroupIds.size > 0;
  const centerEmptyState =
    !isTV && !isSelectionMode && showEmptyState && missingDownloads.length === 0;

  const {width: screenWidth, height: screenHeight} = useWindowDimensions();
  const compactPhone = !isTV && Math.min(screenWidth, screenHeight) < 600;
  const phoneGeometry = phoneDownloadsGeometry(screenWidth);
  const phoneList = compactPhone && !isGrid;
  const flatDark = compactPhone && isBlackReferenceCanvas(colors.background) && !backdrop.ambientBackdrop && !backdrop.gradientColors;
  const actionBackground = flatDark ? '#28282A' : colors.surfaceContainerHigh;
  const containerPadding = isTV ? 12 : phoneList ? phoneGeometry.inset : 16;
  const headerInset = compactPhone ? Math.max(0, phoneGeometry.inset - containerPadding) : undefined;
  const headerActionInset = compactPhone ? phoneGeometry.actionInset - containerPadding - (headerInset ?? 0) : undefined;
  const showDownloadedHeading = groups.length > 0
    && (!phoneList || currentDownloads.length > 0 || missingDownloads.length > 0 || localItems.length > 0);
  const itemSpacing = 10;
  const railWidth = isTV ? 96 : 0;
  const availableWidth = Math.max(1, screenWidth - railWidth - containerPadding * 2);
  const targetItemWidth = isTV ? 160 : 100;
  const columns = !isGrid
    ? 1
    : !isTV && screenWidth < 600
      ? 3
      : Math.max(1, Math.floor((availableWidth + itemSpacing) / (targetItemWidth + itemSpacing)));
  const columnWrapperStyle = columns > 1
    ? {gap: itemSpacing, justifyContent: 'flex-start' as const}
    : undefined;
  const cardWidth = (availableWidth - itemSpacing * (columns - 1)) / columns;

  const updateSelectButtonNode = useCallback(() => {
    if (!isTV) return;
    if (selectButtonRef.current) {
      const handle = findNodeHandle(selectButtonRef.current);
      if (handle) setSelectButtonNode(handle);
    }
  }, []);

  const updateFirstCardNode = useCallback(() => {
    if (!isTV) return;
    if (firstCardRef.current) {
      const handle = findNodeHandle(firstCardRef.current);
      if (handle) {
        setFirstCardNode(handle);
        if (isTV && screenFocused && currentDownloads.length === 0) {
          useTVNavigationStore.getState().setActiveScreenFocusHandle(handle);
        }
      }
    }
  }, [screenFocused, currentDownloads.length]);

  const updateCurrentDownloadActionNode = useCallback(() => {
    if (!isTV) return;
    const handle = findNodeHandle(currentDownloadActionRef.current);
    setCurrentDownloadActionNode(handle);
    if (isTV && screenFocused && handle) {
      useTVNavigationStore.getState().setActiveScreenFocusHandle(handle);
    }
  }, [screenFocused]);

  useEffect(() => {
    if (!isTV || !screenFocused || currentDownloads.length === 0) return;
    const timer = setTimeout(updateCurrentDownloadActionNode, 250);
    return () => clearTimeout(timer);
  }, [currentDownloads.length, screenFocused, updateCurrentDownloadActionNode]);

  const updateExploreButtonNode = useCallback(() => {
    if (!isTV) return;
    if (exploreButtonRef.current) {
      const handle = findNodeHandle(exploreButtonRef.current);
      if (handle) {
        setExploreButtonNode(handle);
        if (isTV && screenFocused && currentDownloads.length === 0 && groups.length === 0) {
          useTVNavigationStore.getState().setActiveScreenFocusHandle(handle);
        }
      }
    }
  }, [screenFocused, currentDownloads.length, groups.length]);

  useEffect(() => {
    if (!isTV || !screenFocused) return;
    const t = setTimeout(() => {
      updateSelectButtonNode();
      updateFirstCardNode();
      updateExploreButtonNode();
    }, 150);
    return () => clearTimeout(t);
  }, [
    screenFocused,
    groups.length,
    layout,
    isSelectionModeActive,
    selectedGroupIds.size,
    updateSelectButtonNode,
    updateFirstCardNode,
    updateExploreButtonNode,
  ]);

  useFocusEffect(
    useCallback(() => {
      if (!isTV) return;
      if (currentDownloads.length > 0 && currentDownloadActionNode) {
        useTVNavigationStore.getState().setActiveScreenFocusHandle(currentDownloadActionNode);
      } else if (hasCards && firstCardNode) {
        useTVNavigationStore.getState().setActiveScreenFocusHandle(firstCardNode);
      } else if (exploreButtonNode) {
        useTVNavigationStore.getState().setActiveScreenFocusHandle(exploreButtonNode);
      }
      // The card focused before opening details restores itself on return.
    }, [hasCards, firstCardNode, exploreButtonNode, currentDownloads.length, currentDownloadActionNode]),
  );


  const triggerHaptic = (
    type: HapticFeedbackTypes = HapticFeedbackTypes.effectTick,
  ) => {
    if (settingsStorage.isHapticFeedbackEnabled()) {
      ReactNativeHapticFeedback.trigger(type, {
        enableVibrateFallback: true,
        ignoreAndroidSystemSettings: false,
      });
    }
  };

  const handleLayoutChange = (next: DownloadsLayout) => {
    if (next === layout) return;
    triggerHaptic(HapticFeedbackTypes.effectClick);
    saveDownloadsLayout(next);
    setLayout(next);
  };

  const handleCardPress = (groupId: string) => {
    if (isSelectionMode) {
      triggerHaptic(HapticFeedbackTypes.effectTick);
      setSelectedGroupIds(prev => {
        const next = new Set(prev);
        if (next.has(groupId)) {
          next.delete(groupId);
        } else {
          next.add(groupId);
        }
        return next;
      });
    } else {
      navigation.navigate('DownloadedDetails', {groupId});
    }
  };

  const handleCardLongPress = (groupId: string) => {
    triggerHaptic(HapticFeedbackTypes.impactMedium);
    setIsSelectionModeActive(true);
    setSelectedGroupIds(prev => {
      const next = new Set(prev);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  };

  const handleExitSelection = () => {
    triggerHaptic(HapticFeedbackTypes.effectClick);
    setSelectedGroupIds(new Set());
    setIsSelectionModeActive(false);
  };

  // Declared after handleExitSelection: React Compiler skips components that
  // read a value before its declaration.
  useEffect(() => {
    if (!isSelectionMode) return;
    const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleExitSelection();
      return true;
    });
    return () => backSub.remove();
  }, [isSelectionMode]);

  const handleToggleSelectAll = () => {
    triggerHaptic(HapticFeedbackTypes.effectClick);
    if (selectedGroupIds.size === allCardIds.length) {
      setSelectedGroupIds(new Set());
    } else {
      setSelectedGroupIds(new Set(allCardIds));
    }
  };

  const handleInvertSelection = () => {
    triggerHaptic(HapticFeedbackTypes.effectClick);
    setSelectedGroupIds(prev => {
      const next = new Set<string>();
      allCardIds.forEach(id => {
        if (!prev.has(id)) {
          next.add(id);
        }
      });
      return next;
    });
  };

  // Promise chain instead of try/finally: React Compiler skips any component
  // that contains a finally clause.
  const deleteSelectedGroups = (targetGroups: DownloadedMediaGroup[]) => {
    setIsDeleting(true);
    return deleteDownloadedMediaGroups(targetGroups)
      .then(() => deleteLocalEpisodes(localTitles.filter(title => selectedGroupIds.has(localLibraryItem(title).link)).flatMap(title => title.episodes.map(episode => episode.uri))))
      .then(() => {
        setSelectedGroupIds(new Set());
        setIsSelectionModeActive(false);
      })
      .catch(err => {
        console.error('Error deleting selected download groups:', err);
        setSelectedGroupIds(new Set());
        setIsSelectionModeActive(false);
        showAppDialog({title: 'Could not delete all files', message: err instanceof Error ? err.message : String(err), actions: [{label: 'OK'}]});
      })
      .finally(() => {
        setIsDeleting(false);
      });
  };

  const handleDeletePress = () => {
    const selectedGroups = groups.filter(g => selectedGroupIds.has(g.id));
    const selectedLocal = localTitles.filter(title => selectedGroupIds.has(localLibraryItem(title).link));
    const selectedCount = selectedGroups.length + selectedLocal.length;
    if (selectedCount === 0) return;

    triggerHaptic(HapticFeedbackTypes.effectHeavyClick);
    const totalFiles = selectedGroups.reduce((acc, g) => acc + g.items.length, 0) + selectedLocal.reduce((sum, title) => sum + title.episodes.length, 0);
    const titleText =
      selectedCount === 1
        ? `"${selectedGroups[0]?.title || selectedLocal[0]?.metadata?.title || selectedLocal[0]?.name}"`
        : `${selectedCount} titles`;

    showAppDialog({
      title: `Delete ${selectedCount === 1 ? 'Title' : `${selectedCount} Titles`}?`,
      message: `Are you sure you want to permanently delete all downloaded files (${totalFiles} ${totalFiles === 1 ? 'file' : 'files'}) for ${titleText} from your device storage?`,
      variant: 'warning',
      actions: [
        {label: 'Cancel'},
        {
          label: 'Delete',
          variant: 'destructive',
          onPress: () => {
            deleteSelectedGroups(selectedGroups).catch(console.error);
          },
        },
      ],
    });
  };

  const isAllSelected =
    hasCards && selectedGroupIds.size === allCardIds.length;

  const emptyState = showEmptyState ? (
    <DownloadsEmptyState
      centered={centerEmptyState}
      exploreButtonRef={exploreButtonRef}
      onExploreLayout={updateExploreButtonNode}
      preferredFocus={currentDownloads.length === 0}
      onExplore={() => {
        navigation.getParent<any>()?.navigate('HomeStack');
      }}
    />
  ) : null;

  return (
    <TVFocusGuide
      key={isTV ? (screenFocused ? 'downloads-active' : 'downloads-inactive') : undefined}
      autoFocus={true}
      trapFocusRight={true}
      destinations={currentDownloads.length > 0
        ? [currentDownloadActionRef]
        : hasCards ? [firstCardRef] : [exploreButtonRef]}
      style={{flex: 1, backgroundColor: colors.background, paddingTop: isTV || (Platform.OS === 'ios' && !isSelectionMode) ? 0 : insets.top}}>
      <ThemeBackdrop />
      <FocusedStatusBar style={statusBarStyle} />

      {isSelectionMode ? (
        <DownloadsSelectionHeader
          selectedCount={selectedGroupIds.size}
          isAllSelected={isAllSelected}
          onExitSelection={handleExitSelection}
          onInvertSelection={handleInvertSelection}
          onToggleSelectAll={handleToggleSelectAll}
        />
      ) : null}

      <FlatList
        data={groups}
        key={`downloads-${layout}-${columns}`}
        numColumns={columns}
        keyExtractor={item => item.id}
        columnWrapperStyle={columnWrapperStyle}
        contentContainerStyle={{
          paddingHorizontal: containerPadding,
          paddingTop: isSelectionMode ? 14 : Platform.OS === 'ios' && !isTV ? insets.top : 0,
          flexGrow: centerEmptyState ? 1 : undefined,
          paddingBottom: (centerEmptyState ? 20 : isSelectionMode ? 120 : 80) + floatingTabBarInset,
        }}
        ListHeaderComponent={
          !isSelectionMode ? (
            <View>
              <View
                style={{
                  alignItems: 'center',
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  minHeight: compactPhone ? 44 : undefined,
                  marginBottom: compactPhone ? (phoneList ? phoneGeometry.headingToRows : 10) : 12,
                  marginTop: isTV ? 16 : compactPhone ? Math.max(8, phoneGeometry.headerTop - insets.top) : 8,
                  gap: compactPhone ? 8 : 14,
                  paddingStart: headerInset ?? (isTV ? 12 : 6),
                  paddingEnd: headerInset ?? (isTV ? 48 : 4),
                }}>
                <AppText
                  accessibilityRole="header"
                  role="headlineLargeEmphasized"
                  style={compactPhone ? {flexShrink: 1, fontSize: 28, lineHeight: 35, fontWeight: '700', letterSpacing: -0.55, marginStart: 2} : {flexShrink: 1}}
                  className="text-m3-on-background">
                  Downloads
                </AppText>
                {hasCards ? (
                  <View style={{flexDirection: 'row', alignItems: 'center',
                    marginEnd: compactPhone ? headerActionInset : undefined}}>
                    <TVFocusable
                      ref={selectButtonRef}
                      onLayout={updateSelectButtonNode}
                      accessibilityRole="button"
                      accessibilityLabel="Select items"
                      nextFocusRight={selectButtonNode ?? undefined}
                      nextFocusUp={selectButtonNode ?? undefined}
                      nextFocusDown={firstCardNode ?? undefined}
                      nextFocusLeft={firstCardNode ?? undefined}
                      onPress={() => {
                        triggerHaptic(HapticFeedbackTypes.effectClick);
                        setIsSelectionModeActive(true);
                      }}
                      borderRadius={22}
                      focusScale={1.08}
                      focusBorderColor={focusBorderColor}
                      style={{
                        alignItems: 'center',
                        backgroundColor: compactPhone ? undefined : colors.surfaceContainerHigh,
                        borderRadius: 22,
                        justifyContent: 'center',
                        minHeight: 44,
                        minWidth: 44,
                      }}>
                      {!isTV && !compactPhone ? <CinemaGlass dark={!isLightHex(colors.background)} cornerRadius={22} /> : null}
                      {compactPhone ? (
                        <View pointerEvents="none" style={{
                          alignItems: 'center', justifyContent: 'center', backgroundColor: actionBackground,
                          width: phoneGeometry.actionDiameter, height: phoneGeometry.actionDiameter,
                          borderRadius: phoneGeometry.actionDiameter / 2,
                        }}>
                          <AppIcon name="pencil-outline" size={16} color={colors.onSurface} />
                        </View>
                      ) : (
                        <AppIcon name="pencil-outline" size={20} color={colors.onSurface} />
                      )}
                    </TVFocusable>
                    {compactPhone ? (
                      <DownloadsLayoutControl
                        layout={layout}
                        onChange={handleLayoutChange}
                        compact={{diameter: phoneGeometry.actionDiameter, background: actionBackground}}
                      />
                    ) : null}
                  </View>
                ) : null}
              </View>
              <CurrentDownloadsSection
                primary={colors.primary}
                firstActionRef={currentDownloadActionRef}
                onFirstActionLayout={updateCurrentDownloadActionNode}
              />
              <MissingDownloadsSection primary={colors.primary} />
              {hasCards && !compactPhone ? (
                <View style={{paddingStart: isTV ? 12 : 6, marginBottom: 12}}>
                  <DownloadsLayoutControl
                    layout={layout}
                    onChange={handleLayoutChange}
                    nextFocusDown={firstCardNode}
                  />
                </View>
              ) : null}
              {showDownloadedHeading ? (
                <AppText
                  accessibilityRole="header"
                  role={isTV ? 'titleLargeEmphasized' : 'titleMediumEmphasized'}
                  className="mb-2 text-m3-on-background"
                  style={{paddingStart: phoneList ? 0 : isTV ? 12 : 6}}>
                  Downloaded
                </AppText>
              ) : null}
            </View>
          ) : null
        }
        renderItem={({item, index}) => {
          const isTopRow = index < columns;
          const isLastItem = index === groups.length - 1;
          const isRightmostInRow = (index + 1) % columns === 0;
          const common = {
            title: item.title,
            poster: item.poster,
            subtitle: downloadedCaption(item),
            selected: selectedGroupIds.has(item.id),
            selectionMode: isSelectionMode,
            hasTVPreferredFocus: isTV && screenFocused && !isSelectionMode && index === 0,
            nextFocusUp: isTopRow ? selectButtonNode : undefined,
            nextFocusRight: isGrid && (isLastItem || (isTopRow && isRightmostInRow))
              ? selectButtonNode : undefined,
            onFocus: () => {
              if (index === 0 && firstCardNode) {
                useTVNavigationStore.getState().setActiveScreenFocusHandle(firstCardNode);
              }
            },
            onPress: () => handleCardPress(item.id),
            onLongPress: () => handleCardLongPress(item.id),
          };
          const ref = index === 0 ? firstCardRef : undefined;
          const onLayout = index === 0 ? updateFirstCardNode : undefined;
          if (isGrid && !isTV) return <DownloadsGridPoster {...common} width={cardWidth} />;
          return isGrid ? (
            <MediaPosterCard {...common} ref={ref} onLayout={onLayout} width={cardWidth} />
          ) : (
            <DownloadsListRow {...common} ref={ref} onLayout={onLayout} last={isLastItem}
              phoneGeometry={phoneList ? phoneGeometry : undefined} neutralDark={flatDark} />
          );
        }}
        // A flexible footer can fill the usable space below the title. A
        // virtualized empty cell otherwise takes only its intrinsic height.
        ListFooterComponentStyle={centerEmptyState ? {flexGrow: 1} : undefined}
        ListFooterComponent={
          localItems.length > 0 ? (
            <FlatList
              data={localItems}
              key={`local-${layout}-${columns}`}
              numColumns={columns}
              scrollEnabled={false}
              keyExtractor={item => item.link}
              columnWrapperStyle={columnWrapperStyle}
              ListHeaderComponent={
                <AppText
                  accessibilityRole="header"
                  role={isTV ? 'titleLargeEmphasized' : 'titleMediumEmphasized'}
                  className="mb-2 text-m3-on-background"
                  style={{
                    marginTop: groups.length > 0 ? 16 : 0,
                    paddingStart: phoneList ? 0 : isTV ? 12 : 6,
                  }}>
                  Local content
                </AppText>
              }
              renderItem={({item, index}) => {
                const isFirstCard = groups.length === 0 && index === 0;
                const common = {
                  title: item.title,
                  poster: item.poster,
                  subtitle: item.caption,
                  hasTVPreferredFocus: isTV && screenFocused && !isSelectionMode && isFirstCard,
                  nextFocusUp: isFirstCard ? selectButtonNode : undefined,
                  selected: selectedGroupIds.has(item.link),
                  selectionMode: isSelectionMode,
                  onLongPress: () => handleCardLongPress(item.link),
                  onPress: () => {
                    if (isSelectionMode) {
                      handleCardPress(item.link);
                    } else {
                      const id = localContentId(item.link);
                      if (id) navigation.navigate('DownloadedDetails', {localTitleId: id});
                    }
                  },
                };
                const ref = isFirstCard ? firstCardRef : undefined;
                const onLayout = isFirstCard ? updateFirstCardNode : undefined;
                if (isGrid && !isTV) return <DownloadsGridPoster {...common} width={cardWidth} />;
                return isGrid ? (
                  <MediaPosterCard {...common} ref={ref} onLayout={onLayout} width={cardWidth} />
                ) : (
                  <DownloadsListRow {...common} ref={ref} onLayout={onLayout}
                    last={index === localItems.length - 1} phoneGeometry={phoneList ? phoneGeometry : undefined} neutralDark={flatDark} />
                );
              }}
            />
          ) : centerEmptyState ? emptyState : null
        }
        ListEmptyComponent={centerEmptyState ? null : emptyState}
        showsVerticalScrollIndicator={false}
      />

      {isSelectionMode ? (
        <DownloadsSelectionBottomBar
          selectedCount={selectedGroupIds.size}
          isAllSelected={isAllSelected}
          isDeleting={isDeleting}
          onToggleSelectAll={handleToggleSelectAll}
          onInvertSelection={handleInvertSelection}
          onDeletePress={handleDeletePress}
        />
      ) : null}
    </TVFocusGuide>
  );
};

export default Downloads;
