import React from 'react';
import {Image, View} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import {RemoteMediaCard} from '../src/components/remote-player/RemoteMediaCard';
import AppIcon from '../src/components/ui/AppIcon';

jest.mock('../src/lib/tv', () => ({isTV: false}));
jest.mock('../src/lib/remote/remoteStore', () => ({
  useRemoteStore: (select: (s: unknown) => unknown) =>
    select({servers: [], audioTracks: []}),
}));
jest.mock('../src/theme/M3PaletteContext', () => ({useM3Colors: () => ({})}));

it('keeps the remote title when artwork fails and loads the next poster', () => {
  const measure = jest.spyOn(Image, 'getSize').mockImplementation(jest.fn());
  let tree!: renderer.ReactTestRenderer;
  try {
    act(() => {
      tree = renderer.create(<RemoteMediaCard title="First" poster="one" />);
    });
    const area = tree.root.findAllByType(View).find(node => node.props.onLayout);
    act(() => {
      area!.props.onLayout({nativeEvent: {layout: {width: 260, height: 230}}});
    });
    act(() => { tree.root.findByType(Image).props.onError(); });
    expect(tree.root.findByType(AppIcon).props.name).toBe('movie-open-outline');
    expect(tree.root.findAllByProps({accessibilityRole: 'header'})[0].props.children).toBe('First');
    act(() => {
      tree.update(<RemoteMediaCard title="Second" poster="two" />);
    });
    expect(tree.root.findByType(Image).props.source.uri).toBe('two');
  } finally {
    act(() => tree.unmount());
    measure.mockRestore();
  }
});
