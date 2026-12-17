import React from 'react';
import {
  AppState,
  Platform,
  StyleSheet,
  UIManager,
  View,
  type AppStateStatus,
} from 'react-native';
import {NavigationContext} from '@react-navigation/native';
import renderer, {act} from 'react-test-renderer';
import StateAccentMotion from '../src/components/motion/StateAccentMotion';
import {AppMotionContext} from '../src/lib/hooks/useAppReducedMotion';

jest.mock('@react-navigation/native', () => ({
  NavigationContext: require('react').createContext(undefined),
}));

jest.mock('react-native-reanimated', () => ({useReducedMotion: () => false}));

jest.mock('lottie-react-native', () => ({
  __esModule: true,
  default: 'NativeTestLottie',
}));

type Props = React.ComponentProps<typeof StateAccentMotion>;
type Nav = NonNullable<React.ContextType<typeof NavigationContext>>;

function view(
  accent: Props['accent'] = 'onboarding',
  reduce = false,
  nav?: Nav,
  options: Pick<Props, 'compact' | 'enabled'> = {},
) {
  return (
    <NavigationContext.Provider value={nav}>
      <AppMotionContext.Provider value={reduce}>
        <StateAccentMotion
          accent={accent}
          size={48}
          color="#A7B7E0"
          {...options}>
          <View testID="static-state-icon" />
        </StateAccentMotion>
      </AppMotionContext.Provider>
    </NavigationContext.Provider>
  );
}

const lotties = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAll(node => String(node.type) === 'NativeTestLottie');
const staticIcons = (tree: renderer.ReactTestRenderer) =>
  tree.root.findAll(
    node => node.type === 'View' && node.props.testID === 'static-state-icon',
  );

