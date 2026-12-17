import React, {useRef, useState} from 'react';
import {findNodeHandle, Pressable, StyleSheet, View} from 'react-native';
import {isTV} from '../../lib/tv';
import {useM3Colors} from '../../theme/M3PaletteContext';
import AppText from '../ui/Text';

// Use only the exact, explicit values returned by the title metadata service.
export const TITLE_MATCH_TYPES = ['movie', 'series', 'episode'] as const;
export type TitleMatchType = (typeof TITLE_MATCH_TYPES)[number];
export type TitleMatchFilter = TitleMatchType | 'all' | 'suggestions';

const labels = {
  all: 'All',
  movie: 'Movies',
  series: 'TV Shows',
  episode: 'Episodes',
  suggestions: 'Suggestions',
};

export const titleMatchType = (value: unknown): TitleMatchType | undefined =>
  value === 'movie' || value === 'series' || value === 'episode'
    ? value
    : undefined;

interface Props {
  types: TitleMatchType[];
  showSuggestions: boolean;
  selection: TitleMatchFilter;
  onSelect: (value: TitleMatchFilter) => void;
  searchFieldNode: number | null;
  onFirstChipNode: (node: number | null) => void;
}

export default function TitleMatchTypeFilters({
  types,
  showSuggestions,
  selection,
  onSelect,
  searchFieldNode,
  onFirstChipNode,
}: Props) {
  const colors = useM3Colors();
  const firstChip = useRef<View>(null);
  const [focused, setFocused] = useState<TitleMatchFilter | null>(null);
  const options: TitleMatchFilter[] = ['all', ...types];
  if (showSuggestions) options.push('suggestions');

  return (
    <View style={styles.container}>
      <AppText role="labelMedium" style={{color: colors.onSurfaceVariant}}>
        Title matches · Type
      </AppText>
      <View style={styles.chips}>
        {options.map((value, i) => {
          const selected = selection === value;
          return (
            <Pressable
              key={value}
              ref={i === 0 ? firstChip : undefined}
              onLayout={
                isTV && i === 0
                  ? () => {
                      onFirstChipNode(
                        firstChip.current
                          ? findNodeHandle(firstChip.current)
                          : null,
                      );
                    }
                  : undefined
              }
              onPress={() => onSelect(value)}
              onFocus={() => setFocused(value)}
              onBlur={() =>
                setFocused(current => (current === value ? null : current))
              }
              focusable
              isTVSelectable={isTV}
              nextFocusUp={isTV ? (searchFieldNode ?? undefined) : undefined}
              accessibilityRole="button"
              accessibilityLabel={
                value === 'suggestions'
                  ? 'Show suggestions'
                  : `Filter title matches: ${labels[value]}`
              }
              accessibilityState={{selected}}
              style={({pressed}) => [
                styles.chip,
                isTV && styles.tvChip,
                {
                  borderColor:
                    focused === value
                      ? colors.primary
                      : selected
                        ? colors.primary
                        : colors.outlineVariant,
                  backgroundColor: selected
                    ? colors.primaryContainer
                    : pressed
                      ? colors.surfaceContainerHighest
                      : colors.surfaceContainer,
                },
              ]}>
              <AppText
                role={selected ? 'labelMediumEmphasized' : 'labelMedium'}
                style={{
                  color: selected
                    ? colors.onPrimaryContainer
                    : colors.onSurface,
                }}>
                {labels[value]}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {gap: 5, marginTop: 1, marginBottom: 9},
  chips: {flexDirection: 'row', flexWrap: 'wrap', gap: 6},
  chip: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 2,
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 12,
  },
  tvChip: {minHeight: 50, paddingHorizontal: 16},
});
