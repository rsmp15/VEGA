import React from 'react';
import renderer, {act} from 'react-test-renderer';
import SearchHistory from '../src/components/search/SearchHistory';

jest.mock('../src/lib/tv/constants', () => ({isTV: false}));
jest.mock('../src/lib/tv/useTVFocusBorderColor', () => ({
  useTVFocusBorderColor: () => '#fff',
}));
jest.mock('../src/theme/M3PaletteContext', () => ({useM3Colors: () => ({})}));
jest.mock('../src/components/ui/Button', () => 'Button');

it('separates removing a recent title from running the search', () => {
  const select = jest.fn();
  const remove = jest.fn();
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <SearchHistory
        history={['Moon', '海の向こう']}
        onSelectSearch={select}
        onRemoveSearch={remove}
        onClearHistory={jest.fn()}
      />,
    );
  });
  const press = (accessibilityLabel: string) =>
    act(() => {
      tree.root.findAllByProps({accessibilityLabel})[0].props.onPress();
    });
  press('Remove Moon from recent searches');
  expect(remove).toHaveBeenCalledWith('Moon');
  expect(select).not.toHaveBeenCalled();
  press('Search 海の向こう from history');
  expect(select).toHaveBeenCalledWith('海の向こう');
  expect(remove).toHaveBeenCalledTimes(1);
  act(() => tree.unmount());
});
