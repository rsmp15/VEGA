import React, {useState} from 'react';
import {ActivityIndicator, Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {useQuery} from '@tanstack/react-query';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {HomeStackParamList} from '../../../App';
import type {Catalog} from '../../../lib/providers/types';
import {isTV} from '../../../lib/tv/constants';
import {useM3Colors} from '../../../theme/M3PaletteContext';
import AppIcon from '../../../components/ui/AppIcon';
import AppText from '../../../components/ui/Text';

const QUICK_SIZE = 4;
const PREVIEW_SIZE = 6;

function distinctCategories(items: Catalog[], seen = new Set<string>()): Catalog[] {
  const categories: Catalog[] = [];
  for (const item of items) {
    if (typeof item?.title !== 'string' || !item.title.trim() ||
        typeof item.filter !== 'string' || seen.has(item.filter)) {
      continue;
    }
    seen.add(item.filter);
    // Do not normalize provider filter tokens (including a valid empty token).
    categories.push({title: item.title.trim(), filter: item.filter});
  }
  return categories;
}

type BrowseProps = {
  providerValue: string;
  providerScope: string;
  catalogs: Catalog[];
  navigation: NativeStackNavigationProp<HomeStackParamList, 'Home'>;
};

function BrowseButton({
  label,
  icon,
  onPress,
  expanded,
  kind = 'chip',
  accessibilityLabel = label,
}: {
  label: string;
  icon?: string;
  onPress: () => void;
  expanded?: boolean;
  kind?: 'chip' | 'quick' | 'more';
  accessibilityLabel?: string;
}) {
  const colors = useM3Colors();
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={expanded === undefined ? undefined : {expanded}}
      focusable
      onFocus={isTV ? () => setFocused(true) : undefined}
      onBlur={isTV ? () => setFocused(false) : undefined}
      onPress={onPress}
      style={({pressed}) => [
        styles[kind],
        {
          backgroundColor: pressed || focused ? colors.surfaceContainerHighest : kind === 'quick' ? 'transparent' : colors.surfaceContainerLow,
          borderColor: focused ? colors.onSurface : kind === 'quick' ? 'transparent' : colors.outlineVariant,
        },
      ]}>
      <AppText
        role="labelLarge"
        numberOfLines={kind === 'quick' ? 1 : undefined}
        style={[styles.label, {color: colors.onSurface}]}>
        {label}
      </AppText>
      {icon && <AppIcon name={icon} size={17} color={colors.onSurfaceVariant} />}
    </Pressable>
  );
}

function CategoryGroup({
  label,
  categories,
  onChoose,
}: {
  label: string;
  categories: Catalog[];
  onChoose: (category: Catalog) => void;
}) {
  const colors = useM3Colors();
  const [expanded, setExpanded] = useState(false);
  if (!categories.length) return null;

  return (
    <View style={styles.group}>
      <AppText accessibilityRole="header" role="labelLarge" style={{color: colors.onSurfaceVariant}}>
        {label}
      </AppText>
      <View style={styles.chips}>
        {(expanded ? categories : categories.slice(0, PREVIEW_SIZE)).map(category => (
          <BrowseButton
            key={category.filter}
            label={category.title}
            onPress={() => onChoose(category)}
          />
        ))}
        {categories.length > PREVIEW_SIZE && (
          <BrowseButton
            label={expanded ? `Show fewer ${label.toLowerCase()}` : `Show all ${label.toLowerCase()}`}
            expanded={expanded}
            icon={expanded ? 'chevron-up' : 'chevron-down'}
            onPress={() => setExpanded(value => !value)}
          />
        )}
      </View>
    </View>
  );
}

