import React, {useMemo, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import AppText from '../ui/Text';
import AppIcon from '../ui/AppIcon';
import GlassSearchField from './GlassSearchField';
import SearchPosterGrid, {type PreviewStart} from './SearchPosterGrid';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {isLightHex} from '../../theme/seeds';
import {
  BASE_FACETS, MORE_FACETS, collectGridOptions, filterSearchGrid, toSearchGrid,
  type GridFacet, type GridSort, type SearchGridGroup, type SearchGridItem,
} from '../../lib/search/searchGridData';

type Props = {
  groups: SearchGridGroup[]; editQuery: string; setEditQuery: (text: string) => void;
  onSubmit: () => void; onBack: () => void; onChoose: (item: SearchGridItem) => void;
  onOpenSource: (value: string) => void; tail: React.ReactElement; bottom: number;
  scrollEnabled: boolean;
  onPreview?: PreviewStart;
  onRelease?: (session: number) => void;
};
const LABELS: Record<GridFacet, [string, string]> = {
  type: ['Type', 'All types'], genre: ['Genre', 'All genres'], source: ['Source', 'All sources'],
  language: ['Audio language', 'All'], region: ['Region', 'All'], year: ['Released', 'All'],
};
const SORTS: {label: string; id: GridSort}[] = [
  {label: 'Default', id: 'default'}, {label: 'Title A–Z', id: 'title'}, {label: 'Newest', id: 'recent'},
];

export default function ProviderFilterGrid(props: Props) {
  const colors = useM3Colors();
  const dark = !isLightHex(colors.background);
  const [filters, setFilters] = useState<Partial<Record<GridFacet, string>>>({});
  const [sort, setSort] = useState<GridSort>('default');
  const [sortOpen, setSortOpen] = useState(false);
  const [more, setMore] = useState(false);
  const all = useMemo(() => toSearchGrid(props.groups), [props.groups]);
  const options = useMemo(() => collectGridOptions(all), [all]);
  const sourceNames = new Map(props.groups.map(group => [group.providerValue, group.name]));
  const filtered = useMemo(() => filterSearchGrid(all, filters, sort), [all, filters, sort]);
  const chipBg = dark ? '#33333A' : colors.surfaceContainerHigh;
  const selectedBg = dark ? '#303E53' : colors.secondaryContainer;
  const selectedFg = dark ? '#D4E5FF' : colors.onSecondaryContainer;
  const activeCount = Object.values(filters).filter(Boolean).length;
  const showMore = MORE_FACETS.some(key => options[key].size > 0);
  const hasChoices = BASE_FACETS.some(key => options[key].size > 0) || showMore;
  const update = (facet: GridFacet, id?: string) => setFilters(previous => ({...previous, [facet]: id}));

  const chip = (text: string, label: string, selected: boolean, press: () => void, small: boolean) => (
    <Pressable key={label} accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={{selected}} onPress={press}
      style={({pressed}) => [styles.chip, small && styles.small, {backgroundColor: selected ? selectedBg : chipBg, opacity: pressed ? 0.78 : 1}]}>
      <AppText role={small ? 'labelLarge' : 'bodyMedium'} style={{color: selected ? selectedFg : colors.onSurface}}>{text}</AppText>
    </Pressable>
  );

  const renderFacet = (key: GridFacet, small = false) => {
    const choices = options[key];
    if (!choices.size) return null;
    const [group, clear] = LABELS[key];
    const ids = key === 'year' ? [...choices.entries()].sort((a, b) => Number(b[0]) - Number(a[0])) : [...choices.entries()];
    return (
      <View key={key} testID={`search-facet-${key}`}>
        {small && <AppText role="bodySmall" style={{color: colors.onSurfaceVariant, marginBottom: 5}}>{group}</AppText>}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.rail}>
          {chip(clear, `Filter ${group}: ${clear}`, !filters[key], () => update(key), small)}
          {ids.map(([id, stored]) => {
            const label = key === 'source' ? sourceNames.get(stored) || stored : stored;
            return chip(label, `Filter ${group}: ${label}`, filters[key] === id, () => update(key, id), small);
          })}
        </ScrollView>
      </View>
    );
  };

  const top = (
    <View style={styles.header}>
      <View style={styles.queryRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={props.onBack} style={styles.back}>
          <AppIcon name="arrow-left" size={21} color={colors.onSurface} />
        </Pressable>
        <View style={{flex: 1}}>
          <GlassSearchField presentation="castle"
            placeholder="Edit search"
            value={props.editQuery}
            onChangeText={props.setEditQuery}
            onClear={() => props.setEditQuery('')}
            onSubmit={props.onSubmit}
          />
        </View>
      </View>
      {BASE_FACETS.map(key => renderFacet(key))}
      {(showMore || all.length > 1) && (
        <View style={styles.moreRow}>
          {showMore ? (
            <Pressable accessibilityRole="button" accessibilityLabel="More filters" accessibilityState={{expanded: more}}
              onPress={() => setMore(value => !value)} style={styles.compact}>
              <AppIcon name="tune-variant" size={17} color={colors.onSurface} />
              <AppText role="labelLarge" style={{color: colors.onSurface}}>More filters</AppText>
              <AppIcon name={more ? 'chevron-up' : 'chevron-down'} size={15} color={colors.onSurfaceVariant} />
            </Pressable>
          ) : <View />}
          {all.length > 1 && (
            <Pressable accessibilityRole="button" accessibilityLabel="Sort results" accessibilityState={{expanded: sortOpen}}
              onPress={() => setSortOpen(value => !value)}
              style={[styles.compact, styles.sort, {borderColor: colors.outlineVariant}]}>
              <AppIcon name="sort" size={17} color={colors.onSurfaceVariant} />
              <AppText role="labelLarge" style={{color: colors.onSurfaceVariant}}>{SORTS.find(option => option.id === sort)?.label}</AppText>
              <AppIcon name="chevron-down" size={14} color={colors.onSurfaceVariant} />
            </Pressable>
          )}
        </View>
      )}
      {sortOpen && (
        <View style={styles.sortOptions}>
          {SORTS.filter(option => option.id !== 'recent' || options.year.size > 0)
            .map(option => chip(option.label, `Sort: ${option.label}`, sort === option.id, () => {
              setSort(option.id); setSortOpen(false);
            }, true))}
        </View>
      )}
      {more && showMore && (
        <View style={[styles.extra, {backgroundColor: dark ? '#21222A' : colors.surfaceContainer, borderColor: colors.outlineVariant}]}>
          {MORE_FACETS.map(key => renderFacet(key, true))}
        </View>
      )}
      {hasChoices && activeCount > 0 && (
        <View style={styles.filterStatus}>
          <AppText role="bodySmall" style={{color: colors.onSurfaceVariant}}>
            {filtered.length ? `${filtered.length} matching loaded titles` : 'No loaded titles match these filters.'}
          </AppText>
          {chip('Clear filters', 'Clear result filters', false, () => setFilters({}), true)}
        </View>
      )}
    </View>
  );
  const tail = (
    <View style={{marginHorizontal: 12}}>
      {props.tail}
      {props.groups.length > 0 && (
        <View style={styles.paging}>
          <AppText role="labelLarge" style={{color: colors.onSurfaceVariant}}>Browse more from a source</AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {props.groups.map(group => chip(group.name, `Browse all results from ${group.name}`, false, () => props.onOpenSource(group.providerValue), true))}
          </ScrollView>
        </View>
      )}
    </View>
  );
  return <SearchPosterGrid items={filtered} onChoose={props.onChoose} onPreview={props.onPreview} onRelease={props.onRelease} top={top} tail={tail} bottom={props.bottom} scrollEnabled={props.scrollEnabled} canvasColor={dark ? '#15161D' : colors.background} />;
}
const styles = StyleSheet.create({
  header: {marginHorizontal: 12, paddingTop: 14, marginBottom: 20, gap: 10},
  queryRow: {flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 3},
  back: {minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center'},
  rail: {gap: 7, alignItems: 'center'},
  chip: {minHeight: 42, paddingHorizontal: 14, paddingVertical: 8, justifyContent: 'center', borderRadius: 7},
  small: {minHeight: 38, paddingVertical: 7, paddingHorizontal: 11, borderRadius: 6},
  moreRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  compact: {minHeight: 42, paddingHorizontal: 4, flexDirection: 'row', gap: 6, alignItems: 'center'},
  sort: {borderRadius: 24, borderWidth: 1, paddingHorizontal: 10, minHeight: 36},
  sortOptions: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end'},
  extra: {borderWidth: 1, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 10, gap: 9},
  filterStatus: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6},
  paging: {marginVertical: 14, gap: 7},
});