describe('StateAccentMotion', () => {
  let tree: renderer.ReactTestRenderer | undefined;
  let viewManager: jest.SpyInstance;
  let activity: (state: AppStateStatus) => void;
  let onFocus: () => void;
  let onBlur: () => void;
  let focused: boolean;
  let nav: Nav;
  let originalAppState: AppStateStatus;
  let originalIsTV: PropertyDescriptor | undefined;
  const removeActivity = jest.fn();
  const removeFocus = jest.fn();
  const removeBlur = jest.fn();

  beforeEach(() => {
    jest
      .spyOn(require('react-native'), 'useWindowDimensions', 'get')
      .mockReturnValue(() => ({
        width: 390,
        height: 844,
        fontScale: 1,
        scale: 3,
      }));
    focused = true;
    originalAppState = AppState.currentState;
    AppState.currentState = 'active';
    originalIsTV = Object.getOwnPropertyDescriptor(Platform, 'isTV');
    Object.defineProperty(Platform, 'isTV', {value: false, configurable: true});
    viewManager = jest
      .spyOn(UIManager, 'hasViewManagerConfig')
      .mockReturnValue(true);
    jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((_type, listener) => {
        activity = listener;
        return {remove: removeActivity};
      });
    nav = {
      isFocused: () => focused,
      addListener: (event: string, listener: () => void) => {
        if (event === 'focus') {
          onFocus = listener;
          return removeFocus;
        }
        onBlur = listener;
        return removeBlur;
      },
    } as unknown as Nav;
  });

  afterEach(() => {
    if (tree) act(() => tree!.unmount());
    tree = undefined;
    AppState.currentState = originalAppState;
    if (originalIsTV) Object.defineProperty(Platform, 'isTV', originalIsTV);
    else Reflect.deleteProperty(Platform, 'isTV');
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it.each(['onboarding', 'search', 'library', 'downloads'] as const)(
    'plays a local, bounded %s composition once with the icon retained',
    accent => {
      act(() => {
        tree = renderer.create(view(accent, false, nav));
      });
      const animation = lotties(tree!)[0];
      expect(animation.props.source).toMatchObject({
        fr: 30,
        ip: 0,
        op: 42,
        w: 120,
        h: 120,
        assets: [],
      });
      expect(animation.props.source.layers).toHaveLength(4);
      expect(JSON.stringify(animation.props.source).length).toBeLessThan(6000);
      expect(animation.props.loop).toBe(false);
      expect(animation.props.autoPlay).toBe(true);
      expect(animation.props.colorFilters).toEqual([
        {keypath: '**.Ink', color: '#A7B7E0'},
      ]);
      expect(staticIcons(tree!)).toHaveLength(1);

      act(() => animation.props.onAnimationFinish(false));
      expect(lotties(tree!)).toHaveLength(0);
      expect(staticIcons(tree!)).toHaveLength(1);
      expect(removeActivity).toHaveBeenCalledTimes(1);
      expect(removeFocus).toHaveBeenCalledTimes(1);
      expect(removeBlur).toHaveBeenCalledTimes(1);
    },
  );

  it('interrupts the animation when backgrounded and does not replay on resume', () => {
    act(() => {
      tree = renderer.create(view('search', false, nav));
    });
    expect(lotties(tree!)).toHaveLength(1);
    act(() => activity('background'));
    expect(lotties(tree!)).toHaveLength(0);
    act(() => activity('active'));
    expect(lotties(tree!)).toHaveLength(0);
  });

  it('waits while unfocused and retires on navigation blur', () => {
    focused = false;
    act(() => {
      tree = renderer.create(view('library', false, nav));
    });
    expect(lotties(tree!)).toHaveLength(0);
    act(() => onFocus());
    expect(lotties(tree!)).toHaveLength(1);
    act(() => onBlur());
    expect(lotties(tree!)).toHaveLength(0);
    act(() => onFocus());
    expect(lotties(tree!)).toHaveLength(0);
  });

  it('reacts to Reduce Motion changing while an accent is running', () => {
    act(() => {
      tree = renderer.create(view('downloads', false, nav));
    });
    expect(lotties(tree!)).toHaveLength(1);
    act(() => tree!.update(view('downloads', true, nav)));
    expect(lotties(tree!)).toHaveLength(0);
    act(() => tree!.update(view('downloads', false, nav)));
    expect(lotties(tree!)).toHaveLength(0);
  });

  it('keeps the static Hugeicon when the native view is not in this binary', () => {
    viewManager.mockReturnValue(false);
    act(() => {
      tree = renderer.create(view('onboarding', false, nav));
    });
    expect(viewManager).toHaveBeenCalledWith('LottieAnimationView');
    expect(lotties(tree!)).toHaveLength(0);
    expect(staticIcons(tree!)).toHaveLength(1);
  });

  it('keeps the icon if the Fabric registry is temporarily unavailable', () => {
    viewManager.mockImplementation(() => {
      throw new Error('Native registry is not registered');
    });
    act(() => {
      tree = renderer.create(view('onboarding', false, nav));
    });
    expect(lotties(tree!)).toHaveLength(0);
    expect(staticIcons(tree!)).toHaveLength(1);
  });

  it('reserves a centered, clipped stage to keep effects away from actions', () => {
    act(() => {
      tree = renderer.create(view('onboarding', false, nav));
    });
    const stage = () =>
      tree!.root.findAllByProps({testID: 'state-accent-stage'})[0];
    expect(StyleSheet.flatten(stage().props.style)).toMatchObject({
      width: 116,
      height: 116,
      alignItems: 'center',
      alignSelf: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    });
    act(() => tree!.update(view('onboarding', false, nav, {compact: true})));
    expect(StyleSheet.flatten(stage().props.style)).toMatchObject({
      width: 68,
      height: 68,
    });
  });

  it('retires an in-flight Search accent while the input is being edited', () => {
    act(() => {
      tree = renderer.create(view('search', false, nav));
    });
    expect(lotties(tree!)).toHaveLength(1);
    act(() =>
      tree!.update(
        view('search', false, nav, {
          enabled: false,
          compact: true,
        }),
      ),
    );
    expect(lotties(tree!)).toHaveLength(0);
    expect(staticIcons(tree!)).toHaveLength(1);
    act(() => tree!.update(view('search', false, nav)));
    expect(lotties(tree!)).toHaveLength(0);
  });

  it('keeps TV static without requesting the Lottie view', () => {
    Object.defineProperty(Platform, 'isTV', {value: true, configurable: true});
    act(() => {
      tree = renderer.create(view('downloads', false, nav));
    });
    expect(viewManager).not.toHaveBeenCalled();
    expect(lotties(tree!)).toHaveLength(0);
    expect(staticIcons(tree!)).toHaveLength(1);
  });

  it('stays static without a navigator or while Reduce Motion is already on', () => {
    act(() => {
      tree = renderer.create(view('search'));
    });
    expect(lotties(tree!)).toHaveLength(0);
    act(() => tree!.update(view('search', true, nav)));
    expect(lotties(tree!)).toHaveLength(0);
    expect(staticIcons(tree!)).toHaveLength(1);
  });
});
