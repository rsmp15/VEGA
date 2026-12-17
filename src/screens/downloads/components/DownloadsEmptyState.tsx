import AppIcon from '../../../components/ui/AppIcon';
import StateAccentMotion from '../../../components/motion/StateAccentMotion';

import React from 'react';
import {View, findNodeHandle} from 'react-native';
import {TVFocusable} from '../../../components/tv';
import AppText from '../../../components/ui/Text';
import {isTV} from '../../../lib/tv';
import {useTVFocusBorderColor} from '../../../lib/tv/useTVFocusBorderColor';
import useTVNavigationStore from '../../../lib/zustand/tvNavigationStore';
import {useM3Colors} from '../../../theme/M3PaletteContext';

interface DownloadsEmptyStateProps {
  onExplore: () => void;
  exploreButtonRef?: React.RefObject<any>;
  onExploreLayout?: () => void;
  preferredFocus?: boolean;
  centered?: boolean;
}

export const DownloadsEmptyState: React.FC<DownloadsEmptyStateProps> = ({
  onExplore,
  exploreButtonRef,
  onExploreLayout,
  preferredFocus = true,
  centered = false,
}) => {
  const colors = useM3Colors();
  const focusBorderColor = useTVFocusBorderColor();

  return (
    <View
      testID="downloads-empty-state"
      className={centered ? 'items-center justify-center py-5 px-5' : 'items-center justify-center py-12 px-5'}
      style={centered ? {flexGrow: 1} : undefined}>
      <StateAccentMotion
        accent="downloads"
        size={48}
        color={colors.primary}
        compact={!centered}
        enabled={centered}>
        <AppIcon
          name="download-off-outline"
          size={48}
          color={colors.onSurfaceVariant}
        />
      </StateAccentMotion>
      <AppText
        accessibilityRole="header"
        role="titleMediumEmphasized"
        className="mt-4 text-center text-m3-on-surface">
        Your downloaded library is empty
      </AppText>
      <AppText className="mt-2 text-center text-m3-on-surface-variant">
        Download a title to watch it offline.
      </AppText>
      <View className="mt-6">
        <TVFocusable
          ref={exploreButtonRef}
          onLayout={onExploreLayout}
          hasTVPreferredFocus={isTV && preferredFocus}
          accessibilityRole="button"
          accessibilityLabel="Explore Content"
          onPress={onExplore}
          onFocus={() => {
            if (exploreButtonRef?.current) {
              const handle = findNodeHandle(exploreButtonRef.current);
              if (handle) {
                useTVNavigationStore
                  .getState()
                  .setActiveScreenFocusHandle(handle);
              }
            }
          }}
          borderRadius={20}
          focusScale={1.06}
          focusBorderColor={focusBorderColor}
          style={{
            alignItems: 'center',
            backgroundColor: colors.primary,
            borderRadius: 20,
            flexDirection: 'row',
            gap: 8,
            justifyContent: 'center',
            minHeight: 44,
            paddingHorizontal: 20,
            paddingVertical: 10,
          }}>
          <AppIcon name="explore" size={20} color={colors.onPrimary} />
          <AppText
            role="labelLargeEmphasized"
            style={{color: colors.onPrimary, fontWeight: '700'}}>
            Explore Content
          </AppText>
        </TVFocusable>
      </View>
    </View>
  );
};

export default React.memo(DownloadsEmptyState);
