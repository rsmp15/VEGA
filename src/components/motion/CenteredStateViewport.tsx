import React from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';

type Props = React.PropsWithChildren<{
  centered?: boolean;
  bottomClearance?: number;
}>;

/** Fill the safe region without clipping copy at larger type sizes. */
export default function CenteredStateViewport({
  centered = true,
  bottomClearance = 0,
  children,
}: Props) {
  if (!centered) {
    return <View style={styles.viewport}>{children}</View>;
  }
  return (
    <ScrollView
      testID="centered-state-viewport"
      style={styles.viewport}
      contentContainerStyle={[
        styles.content,
        {paddingBottom: 20 + bottomClearance},
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <View style={styles.panel}>{children}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  viewport: {flex: 1, minHeight: 0},
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  panel: {alignItems: 'center', width: '100%', maxWidth: 420},
});
