import React, { useMemo, useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import AuroraBackground from '@/components/magic/AuroraBackground';
import GlassCard from '@/components/magic/GlassCard';
import MagicButton from '@/components/magic/MagicButton';
import { useCurrentAura } from '@/store/magicStore';
import { useBrandStore } from '@/store/brandStore';
import { colors, spacing, typography } from '@/constants/theme';
import {
  SEED_TRENDS,
  Trend,
  TrendCategory,
  TrendRecommendation,
  filterTrends,
  rankTrends,
  recommend,
} from '@/services/magic/trendEngine';

const CATEGORY_META: Record<TrendCategory, { emoji: string; color: string }> = {
  viral: { emoji: '🔥', color: colors.hotPink },
  rising: { emoji: '📈', color: colors.electricBlue },
  evergreen: { emoji: '🌲', color: colors.neonGreen },
  seasonal: { emoji: '🎊', color: colors.electricYellow },
};

const ACTION_META = {
  RIDE_NOW: { emoji: '⚡', label: 'Ride Now', color: colors.hotPink },
  PREPARE: { emoji: '📝', label: 'Prepare', color: colors.electricYellow },
  WATCH: { emoji: '👁️', label: 'Watch', color: colors.textSecondary },
} as const;

function TrendCard({ rec }: { rec: TrendRecommendation }) {
  const aura = useCurrentAura();
  const { trend } = rec;
  const cat = CATEGORY_META[trend.category];
  const action = ACTION_META[rec.action];

  return (
    <GlassCard style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.topic}>{cat.emoji} {trend.topic}</Text>
        <View style={[styles.badge, { backgroundColor: action.color + '22', borderColor: action.color + '66' }]}>
          <Text style={[styles.badgeText, { color: action.color }]}>{action.emoji} {action.label}</Text>
        </View>
      </View>
      <Text style={styles.meta}>
        {trend.platform} · {trend.volume >= 1000000
          ? (trend.volume / 1000000).toFixed(1) + 'M'
          : Math.round(trend.volume / 1000) + 'K'} mentions · Heat {trend.heat}/100 · {trend.momentum > 0 ? '+' : ''}{trend.momentum}%
      </Text>
      <View style={styles.heatBar}>
        <View style={[styles.heatFill, { width: trend.heat + '%', backgroundColor: cat.color }]} />
      </View>
      <Text style={styles.reason}>{rec.reason}</Text>
      <Text style={styles.angle}>💡 {rec.suggestedAngle}</Text>
      <View style={styles.hashtagRow}>
        {trend.hashtags.map(h => (
          <Text key={h} style={[styles.hashtag, { color: aura.accent }]}>{h}</Text>
        ))}
      </View>
      <MagicButton
        title={'Generate ' + trend.platform + ' Post'}
        onPress={() => {}}
        style={styles.cta}
      />
    </GlassCard>
  );
}

export default function TrendRadarScreen() {
  const aura = useCurrentAura();
  const brand = useBrandStore(s => s.profile);
  const [platform, setPlatform] = useState<string | undefined>(undefined);
  const [category, setCategory] = useState<TrendCategory | undefined>(undefined);

  const recs = useMemo(() => {
    const trends = rankTrends(filterTrends(SEED_TRENDS, platform, category));
    return trends.map(t => recommend(t, brand?.keywords ?? []));
  }, [platform, category, brand]);

  const platforms = useMemo(
    () => ['All', ...Array.from(new Set(SEED_TRENDS.map(t => t.platform)))],
    []
  );
  const categories: (TrendCategory | 'All')[] = ['All', 'viral', 'rising', 'evergreen', 'seasonal'];

  return (
    <View style={styles.container}>
      <AuroraBackground />
      <SafeAreaView style={styles.safe}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <Text style={styles.header}>📡 Trend Radar</Text>
          <Text style={styles.subheader}>
            Live waves detected across the socialverse. Ride them before your competition blinks.
          </Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips}>
            {platforms.map(p => (
              <TouchableOpacity
                key={p}
                onPress={() => setPlatform(p === 'All' ? undefined : p)}
                style={[styles.chip, (p === 'All' ? !platform : platform === p) && { borderColor: aura.accent, backgroundColor: aura.accent + '22' }]}
              >
                <Text style={[styles.chipText, (p === 'All' ? !platform : platform === p) && { color: aura.accent }]}>{p}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips}>
            {categories.map(c => (
              <TouchableOpacity
                key={c}
                onPress={() => setCategory(c === 'All' ? undefined : c)}
                style={[styles.chip, (c === 'All' ? !category : category === c) && { borderColor: aura.accent, backgroundColor: aura.accent + '22' }]}
              >
                <Text style={[styles.chipText, (c === 'All' ? !category : category === c) && { color: aura.accent }]}>
                  {c === 'All' ? 'All types' : CATEGORY_META[c].emoji + ' ' + c}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {recs.map(rec => (
            <TrendCard key={rec.trend.id} rec={rec} />
          ))}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.deepObsidian },
  safe: { flex: 1 },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  header: { ...typography.h1, color: colors.softWhite, marginBottom: 4 },
  subheader: { ...typography.bodySmall, color: colors.textSecondary, marginBottom: spacing.md },
  chips: { marginBottom: spacing.sm },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginRight: 8,
    backgroundColor: colors.card,
  },
  chipText: { ...typography.caption, color: colors.textSecondary, textTransform: 'capitalize' },
  card: { marginBottom: spacing.md },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  topic: { ...typography.h3, color: colors.softWhite, flex: 1, marginRight: 8 },
  badge: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { ...typography.caption, fontWeight: '700' },
  meta: { ...typography.caption, color: colors.textSecondary, marginBottom: 6 },
  heatBar: { height: 6, borderRadius: 3, backgroundColor: colors.card, overflow: 'hidden', marginBottom: 8 },
  heatFill: { height: 6, borderRadius: 3 },
  reason: { ...typography.bodySmall, color: colors.softWhite, marginBottom: 4 },
  angle: { ...typography.bodySmall, color: colors.textSecondary, marginBottom: 8 },
  hashtagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  hashtag: { ...typography.caption, fontWeight: '600' },
  cta: {},
});
