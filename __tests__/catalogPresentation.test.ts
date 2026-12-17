import {
  getCatalogBackdropImages,
  getCatalogLabels,
} from '../src/lib/catalogPresentation';
import type {Post} from '../src/lib/providers/types';

const item: Post = {
  title: 'A Hindi dub',
  link: '/movie',
  image: 'https://art.example/poster',
};

describe('catalog presentation', () => {
  it('only displays explicit metadata and preserves extension-authored badges', () => {
    expect(getCatalogLabels(item)).toEqual({tag: undefined, rating: undefined});
    expect(getCatalogLabels({...item, tag: '  New  Season  '}).tag).toBe(
      'New Season',
    );
    const labelled = {
      ...item,
      tag: 'Recent',
      languages: ['Hindi', 'English', 'HINDI'],
      rating: '8.7 / 10',
    };
    expect(getCatalogLabels(labelled)).toEqual({
      tag: 'Multilingual',
      rating: '8.7',
    });
  });

  it('does not turn non-scores or an unknown zero score into a rating', () => {
    for (const rating of [0, 2026, '87%', '10/100', '', NaN, -1]) {
      const invalid = {...item, rating};
      expect(getCatalogLabels(invalid).rating).toBeUndefined();
    }
  });

  it('caps the artwork strip at three genuine distinct posters', () => {
    const posts = [
      {...item, image: ' '},
      item,
      item,
      {...item, image: 'https://art.example/two'},
      {...item, image: 'https://art.example/three'},
      {...item, image: 'https://art.example/four'},
    ];
    expect(getCatalogBackdropImages(posts)).toEqual([
      item.image,
      'https://art.example/two',
      'https://art.example/three',
    ]);
  });
});
