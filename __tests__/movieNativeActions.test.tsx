import React from 'react';
import {Platform} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import {Button, Image} from '@expo/ui/swift-ui';
import {requireOptionalNativeModule} from 'expo-modules-core';
import {AppMotionContext} from '../src/lib/hooks/AppMotionContext';
import {MovieLibraryAction, MoviePrimaryAction} from '../src/screens/home/components/MovieHeroActions.ios';

jest.mock('@expo/ui/swift-ui', () => ({
  Host: 'NativeSwiftUIHost', Button: 'NativeSwiftUIButton',
  HStack: 'NativeSwiftUIStack', Image: 'NativeSFSymbol', Text: 'NativeSwiftUIText',
}));
jest.mock('@expo/ui/swift-ui/modifiers', () => {
  const modifier = (name: string) => (...args: unknown[]) => ({name, args});
  return {
    accessibilityHidden: modifier('accessibilityHidden'),
    accessibilityIdentifier: modifier('accessibilityIdentifier'),
    accessibilityLabel: modifier('accessibilityLabel'),
    accessibilityValue: modifier('accessibilityValue'),
    buttonBorderShape: modifier('buttonBorderShape'),
    buttonStyle: modifier('buttonStyle'),
    contentShape: modifier('contentShape'),
    controlSize: modifier('controlSize'),
    font: modifier('font'),
    foregroundStyle: modifier('foregroundStyle'),
    frame: modifier('frame'),
    shapes: {capsule: () => ({shape: 'capsule'}), circle: () => ({shape: 'circle'})},
    tint: modifier('tint'),
  };
});
jest.mock('react-native-linear-gradient', () => 'Gradient');
jest.mock('../src/components/ui/CinemaGlassButton', () => 'GlassButton');
jest.mock('../src/components/Skeleton', () => 'Skeleton');

const mockNative = jest.mocked(requireOptionalNativeModule);
const buttonStyle = (node: renderer.ReactTestInstance) =>
  node.props.modifiers.find((modifier: {name: string}) => modifier.name === 'buttonStyle').args[0];

let tree: renderer.ReactTestRenderer;
let version: jest.SpiedGetter<typeof Platform.Version>;

beforeEach(() => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(false);
  version = jest.spyOn(Platform, 'Version', 'get').mockReturnValue('26.1');
  mockNative.mockImplementation(name => name === 'ExpoUI' ? {} as never : null);
});
afterEach(() => {
  act(() => tree?.unmount());
  jest.restoreAllMocks();
  mockNative.mockReturnValue(null);
});

it('uses native SwiftUI styles, button labels, filled hit shapes and persistent saved semantics', () => {
  const play = jest.fn();
  const chooseLibrary = jest.fn();
  const ui = (saved: boolean, expanded: boolean, label = 'Play') => (
    <>
      <MoviePrimaryAction label={label} onPress={play} />
      <MovieLibraryAction saved={saved} expanded={expanded} onPress={chooseLibrary} />
    </>
  );
  act(() => {tree = renderer.create(ui(false, false));});
  const [primary, save] = tree.root.findAllByType(Button);
  expect(buttonStyle(primary)).toBe('glassProminent');
  expect(primary.props.modifiers).toContainEqual({name: 'accessibilityLabel', args: ['Play']});
  expect(primary.findByType('NativeSwiftUIStack' as any).props.modifiers).toEqual([
    {name: 'frame', args: [{minWidth: 137, minHeight: 44}]},
    {name: 'contentShape', args: [{shape: 'capsule'}]},
  ]);
  expect(buttonStyle(save)).toBe('glass');
  expect(save.props.modifiers).toContainEqual({name: 'accessibilityLabel', args: ['Save to library']});
  expect(save.props.modifiers).toContainEqual({name: 'accessibilityValue', args: ['Collapsed']});
  expect(save.findByType(Image).props.systemName).toBe('plus');
  expect(save.findByType(Image).props.modifiers).toContainEqual({name: 'frame', args: [{width: 44, height: 44}]});
  act(() => {primary.props.onPress(); save.props.onPress();});
  expect(play).toHaveBeenCalledTimes(1);
  expect(chooseLibrary).toHaveBeenCalledTimes(1);

  act(() => tree.update(ui(true, true, 'Choose source')));
  const [source, saved] = tree.root.findAllByType(Button);
  expect(source.props.modifiers).toContainEqual({name: 'accessibilityLabel', args: ['Choose source']});
  expect(source.findByType(Image).props.systemName).toBe('chevron.down');
  expect(saved.props.modifiers).toContainEqual({name: 'accessibilityLabel', args: ['Saved to library. Edit collections']});
  expect(saved.props.modifiers).toContainEqual({name: 'accessibilityValue', args: ['Expanded']});
  expect(saved.findByType(Image).props).toMatchObject({systemName: 'checkmark', color: '#50E787'});
});

it.each([
  ['an older iOS runtime', '25.3', false],
  ['the Reduce Motion preference', '26.1', true],
])('uses native bordered styles with %s', (_case, osVersion, reducedMotion) => {
  version.mockReturnValue(osVersion);
  act(() => {
    tree = renderer.create(
      <AppMotionContext.Provider value={reducedMotion}>
        <MoviePrimaryAction label="Play" onPress={() => undefined} />
        <MovieLibraryAction saved={false} expanded={false} onPress={() => undefined} />
      </AppMotionContext.Provider>,
    );
  });
  expect(tree.root.findAllByType(Button).map(buttonStyle)).toEqual(['borderedProminent', 'bordered']);
});

it.each([
  ['native module absent', false, false],
  ['TV', true, true],
])('retains the existing controls when %s', (_case, native, tv) => {
  mockNative.mockReturnValue(native ? {} as never : null);
  jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(tv);
  const play = jest.fn();
  act(() => {
    tree = renderer.create(
      <>
        <MoviePrimaryAction label="Play" onPress={play} />
        <MovieLibraryAction saved={true} expanded={true} onPress={() => undefined} />
      </>,
    );
  });
  expect(tree.root.findAllByType(Button)).toHaveLength(0);
  const primary = tree.root.findAll(node =>
    node.props?.testID === 'movie-hero-primary' && typeof node.props.onPress === 'function'
  ).at(-1)!;
  expect(primary.props.accessibilityLabel).toBe('Play');
  act(() => primary.props.onPress());
  expect(play).toHaveBeenCalledTimes(1);
  expect(tree.root.findByType('GlassButton' as any).props).toMatchObject({
    accessibilityLabel: 'Saved to library. Edit collections',
    accessibilityState: {expanded: true},
  });
});
