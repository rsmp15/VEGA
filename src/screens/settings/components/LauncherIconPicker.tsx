import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React, {useRef, useState} from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {TVFocusable} from '../../../components/tv';
import {SettingsSearchAnchor} from '../../../components/ui/SettingsSearchTarget';
import AppText from '../../../components/ui/Text';
import {rippleColor} from '../../../components/ui/rippleColor';
import {setLauncherIcon, type LauncherIcon} from '../../../lib/launcherIcon';
import {settingsStorage} from '../../../lib/storage';
import {isTV} from '../../../lib/tv';
import {Toast} from '../../../platform/feedback';
import {useM3Colors} from '../../../theme/M3PaletteContext';
import {isLightHex} from '../../../theme/seeds';

const TILE_GAP = 8;
const VEGA_LAUNCHER_MARK = require('../../../../assets/launcher-icon-preview.png');
const ICONS = [
  {id: 'white', label: 'White', color: '#FFFFFF'},
  {id: 'tomato', label: 'Tomato', color: '#FF6347'},
  {id: 'gray', label: 'Gray', color: '#9E9E9E'},
  {id: 'blue', label: 'Blue', color: '#2196F3'},
  {id: 'lavender', label: 'Lavender', color: '#B2A4D4'},
] as const satisfies ReadonlyArray<{
  id: LauncherIcon;
  label: string;
  color: string;
}>;

export default function LauncherIconPicker({
  onSelectionFeedback,
}: {
  onSelectionFeedback: () => void;
}) {
  const colors = useM3Colors();
  const isLight = isLightHex(colors.background);
  const [selected, setSelected] = useState(() =>
    settingsStorage.getLauncherIcon(),
  );
  const [pending, setPending] = useState<LauncherIcon | null>(null);
  const inFlight = useRef(false);
  const {fontScale} = useWindowDimensions();
  const [availableWidth, setAvailableWidth] = useState(0);
  const compact = availableWidth > 0 && availableWidth < 218;
  const mobileColumns =
    fontScale > 1.3 || compact ? 2 : availableWidth >= 440 ? 5 : 3;
  const columns = isTV ? 5 : mobileColumns;
  const rows = Array.from(
    {length: Math.ceil(ICONS.length / columns)},
    (_, index) => ICONS.slice(index * columns, (index + 1) * columns),
  );
  const initialTileWidth =
    columns === 2 ? '46%' : columns === 5 ? '17%' : '30%';
  const tileWidth = availableWidth
    ? Math.floor((availableWidth - TILE_GAP * (columns - 1)) / columns)
    : undefined;

  const panelTint = isLight
    ? ['#FFFFFFCC', '#FFFFFF24']
    : ['#FFFFFF18', '#FFFFFF04'];
  const tileTint = isLight
    ? ['#FFFFFFF2', '#FFFFFF68']
    : ['#FFFFFF1A', '#FFFFFF06'];

  async function select(icon: LauncherIcon) {
    if (inFlight.current || icon === selected) {
      return;
    }

    inFlight.current = true;
    setPending(icon);
    try {
      onSelectionFeedback();
      await setLauncherIcon(icon);
      settingsStorage.setLauncherIcon(icon);
      setSelected(icon);
    } catch {
      Toast.show('Could not change the launcher icon', Toast.LONG);
    } finally {
      inFlight.current = false;
      setPending(null);
    }
  }

  return (
    <View style={styles.section}>
      <LinearGradient
        colors={panelTint}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={[styles.panel, {borderColor: colors.outlineVariant}]}>
        <SettingsSearchAnchor label="Launcher icon">
          <AppText
            role="bodyLargeEmphasized"
            accessibilityRole="header"
            style={{color: colors.onSurface}}>
            Launcher icon
          </AppText>
        </SettingsSearchAnchor>
        <AppText
          role="bodySmall"
          style={[styles.description, {color: colors.onSurfaceVariant}]}>
          {isTV
            ? 'Choose the icon color shown on your home screen. It applies after you leave Vega.'
            : 'Choose how Vega looks on your home screen.'}
        </AppText>
        <View
          testID="launcher-icon-grid"
          onLayout={({nativeEvent}) =>
            setAvailableWidth(Math.floor(nativeEvent.layout.width))
          }
          style={styles.grid}>
          {rows.map(row => (
            <View key={row[0].id} style={styles.row}>
              {row.map(icon => {
                const isSelected = selected === icon.id;
                const isPending = pending === icon.id;
                const tileStyle: ViewStyle[] = [
                  styles.tile,
                  {
                    width: tileWidth ?? initialTileWidth,
                    borderColor: isSelected
                      ? colors.primary
                      : colors.outlineVariant,
                    backgroundColor: isSelected
                      ? colors.secondaryContainer
                      : 'transparent',
                  },
                ];
                const tileContent = (
                  <LinearGradient colors={tileTint} style={styles.tileContent}>
                    <View style={styles.preview}>
                      <LinearGradient
                        colors={['#25252D', '#040406']}
                        style={StyleSheet.absoluteFill}
                      />
                      <Image
                        source={VEGA_LAUNCHER_MARK}
                        accessible={false}
                        style={[styles.mark, {tintColor: icon.color}]}
                      />
                    </View>
                    {isSelected || isPending ? (
                      <View
                        accessible={false}
                        style={[
                          styles.status,
                          {backgroundColor: colors.primary},
                        ]}>
                        <MaterialCommunityIcons
                          name={isPending ? 'dots-horizontal' : 'check'}
                          size={13}
                          color={colors.onPrimary}
                        />
                      </View>
                    ) : null}
                    <AppText
                      role="labelSmallEmphasized"
                      style={[
                        styles.label,
                        {
                          color: isSelected
                            ? colors.onSecondaryContainer
                            : colors.onSurface,
                        },
                      ]}>
                      {icon.label}
                    </AppText>
                  </LinearGradient>
                );
                const accessibility = {
                  testID: `launcher-icon-${icon.id}`,
                  accessibilityRole: 'button' as const,
                  accessibilityLabel: `${icon.label} launcher icon`,
                  accessibilityState: {
                    selected: isSelected,
                    busy: isPending,
                    disabled: pending !== null,
                  },
                  disabled: pending !== null,
                  onPress: () => select(icon.id),
                };

                return isTV ? (
                  <TVFocusable
                    key={icon.id}
                    {...accessibility}
                    style={tileStyle}
                    borderRadius={16}
                    focusScale={1.05}>
                    {tileContent}
                  </TVFocusable>
                ) : (
                  <Pressable
                    key={icon.id}
                    {...accessibility}
                    style={[...tileStyle, styles.clip]}
                    android_ripple={{
                      color: rippleColor(colors.onSurface),
                      foreground: true,
                    }}>
                    {tileContent}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {padding: 16},
  panel: {borderRadius: 22, borderWidth: 1, padding: 12},
  description: {marginTop: 4},
  grid: {gap: TILE_GAP, marginTop: 12},
  row: {flexDirection: 'row', gap: TILE_GAP},
  tile: {borderRadius: 16, borderWidth: 1, minHeight: 80},
  tileContent: {
    flexGrow: 1,
    borderRadius: 15,
    paddingHorizontal: 3,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clip: {overflow: 'hidden'},
  preview: {
    width: 45,
    height: 45,
    borderWidth: 1,
    borderColor: '#FFFFFF32',
    borderRadius: 13,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: {width: 57, height: 57},
  status: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 19,
    height: 19,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {marginTop: 5, textAlign: 'center'},
});
