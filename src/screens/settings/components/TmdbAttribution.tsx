import React from 'react';
import {Linking, View} from 'react-native';
import {SvgUri} from 'react-native-svg';
import AppText from '../../../components/ui/Text';
import SettingsSection from '../../../components/ui/SettingsSection';
import {TVFocusable} from '../../../components/tv';
import {useM3Colors} from '../../../theme/M3PaletteContext';
import {Toast} from '../../../platform/feedback';

// Unmodified Blue Short mark from TMDB's official approved-logo page.
export const TMDB_APPROVED_MARK =
  'https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg';
export const TMDB_ATTRIBUTION_NOTICE =
  'This product uses the TMDB API but is not endorsed or certified by TMDB.';

export default function TmdbAttribution() {
  const colors = useM3Colors();
  const fallback = <AppText role="labelLargeEmphasized" style={{color: colors.onSurface}}>TMDB</AppText>;
  return (
    <SettingsSection title="Credits">
      <View style={{paddingHorizontal: 16, paddingVertical: 12, gap: 4}}>
        <TVFocusable
          accessibilityLabel="The Movie Database"
          accessibilityRole="link"
          onPress={() => void Linking.openURL('https://www.themoviedb.org').catch(() => Toast.show('Could not open TMDB', Toast.SHORT))}
          borderRadius={8}
          style={{minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start'}}>
          <SvgUri
            uri={TMDB_APPROVED_MARK}
            width={82}
            height={24}
            preserveAspectRatio="xMidYMid meet"
            fallback={fallback}
            onError={() => undefined}
          />
        </TVFocusable>
        <AppText role="bodyMedium" style={{color: colors.onSurfaceVariant}}>
          {TMDB_ATTRIBUTION_NOTICE}
        </AppText>
      </View>
    </SettingsSection>
  );
}
