import React, {useContext} from 'react';
import {I18nManager, Pressable, StyleSheet, View, useWindowDimensions} from 'react-native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {SettingsStackParamList} from '../../../App';
import AppIcon, {type AppIconName} from '../../../components/ui/AppIcon';
import AppText from '../../../components/ui/Text';
import {SettingsSearchAnchor} from '../../../components/ui/SettingsSearchTarget';
import {isBlackReferenceCanvas, phoneSettingsGeometry} from '../../../components/ui/phoneReferenceMetrics';
import {settingsType} from '../../../components/ui/settingsTypography';
import {rippleColor} from '../../../components/ui/rippleColor';
import {ThemeBackdropDataContext} from '../../../theme/ThemeBackdropContext';
import {useM3Colors} from '../../../theme/M3PaletteContext';

type Destination =
  | 'DownloadsStack' | 'PlayerSettings' | 'Preferences' | 'Appearance'
  | 'Extensions' | 'FollowedShows' | 'DataManagement' | 'About';

type DestinationRow = {
  route: Destination;
  title: string;
  icon: AppIconName;
};

const destinations: readonly DestinationRow[] = [
  {route: 'DownloadsStack', title: 'Downloads', icon: 'download-circle-outline'},
  {route: 'PlayerSettings', title: 'Player settings', icon: 'play-circle-outline'},
  {route: 'Preferences', title: 'Preferences', icon: 'tune-variant'},
  {route: 'Appearance', title: 'Appearance', icon: 'brush'},
  {route: 'Extensions', title: 'Provider Manager', icon: 'puzzle-outline'},
  {route: 'FollowedShows', title: 'Followed shows', icon: 'bell-outline'},
  {route: 'DataManagement', title: 'Data management', icon: 'hard-drive'},
  {route: 'About', title: 'About & updates', icon: 'information-outline'},
];

export function usePhoneSettingsChrome() {
  const colors = useM3Colors();
  const backdrop = useContext(ThemeBackdropDataContext);
  const neutralDark = isBlackReferenceCanvas(colors.background) && !backdrop.ambientBackdrop && !backdrop.gradientColors;
  return {
    background: colors.background,
    surface: neutralDark ? '#1C1C1E' : colors.surfaceContainer,
    foreground: neutralDark ? '#F3F3F3' : colors.onSurface,
    chevron: neutralDark ? '#8E8E93' : colors.onSurfaceVariant,
    divider: neutralDark ? '#29292B' : colors.outlineVariant,
  };
}

export function PhoneSettingsHeader({
  onHome,
  children,
}: {
  onHome: () => void;
  children: React.ReactNode;
}) {
  const colors = usePhoneSettingsChrome();
  return (
    <View testID="phone-settings-toolbar" style={styles.toolbar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back to Home"
        onPress={onHome}
        hitSlop={3}
        android_ripple={{color: rippleColor(colors.foreground), borderless: true}}
        style={({pressed}) => [
          styles.back, {backgroundColor: colors.surface, opacity: pressed ? 0.72 : 1},
        ]}>
        <AppIcon name={I18nManager.isRTL ? 'chevron-right' : 'chevron-left'}
          color={colors.foreground} size={21} accessible={false} />
      </Pressable>
      <View style={styles.search}>{children}</View>
    </View>
  );
}

type SettingsNavigation = Pick<NativeStackNavigationProp<SettingsStackParamList>, 'navigate'>;

export default function PhoneSettingsDestinations({
  navigation,
  showAboutUpdates,
  followedShowsHint,
}: {
  navigation: SettingsNavigation;
  showAboutUpdates: boolean;
  followedShowsHint?: string;
}) {
  const {width} = useWindowDimensions();
  const geometry = phoneSettingsGeometry(width);
  const colors = usePhoneSettingsChrome();
  return (
    <View
      testID="phone-settings-destination-group"
      style={[styles.group, {borderRadius: geometry.radius, backgroundColor: colors.surface}]}>
      {destinations.map(({route, title, icon}, index) => {
        const label = route === 'About' && !showAboutUpdates ? 'About Vega' : title;
        return (
          <SettingsSearchAnchor key={route} label={label}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityHint={route === 'FollowedShows' ? followedShowsHint : undefined}
              onPress={() => {
                // The nested download stack and the provider manager have no
                // settings payload. The other destinations accept no target.
                if (route === 'DownloadsStack') navigation.navigate('DownloadsStack');
                else if (route === 'Extensions') navigation.navigate('Extensions');
                else navigation.navigate(route);
              }}
              android_ripple={{color: rippleColor(colors.foreground)}}
              style={({pressed}) => [
                styles.row,
                {minHeight: geometry.rowMinHeight, paddingStart: geometry.iconInset, opacity: pressed ? 0.75 : 1},
              ]}>
              <View
                importantForAccessibility="no-hide-descendants"
                accessibilityElementsHidden
                style={[
                  styles.iconSlot,
                  {width: Math.max(22, geometry.textInset - geometry.iconInset)},
                ]}>
                <AppIcon name={icon} color={colors.foreground} size={20} accessible={false} />
              </View>
              <AppText role="bodyLarge" style={[settingsType.rowTitle, styles.label, {color: colors.foreground}]}>
                {label}
              </AppText>
              <AppIcon
                name={I18nManager.isRTL ? 'chevron-left' : 'chevron-right'}
                color={colors.chevron}
                size={17}
                accessible={false}
              />
            </Pressable>
            {index !== destinations.length - 1 ? (
              <View
                pointerEvents="none"
                style={{
                  height: StyleSheet.hairlineWidth,
                  marginStart: geometry.textInset,
                  backgroundColor: colors.divider,
                }}
              />
            ) : null}
          </SettingsSearchAnchor>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: {flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 10},
  back: {width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center'},
  search: {flex: 1, minWidth: 0},
  group: {overflow: 'hidden', marginBottom: 18},
  row: {flexDirection: 'row', alignItems: 'center', paddingEnd: 16, paddingVertical: 7},
  iconSlot: {alignItems: 'flex-start', justifyContent: 'center'},
  label: {flex: 1, marginEnd: 6},
});
