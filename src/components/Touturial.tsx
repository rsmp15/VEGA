import {View, UIManager, findNodeHandle} from 'react-native';
import Text from './ui/Text';
import {useAppReducedMotion} from '../lib/hooks/useAppReducedMotion';
import React from 'react';
import {useState} from 'react';
import useContentStore from '../lib/zustand/contentStore';
import Animated, {FadeInRight} from 'react-native-reanimated';
import {
  NavigationProp,
  useFocusEffect,
  useNavigation,
} from '@react-navigation/native';
import AppIcon from './ui/AppIcon';
import StateAccentMotion from './motion/StateAccentMotion';
import {settingsStorage} from '../lib/storage';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {RootStackParamList} from '../App';
import {useM3Colors} from '../theme/M3PaletteContext';
import * as DocumentPicker from 'expo-document-picker';
import {TVFocusable} from './tv';
import {isTV} from '../lib/tv/constants';

type TutorialActionButtonProps = {
  label: string;
  icon: React.ComponentProps<typeof AppIcon>['name'];
  onPress: () => void;
  primary?: boolean;
  buttonRef?: React.RefObject<View | null>;
  hasTVPreferredFocus?: boolean;
  focusBorderColor?: string;
  marginTop?: number;
};

const TutorialActionButton = ({
  label,
  icon,
  onPress,
  primary = false,
  buttonRef,
  hasTVPreferredFocus = false,
  focusBorderColor,
  marginTop = 0,
}: TutorialActionButtonProps) => {
  const colors = useM3Colors();
  const backgroundColor = primary
    ? colors.primary
    : colors.secondaryContainer;
  const foregroundColor = primary
    ? colors.onPrimary
    : colors.onSecondaryContainer;

  return (
    <TVFocusable
      ref={buttonRef}
      onPress={onPress}
      hasTVPreferredFocus={hasTVPreferredFocus}
      accessibilityLabel={label}
      accessibilityRole="button"
      borderRadius={12}
      focusBorderColor={focusBorderColor}
      style={{width: '100%', marginTop}}>
      <View
        className="min-h-12 px-4 py-3 rounded-xl w-full flex-row items-center justify-center"
        style={
          primary
            ? {backgroundColor}
            : {
                backgroundColor,
                borderColor: colors.outline,
                borderWidth: 1,
              }
        }>
        <AppIcon
          name={icon}
          size={20}
          color={foregroundColor}
        />
        <Text
          style={{
            color: foregroundColor,
            fontSize: 16,
            flexShrink: 1,
            textAlign: 'center',
            fontWeight: '600',
            marginLeft: 8,
          }}>
          {label}
        </Text>
      </View>
    </TVFocusable>
  );
};

const triggerClickHaptic = () => {
  if (settingsStorage.isHapticFeedbackEnabled()) {
    ReactNativeHapticFeedback.trigger('effectClick', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
  }
};

const Tutorial = () => {
  const reducedMotion = useAppReducedMotion();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const colors = useM3Colors();
  const {provider: currentProvider, installedProviders} = useContentStore(
    state => state,
  );
  const hasNoProvider =
    !currentProvider ||
    !currentProvider.value ||
    !installedProviders ||
    installedProviders.length === 0;
  const [showTutorial, setShowTutorial] = useState<boolean>(hasNoProvider);
  const installButtonRef = React.useRef<View>(null);

  // A fresh TV install can leave native focus on the full-screen React root.
  // Request focus after the tutorial button has mounted so the first D-pad
  // press starts from a real control.
  useFocusEffect(
    React.useCallback(() => {
      if (!isTV || !showTutorial) return;
      const timer = setTimeout(() => {
        const handle = findNodeHandle(installButtonRef.current);
        if (handle) {
          UIManager.dispatchViewManagerCommand(handle, 'requestTVFocus', []);
        }
      }, 450);
      return () => clearTimeout(timer);
    }, [showTutorial]),
  );

  // Handle default provider setup
  React.useEffect(() => {
    if (
      !currentProvider ||
      !currentProvider.value ||
      !installedProviders ||
      installedProviders.length === 0
    ) {
      setShowTutorial(true);
    } else {
      setShowTutorial(false);
    }
  }, [installedProviders, currentProvider]);

  const navigateToTabScreen = (tab: 'SettingsStack' | 'WatchListStack', screen: string) => {
    triggerClickHaptic();
    const targetNav = navigation.getParent() ?? navigation;
    (targetNav as any).navigate(tab, {
      screen,
      initial: false,
    });
  };

  const handleGoToExtensions = () => {
    navigateToTabScreen('SettingsStack', 'Extensions');
  };

  const handleImportLocalMedia = () => {
    navigateToTabScreen('WatchListStack', 'LocalContent');
  };

  const handlePlayLocalFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: 'video/*',
      multiple: false,
      copyToCacheDirectory: false,
    });

    if (result.canceled || !result.assets?.[0]) {
      return;
    }

    const video = result.assets[0];
    navigation.navigate('Player', {
      linkIndex: 0,
      episodeList: [
        {
          id: video.uri,
          title: video.name || 'Local video',
          link: video.uri,
        },
      ],
      directUrl: video.uri,
      type: 'mp4',
      primaryTitle: video.name || 'Local video',
      poster: {},
    });
  };

  return showTutorial ? (
    <View
      style={{
        flex: 1,
        width: '100%',
        height: '100%',
        backgroundColor: colors.background || '#121212',
        justifyContent: 'center',
        alignItems: 'center',
      }}
      className="z-50">
      <Animated.View
        entering={reducedMotion ? undefined : FadeInRight.duration(240)}
        className="p-5 w-full max-w-sm items-center">
        <StateAccentMotion
          accent="onboarding"
          size={48}
          color={colors.primary}
          style={{marginBottom: 16}}>
          <AppIcon
            name="package-variant-closed"
            size={48}
            color={colors.onSurfaceVariant}
          />
        </StateAccentMotion>
        <Text
          role="headlineMediumEmphasized"
          accessibilityRole="header"
          style={{
            color: colors.onSurface,
            textAlign: 'center',
            marginBottom: 16,
          }}>
          Choose what to watch
        </Text>
        <Text
          style={{
            color: colors.onSurfaceVariant,
            fontSize: 16,
            textAlign: 'center',
            marginBottom: 24,
            lineHeight: 24,
          }}>
          No providers are installed. Add a source to stream, or play a file from this device.
        </Text>
        <TutorialActionButton
          buttonRef={installButtonRef}
          label="Install Cloud Providers"
          icon="download"
          primary
          hasTVPreferredFocus
          focusBorderColor={colors.onPrimary}
          onPress={handleGoToExtensions}
        />
        <TutorialActionButton
          label="Play local file"
          icon="play-circle-outline"
          marginTop={12}
          onPress={handlePlayLocalFile}
        />
        <TutorialActionButton
          label="Import local media"
          icon="folder-play-outline"
          marginTop={12}
          onPress={handleImportLocalMedia}
        />
      </Animated.View>
    </View>
  ) : null;
};

export default Tutorial;
