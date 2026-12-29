import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, Surface } from 'react-native-paper';
import { colors, spacing, borderRadius, shadows } from '@/constants/theme';

export default function SkeletonContent() {
  return (
    <View style={styles.container}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      accessibilityLabel="Loading content"
      accessibilityRole="progressbar">
      <Surface style={styles.header}>
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <View style={[styles.skeletonLine, { width: '50%', height: 24 }]} />
          </View>
          <View style={[styles.skeletonLine, { width: 80, height: 36 }]} />
        </View>
      </Surface>

      <View style={styles.tabBar}>
        {[1, 2, 3].map((i) => (
          <View key={i} style={[styles.skeletonLine, { width: '30%', height: 36, borderRadius: 8 }]} />
        ))}
      </View>

      {[1, 2, 3].map((i) => (
        <Card key={i} style={styles.postCard}>
          <Card.Content>
            <View style={styles.headerRow}>
              <View style={[styles.skeletonLine, { width: '30%', height: 20 }]} />
              <View style={[styles.skeletonLine, { width: 60, height: 24 }]} />
            </View>
            <View style={[styles.skeletonLine, { width: '100%', height: 16, marginTop: 12 }]} />
            <View style={[styles.skeletonLine, { width: '80%', height: 16, marginTop: 8 }]} />
            <View style={[styles.skeletonLine, { width: '60%', height: 16, marginTop: 8 }]} />
          </Card.Content>
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.deepObsidian,
  },
  header: {
    backgroundColor: colors.midnightNavy,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerText: {
    flex: 1,
  },
  postCard: {
    backgroundColor: colors.midnightNavy,
    margin: spacing.md,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  tabBar: {
    flexDirection: 'row',
    padding: spacing.md,
    gap: spacing.sm,
    justifyContent: 'space-around',
  },
  skeletonLine: {
    backgroundColor: colors.border,
    borderRadius: borderRadius.sm,
  },
});
