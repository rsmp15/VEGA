import React, {memo, useEffect, useMemo, useRef, useState} from 'react';
import {FlatList, Image, Pressable, StyleSheet, useWindowDimensions, View} from 'react-native';
import {useM3Colors} from '../../theme/M3PaletteContext';
import AppIcon from '../ui/AppIcon';
import AppText from '../ui/Text';
import {resolvePostPreview, type ResolvedPostPreview} from '../../lib/providers/postPreview';
import {getCatalogLabels} from '../../lib/catalogPresentation';
import type {SearchGridItem} from '../../lib/search/searchGridData';

const ColumnCount = 3;
export const discoveryMetrics = {margin: 20, gap: 12, radius: 14, ratio: 2 / 3};
export const resultsMetrics = {margin: 12, gap: 10, radius: 4, ratio: 0.696};

export type PreviewStart = (item: SearchGridItem, preview: ResolvedPostPreview) => number | undefined;
const Poster = memo(function Poster({item, artOnly, width, height, radius, onChoose, onPreview, onRelease}: {
  item: SearchGridItem; artOnly: boolean; width: number; height: number; radius: number;
  onChoose: (item: SearchGridItem) => void;
  onPreview?: PreviewStart;
  onRelease?: (session: number) => void;
}) {
  const colors = useM3Colors();
  const post = item.post;
  const session = useRef<number | undefined>(undefined);
  const preview = useMemo(() => onPreview ? resolvePostPreview(post) : null, [onPreview, post]);
  const release = () => {
    if (session.current !== undefined) {
      onRelease?.(session.current);
      session.current = undefined;
    }
  };
  useEffect(() => () => {
    if (session.current !== undefined) onRelease?.(session.current);
  }, [item.key, onRelease]);
  const [broken, setBroken] = useState<string>();
  const hasImage = typeof post.image === 'string' && /^https?:\/\//i.test(post.image) && broken !== post.image;
  const {tag, rating} = artOnly ? {} : getCatalogLabels(post);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={post.title}
      onPress={() => onChoose(item)}
      onLongPress={preview && onPreview ? () => {session.current = onPreview(item, preview);} : undefined}
      onPressOut={preview ? release : undefined}
      style={({pressed}) => ({width, opacity: pressed ? 0.78 : 1})}>
      <View style={[styles.image, {height, borderRadius: radius, backgroundColor: colors.surfaceContainerHigh}]}>
        {hasImage ? (
          <Image source={{uri: post.image}} onError={() => setBroken(post.image)}
            resizeMode="cover" accessible={false} style={StyleSheet.absoluteFill} />
        ) : (
          <AppIcon name="movie-outline" size={30} color={colors.onSurfaceVariant} />
        )}
        {tag && (
          <View style={styles.tag}>
            <AppText numberOfLines={1} role="labelSmallEmphasized" style={{color: '#54D9FF'}}>{tag.toUpperCase()}</AppText>
          </View>
        )}
        {rating && (
          <View style={styles.rating}>
            <AppText role="labelSmallEmphasized" style={{color: '#FFFFFF'}}>{rating}</AppText>
          </View>
        )}
      </View>
      {!artOnly && (
        <AppText numberOfLines={2} role="bodyMedium" style={{color: colors.onSurface, marginTop: 5}}>
          {post.title}
        </AppText>
      )}
    </Pressable>
  );
});

export default function SearchPosterGrid({
  items, artOnly = false, onChoose, top, tail, bottom, scrollEnabled = true, canvasColor, onPreview, onRelease,
}: {
  items: SearchGridItem[];
  artOnly?: boolean;
  onChoose: (item: SearchGridItem) => void;
  top?: React.ReactElement;
  tail?: React.ReactElement;
  bottom: number;
  scrollEnabled?: boolean;
  canvasColor?: string;
  onPreview?: PreviewStart;
  onRelease?: (session: number) => void;
}) {
  const {width: dimension} = useWindowDimensions();
  const [measured, setMeasured] = useState(0);
  const {margin, gap, radius, ratio} = artOnly ? discoveryMetrics : resultsMetrics;
  const width = Math.max(1, ((measured || dimension) - 2 * margin - 2 * gap) / ColumnCount);
  return (
    <View style={{flex: 1, backgroundColor: canvasColor}} onLayout={event => setMeasured(event.nativeEvent.layout.width)}>
      <FlatList
        testID={artOnly ? 'search-discovery-grid' : 'search-provider-grid'}
        data={items}
        numColumns={ColumnCount}
        keyExtractor={item => item.key}
        columnWrapperStyle={{gap, marginHorizontal: margin, marginBottom: gap}}
        contentContainerStyle={{paddingBottom: bottom}}
        initialNumToRender={9}
        maxToRenderPerBatch={9}
        windowSize={7}
        scrollEnabled={scrollEnabled}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={top}
        ListFooterComponent={tail}
        renderItem={({item}) => <Poster item={item} artOnly={artOnly} width={width} height={width / ratio} radius={radius} onChoose={onChoose} onPreview={onPreview} onRelease={onRelease} />}
      />
    </View>
  );
}

const badge = {backgroundColor: 'rgba(10,17,28,0.82)', paddingHorizontal: 4, paddingVertical: 2, borderRadius: 4};
const styles = StyleSheet.create({
  image: {justifyContent: 'center', alignItems: 'center', overflow: 'hidden'},
  tag: {position: 'absolute', top: 3, end: 3, maxWidth: '90%', ...badge},
  rating: {position: 'absolute', bottom: 3, end: 3, ...badge},
});
