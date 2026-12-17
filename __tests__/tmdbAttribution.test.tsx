import React from 'react';
import {Linking} from 'react-native';
import renderer, {act} from 'react-test-renderer';
import TmdbAttribution, {TMDB_APPROVED_MARK, TMDB_ATTRIBUTION_NOTICE} from '../src/screens/settings/components/TmdbAttribution';

jest.mock('react-native-svg', () => ({SvgUri: 'ApprovedLogo'}));
jest.mock('../src/components/tv', () => ({TVFocusable: 'Focusable'}));
jest.mock('../src/components/ui/SettingsSection', () => 'SettingsSection');

it('renders the unchanged approved logo and API notice inside Credits and links to TMDB', () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  let tree!: renderer.ReactTestRenderer;
  try {
    act(() => {tree = renderer.create(<TmdbAttribution />);});
    expect(tree.root.findByType('SettingsSection' as any).props.title).toBe('Credits');
    expect(TMDB_APPROVED_MARK).toMatch(/^https:\/\/www\.themoviedb\.org\/assets\/.+blue_short-.+\.svg$/);
    expect(tree.root.findByType('ApprovedLogo' as any).props).toMatchObject({
      uri: TMDB_APPROVED_MARK, preserveAspectRatio: 'xMidYMid meet',
    });
    expect(tree.root.findAll(node => node.props.children === TMDB_ATTRIBUTION_NOTICE).length).toBeGreaterThan(0);
    act(() => tree.root.findByType('Focusable' as any).props.onPress());
    expect(open).toHaveBeenCalledWith('https://www.themoviedb.org');
  } finally {
    act(() => tree?.unmount()); open.mockRestore();
  }
});