function CategoryList({
  providerScope,
  providerValue,
  shelves,
  onChoose,
}: Pick<BrowseProps, 'providerScope' | 'providerValue'> & {
  shelves: Catalog[];
  onChoose: (category: Catalog) => void;
}) {
  const colors = useM3Colors();
  const groups = useQuery({
    queryKey: ['homeBrowseGenres', providerScope],
    queryFn: ({signal}) => {
      // Leave provider initialization on the existing Home startup path.
      const {providerManager} = require('../../../lib/services/ProviderManager') as
        typeof import('../../../lib/services/ProviderManager');
      return providerManager.getGenres({providerValue, signal});
    },
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const genres = distinctCategories(groups.data ?? [], new Set(shelves.map(category => category.filter)));
  const moreShelves = shelves.slice(QUICK_SIZE);

  return (
    <View style={styles.groups}>
      <CategoryGroup label="Genres" categories={genres} onChoose={onChoose} />
      {groups.isFetching && !groups.data && (
        <View style={styles.status} accessibilityRole="progressbar" accessibilityLabel="Loading genres">
          <ActivityIndicator size="small" color={colors.onSurfaceVariant} />
          <AppText role="bodySmall" style={{color: colors.onSurfaceVariant}}>Loading genres…</AppText>
        </View>
      )}
      {groups.isError && !groups.isFetching && (
        <View style={styles.status}>
          <AppText role="bodySmall" style={{color: colors.onSurfaceVariant}}>Couldn’t load genres.</AppText>
          <BrowseButton label="Retry genres" onPress={() => {void groups.refetch();}} />
        </View>
      )}
      <CategoryGroup label="More shelves" categories={moreShelves} onChoose={onChoose} />
      {groups.isSuccess && !genres.length && !moreShelves.length && (
        <AppText role="bodySmall" style={{color: colors.onSurfaceVariant}}>
          {shelves.length ? 'All categories are shown above.' : 'No browse categories are available from this provider.'}
        </AppText>
      )}
    </View>
  );
}

export default function HomeCategoryBrowse({providerScope, providerValue, catalogs, navigation}: BrowseProps) {
  const [open, setOpen] = useState(false);
  const colors = useM3Colors();
  if (!providerValue) return null;

  const shelves = distinctCategories(catalogs);
  const quickCategories = shelves.slice(0, QUICK_SIZE);
  const chooseCategory = ({title, filter}: Catalog) => {
    navigation.navigate('ScrollList', {title, filter, providerValue, isSearch: false});
  };

  return (
    <View style={styles.container}>
      <View style={[styles.strip, {borderColor: colors.outlineVariant}]}>
        {quickCategories.length > 0 && (
          <ScrollView
            horizontal
            style={styles.stripScroll}
            contentContainerStyle={styles.stripContent}
            showsHorizontalScrollIndicator={false}>
            {quickCategories.map(category => (
              <BrowseButton
                key={category.filter}
                label={category.title}
                kind="quick"
                onPress={() => chooseCategory(category)}
              />
            ))}
          </ScrollView>
        )}
        <BrowseButton
          label={quickCategories.length ? 'More' : 'Browse categories'}
          accessibilityLabel="Browse by category"
          expanded={open}
          kind={quickCategories.length ? 'more' : 'chip'}
          icon={open ? 'chevron-up' : 'chevron-down'}
          onPress={() => setOpen(value => !value)}
        />
      </View>
      {open && (
        <CategoryList
          providerScope={providerScope}
          providerValue={providerValue}
          shelves={shelves}
          onChoose={chooseCategory}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 16,
  },
  strip: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 6,
  },
  stripScroll: {flex: 1},
  stripContent: {gap: 2, alignItems: 'center'},
  quick: {
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: 168,
    minHeight: 44,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  more: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
    minHeight: 44,
    maxWidth: '42%',
    paddingHorizontal: 9,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  chip: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    minHeight: 44,
    maxWidth: '100%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
  },
  label: {flexShrink: 1},
  groups: {
    paddingTop: 12,
    gap: 12,
  },
  group: {gap: 6},
  chips: {
    gap: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  status: {
    gap: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
});
