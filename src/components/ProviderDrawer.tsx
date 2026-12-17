import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Platform, View, BackHandler, findNodeHandle} from 'react-native';
import Text from './ui/Text';
// The gesture handler ScrollView lets a held row take over from scrolling.
import {ScrollView} from 'react-native-gesture-handler';
import React, {useEffect} from 'react';
import useContentStore from '../lib/zustand/contentStore';
import AppIcon from './ui/AppIcon';
import {useM3Colors} from '../theme/M3PaletteContext';
import {isTV} from '../lib/tv';
import {TVFocusable, TVFocusGuide} from './tv';
import {useTVFocusBorderColor} from '../lib/tv/useTVFocusBorderColor';
import ProviderIcon from './ProviderIcon';
import ProviderAdultBadge from './ProviderAdultBadge';
import {useBrowsingProvider, useVisibleInstalledProviders} from '../lib/hooks/useVisibleProviders';
import ReorderableProviderList from './ReorderableProviderList';
import {useFloatingTabBarInset} from './navigation/FloatingTabBarInsetContext';
import {BlurView} from 'expo-blur';
import {StyleSheet as DrawerStyleSheet} from 'react-native';
import useThemeStore from '../lib/zustand/themeStore';
import useNavigationPreferencesStore from '../lib/zustand/navigationPreferencesStore';
import {isLightHex} from '../theme/seeds';
import {glassMaterial} from '../theme/glassMaterial';

interface ProviderDrawerProps {
  onClose: () => void;
  /** The mobile drawer renders its content while closed. */
  isOpen?: boolean;
  onSelectProvider?: (
    provider: import('../lib/storage/extensionStorage').ProviderExtension,
  ) => void;
}

