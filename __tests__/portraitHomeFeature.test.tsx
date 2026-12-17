import React from 'react';
import {Image, Pressable, StyleSheet} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import PortraitHomeFeature, {realHomeFeatureMetadata} from '../src/components/PortraitHomeFeature';

jest.mock('../src/components/ui/CinemaGlassButton', () => 'GlassButton');
jest.mock('../src/components/ui/AppIcon', () => 'AppIcon');

const props = {
  title: 'Night Passage', logo: 'https://example.invalid/title.png',
  mediaType: 'movie', genres: ['Drama', 'Mystery'], width: 393, heroHeight: 652, saved: false,
};

it('uses actual artwork, metadata and accessible existing actions in the measured portrait block', () => {
  const open = jest.fn(), save = jest.fn();
  let tree!: renderer.ReactTestRenderer;
  act(() => {tree = renderer.create(<PortraitHomeFeature {...props} onOpen={open} onSave={save} />);});
  const logo = tree.root.findAllByType(Image).find(el => el.props.testID === 'portrait-home-title-artwork')!;
  expect(StyleSheet.flatten(logo.props.style)).toMatchObject({opacity: 0, height: 68});
  expect(tree.root.findAllByProps({accessibilityLabel: 'Night Passage'}).length).toBeGreaterThan(0);
  act(() => logo.props.onLoad());
  expect(StyleSheet.flatten(logo.props.style).opacity).toBe(1);
  expect(tree.root.findAll(node => node.props.children === 'Movie · Drama · Mystery').length).toBeGreaterThan(0);
  const openButton = tree.root.findAllByProps({testID: 'portrait-home-watch-options'}).find(el => typeof el.props.onPress === 'function')!;
  expect(openButton.props.accessibilityLabel).toBe('Watch options');
  act(() => openButton.props.onPress());
  const saveButton = tree.root.findByType('GlassButton' as any);
  expect(saveButton.props.accessibilityState).toEqual({selected: false});
  act(() => saveButton.props.onPress());
  expect(open).toHaveBeenCalledTimes(1);
  expect(save).toHaveBeenCalledTimes(1);
  act(() => tree.unmount());
});

it('keeps the title on logo failure and never invents a category or an unavailable action', () => {
  expect(realHomeFeatureMetadata('unknown', ['Mystery', 'Mystery'])).toBe('Mystery');
  expect(realHomeFeatureMetadata(undefined, [])).toBe('');
  expect(realHomeFeatureMetadata(123 as any, {type: 'Drama'} as any)).toBe('');
  expect(realHomeFeatureMetadata('series', [false, 'Drama', {}] as any)).toBe('TV Show · Drama');
  let tree!: renderer.ReactTestRenderer;
  act(() => {tree = renderer.create(<PortraitHomeFeature {...props} />);});
  const logo = tree.root.findAllByType(Image).find(el => el.props.testID === 'portrait-home-title-artwork')!;
  act(() => logo.props.onError());
  expect(tree.root.findAllByType(Image)).toHaveLength(0);
  expect(tree.root.findAll(node => node.props.children === 'Night Passage').length).toBeGreaterThan(0);
  expect(tree.root.findAllByType(Pressable)).toHaveLength(0);
  expect(tree.root.findAllByType('GlassButton' as any)).toHaveLength(0);
  act(() => tree.unmount());
});


it('retains the green saved check but still delegates a press to the real chooser handler', () => {
  const save = jest.fn();
  let tree!: renderer.ReactTestRenderer;
  act(() => {tree = renderer.create(<PortraitHomeFeature {...props} saved onSave={save} />);});
  const button = tree.root.findByType('GlassButton' as any);
  expect(button.props.accessibilityLabel).toBe('Saved to Library');
  expect(button.props.accessibilityState).toEqual({selected: true});
  expect(button.findByType('AppIcon' as any).props).toMatchObject({name: 'check', color: '#79E7A4'});
  act(() => button.props.onPress());
  expect(save).toHaveBeenCalledTimes(1);
  act(() => tree.unmount());
});
