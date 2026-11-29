import React, { useMemo, useState } from 'react';
import { View, ScrollView, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import AuroraBackground from '@/components/magic/AuroraBackground';
import GlassCard from '@/components/magic/GlassCard';
import MagicButton from '@/components/magic/MagicButton';
import { useCurrentAura } from '@/store/magicStore';
import { useBrandStore } from '@/store/brandStore';
import { colors, spacing, typography } from '@/constants/theme';
import { remixBatch, fitsPlatform, platformLimit, RemixResult } from '@/services/magic/remixEngine';

const PLATFORMS = ['X / Twitter', 'Instagram', 'TikTok', 'Facebook', 'LinkedIn'];

function RemixCard({ result, platform }: { result: RemixResult; platform: string }) {
  const aura = useCurrentAura();
  const fits = fitsPlatform(result, platform);
  return (
    <GlassCard style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={[styles.hook, { color: aura.accent }]}>{result.hook}</Text>
        <Text style={[styles.charCount, { color: fits ? colors.neonGreen : colors.coral }]}>
          {result.charCount}/{platformLimit(platform)}
        </Text>
      </View>
      <Text style={styles.body}>{result.body}</Text>
      <Text style={styles.cta}>{result.cta}</Text>
      <View style={styles.hashtagRow}>
        {result.hashtags.map(h => (
          <Text key={h} style={[styles.hashtag, { color: aura.accentAlt }]}>{h}</Text>
        ))}
      </View>
      <MagicButton title="Use This Version" variant="ghost" onPress={() => {}} style={styles.useBtn} />
    </GlassCard>
  );
}

export default function MagicRemixScreen() {
  const aura = useCurrentAura();
  const brand = useBrandStore(s => s.profile);
  const [content, setContent] = useState('');
  const [platform, setPlatform] = useState('Instagram');
  const [results, setResults] = useState<RemixResult[]>([]);

  const keywords = useMemo(() => brand?.keywords ?? [], [brand]);

  const conjure = () => {
    if (!content.trim()) return;
    setResults(remixBatch(content.trim(), platform, keywords, 3));
  };

  return (
    <View style={styles.container}>
      <AuroraBackground />
      <SafeAreaView style={styles.safe}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <Text style={styles.header}>✨ Magic Remix</Text>
          <Text style={styles.subheader}>
            Paste any content and conjure 3 spellbinding, platform-perfect variations.
          </Text>

          <GlassCard>
            <Text style={styles.sectionTitle}>Your raw content</Text>
            <TextInput
              style={styles.input}
              placeholder="Paste or type your content here…"
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={5}
              value={content}
              onChangeText={setContent}
            />
            <Text style={styles.sectionTitle}>Target platform</Text>
            <View style={styles.platformRow}>
              {PLATFORMS.map(p => (
                <TouchableOpacity
                  key={p}
                  onPress={() => setPlatform(p)}
                  style={[
                    styles.chip,
                    platform === p && { borderColor: aura.accent, backgroundColor: aura.accent + '22' },
                  ]}
                >
                  <Text style={[styles.chipText, platform === p && { color: aura.accent }]}>
                    {p === 'X / Twitter' ? 'X' : p}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <MagicButton title="🪄 Conjure Variations" onPress={conjure} style={styles.conjureBtn} />
          </GlassCard>

          {results.map((r, i) => (
            <RemixCard
              key={r.hook + '-' + i}
              result={r}
              platform={platform}
            />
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
  sectionTitle: { ...typography.h3, color: colors.softWhite, marginTop: spacing.sm, marginBottom: spacing.sm },
  input: {
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.softWhite,
    padding: spacing.md,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  platformRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: colors.card,
  },
  chipText: { ...typography.caption, color: colors.textSecondary },
  conjureBtn: { marginTop: spacing.lg },
  card: { marginTop: spacing.md },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  hook: { ...typography.h3, flex: 1, marginRight: 8 },
  charCount: { ...typography.caption, fontWeight: '700' },
  body: { ...typography.body, color: colors.softWhite, marginBottom: 6 },
  cta: { ...typography.bodySmall, color: colors.softWhite, marginBottom: 8 },
  hashtagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  hashtag: { ...typography.caption, fontWeight: '600' },
  useBtn: {},
});
