import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, Surface } from 'react-native-paper';
import { colors, spacing, borderRadius, shadows } from '@/constants/theme';

export default function SkeletonAnalytics() {
  return (
    <View style={styles.container}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      accessibilityLabel="Loading analytics"
      accessibilityRole="progressbar">
      <Surface style={styles.header}>
        <View style={[styles.skeletonLine, { width: '40%', height: 24, marginBottom: 8 }]} />
        <View style={[styles.skeletonLine, { width: '60%', height: 14 }]} />
      </Surface>

      <View style={styles.statsGrid}>
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} style={styles.statCard}>
            <Card.Content>
              <View style={[styles.skeletonLine, { width: '60%', height: 28, marginBottom: 8 }]} />
              <View style={[styles.skeletonLine, { width: '50%', height: 14 }]} />
            </Card.Content>
          </Card>
        ))}
      </View>

      <Card style={styles.chartCard}>
        <Card.Content>
          <View style={[styles.skeletonBox, { width: '100%', height: 200 }]} />
        </Card.Content>
      </Card>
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
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: spacing.md,
    gap: spacing.md,
  },
  statCard: {
    width: '47%',
    backgroundColor: colors.midnightNavy,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  chartCard: {
    backgroundColor: colors.midnightNavy,
    margin: spacing.md,
    borderRadius: borderRadius.lg,
    ...shadows.md,
  },
  skeletonLine: {
    backgroundColor: colors.border,
    borderRadius: borderRadius.sm,
  },
  skeletonBox: {
    backgroundColor: colors.border,
    borderRadius: borderRadius.lg,
  },
});
