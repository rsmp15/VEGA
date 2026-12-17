import React from 'react';
import renderer, {act} from 'react-test-renderer';
import DownloadProgressBar from '../src/screens/settings/components/DownloadProgressBar';

jest.mock('../src/theme/M3PaletteContext', () => ({useM3Colors: () => ({})}));

it.each([[0.425, 43], [-0.1, 0], [1.1, 100], [NaN, undefined]])(
  'exposes bounded accessible progress for %s',
  (progress, percent) => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<DownloadProgressBar progress={progress!} color="#fff" />);
    });
    const bar = tree.root.findAllByProps({accessibilityRole: 'progressbar'})[0];
    expect(bar.props.accessibilityValue?.now).toBe(percent);
    act(() => tree.unmount());
  },
);
