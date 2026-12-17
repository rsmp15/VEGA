import type {NavigationProp, NavigatorScreenParams} from '@react-navigation/native';
import type {SettingsStackParamList} from '../../../App';

type SettingsTabNavigation = NavigationProp<{
  SettingsStack: NavigatorScreenParams<SettingsStackParamList>;
}>;

export function openHomeSettings(parent: Pick<SettingsTabNavigation, 'navigate'> | undefined) {
  parent?.navigate('SettingsStack', {screen: 'Settings', initial: false, pop: true});
}

export type {SettingsTabNavigation};