const ProviderDrawer = ({
  onClose,
  isOpen = true,
  onSelectProvider,
}: ProviderDrawerProps) => {
  const provider = useBrowsingProvider();
  const setProvider = useContentStore(state => state.setProvider);
  const installedProviders = useVisibleInstalledProviders();
  const hasSelectedProvider = installedProviders.some(
    item => item.value === provider.value,
  );
  const colors = useM3Colors();
  const blurSetting = useThemeStore(state => state.blurEnabled);
  const glassIntensity = useThemeStore(state => state.glassIntensity);
  const glassTabBar = useNavigationPreferencesStore(state => state.glassTabBar);
  const primary = colors.primary;
  const insets = useSafeAreaInsets();
  const floatingTabBarInset = useFloatingTabBarInset();
  const focusBorderColor = useTVFocusBorderColor(primary);
  const mountTimeRef = React.useRef<number>(Date.now());
  const closeRef = React.useRef<View>(null);
  const firstProviderRef = React.useRef<View>(null);
  const [closeNode, setCloseNode] = React.useState<number | null>(null);
  const [firstProviderNode, setFirstProviderNode] = React.useState<number | null>(null);

  const handleClose = React.useCallback(() => {
    if (Date.now() - mountTimeRef.current < 350) return;
    onClose();
  }, [onClose]);

  const handleSelectProvider = React.useCallback(
    (item: any) => {
      if (Date.now() - mountTimeRef.current < 350) return;
      if (onSelectProvider) onSelectProvider(item);
      else {
        setProvider(item);
        onClose();
      }
    },
    [setProvider, onClose, onSelectProvider],
  );

  useEffect(() => {
    // A closed drawer must not swallow back presses for the whole app.
    if (!isOpen) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleClose();
      return true;
    });
    return () => sub.remove();
  }, [handleClose, isOpen]);

  // This drawer is inside the Android screen capture tree and has no safe
  // independent target there. Use the lightweight material instead.
  const material = glassMaterial(
    glassIntensity,
    !isLightHex(colors.background),
    isOpen && Platform.OS === 'ios' && !isTV && glassTabBar &&
      blurSetting && !isLightHex(colors.background),
  );
  const drawerBlur = material.blur > 0;
  return (
    <TVFocusGuide
      trapFocusLeft={true}
      trapFocusRight={true}
      trapFocusUp={true}
      trapFocusDown={true}
      style={{
        flex: 1,
        backgroundColor: drawerBlur
          ? 'transparent'
          : glassTabBar && material.enabled && !isTV
            ? material.top
            : colors.surfaceContainerLow,
      }}>
      {drawerBlur ? (
        <BlurView
          pointerEvents="none"
          style={DrawerStyleSheet.absoluteFill}
          tint="systemChromeMaterialDark"
          intensity={material.blur}
        />
      ) : null}
      {drawerBlur ? (
        <View pointerEvents="none" style={[DrawerStyleSheet.absoluteFill, {backgroundColor: material.top}]} />
      ) : null}
      <View
        style={{
          borderBottomColor: colors.outlineVariant,
          borderBottomWidth: 1,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingBottom: 16,
          paddingHorizontal: 16,
          paddingTop: isTV ? 28 : insets.top + 12,
        }}>
        <View>
          <Text
            accessibilityRole="header" role="headlineSmallEmphasized"
            style={{color: colors.onSurface}}>
            Select Provider
          </Text>
          <Text
            className="mt-1 text-sm"
            style={{color: colors.onSurfaceVariant}}>
            Content source
          </Text>
        </View>
        {isTV ? (
          <TVFocusable
            ref={closeRef}
            onLayout={() => setCloseNode(findNodeHandle(closeRef.current))}
            nextFocusDown={firstProviderNode}
            accessibilityRole="button"
            accessibilityLabel="Close drawer"
            hasTVPreferredFocus={false}
            onPress={handleClose}
            borderRadius={20}
            focusScale={1.1}
            focusBorderColor={focusBorderColor}
            style={{
              alignItems: 'center',
              backgroundColor: colors.surfaceContainerHigh,
              borderRadius: 20,
              height: 40,
              justifyContent: 'center',
              width: 40,
            }}>
            <AppIcon name="close" size={24} color={colors.onSurface} />
          </TVFocusable>
        ) : null}
      </View>

      <TVFocusGuide
        autoFocus={true}
        trapFocusLeft={true}
        trapFocusRight={true}
        trapFocusUp={false}
        trapFocusDown={true}
        style={{flex: 1}}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          className="flex-1 px-2"
          contentContainerStyle={{paddingBottom: Math.max(64, floatingTabBarInset)}}>
          {/* TV keeps a plain list: rows are picked with the remote. */}
          {isTV &&
            installedProviders.map((item, index) => {
              const isSelected = provider.value === item.value;
              // One preferred item only: the selected provider, else the first.
              const isPreferred = hasSelectedProvider
                ? isSelected
                : index === 0;

              return (
                <TVFocusable
                  key={item.value}
                  ref={index === 0 ? firstProviderRef : undefined}
                  onLayout={index === 0 ? () => setFirstProviderNode(findNodeHandle(firstProviderRef.current)) : undefined}
                  nextFocusUp={index === 0 ? closeNode : undefined}
                  hasTVPreferredFocus={isPreferred}
                  onPress={() => handleSelectProvider(item)}
                  borderRadius={12}
                  focusScale={1.03}
                  focusBorderColor={focusBorderColor}
                  style={{
                    alignItems: 'center',
                    backgroundColor: isSelected
                      ? colors.secondaryContainer
                      : colors.surfaceContainer,
                    borderRadius: 12,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    marginVertical: 3,
                    paddingHorizontal: 16,
                    paddingVertical: 13,
                  }}>
                  {({focused}) => (
                    <>
                      <View
                        style={{alignItems: 'center', flexDirection: 'row'}}>
                        <ProviderIcon
                          uri={item.icon}
                          name={item.display_name}
                          size={24}
                          background={colors.surfaceContainerHigh}
                          color={
                            focused || isSelected
                              ? colors.onSecondaryContainer
                              : colors.onSurfaceVariant
                          }
                        />
                        <Text
                          style={{
                            color:
                              focused || isSelected
                                ? colors.onSecondaryContainer
                                : colors.onSurface,
                            fontSize: 16,
                            fontWeight: focused || isSelected ? '700' : '500',
                            marginLeft: 10,
                          }}>
                          {item.display_name}
                        </Text>
                        {item.adult === true && <ProviderAdultBadge />}
                      </View>
                      {isSelected && (
                        <AppIcon name="check" size={22} color={primary} />
                      )}
                    </>
                  )}
                </TVFocusable>
              );
            })}
          {!isTV && (
            <ReorderableProviderList
              providers={installedProviders}
              selectedValue={provider.value}
              primary={primary}
              onSelect={handleSelectProvider}
            />
          )}
        </ScrollView>
      </TVFocusGuide>
    </TVFocusGuide>
  );
};

export default ProviderDrawer;
