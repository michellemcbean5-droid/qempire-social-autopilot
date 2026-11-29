import React from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { Text, Switch } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import AuroraBackground from '@/components/magic/AuroraBackground';
import GlassCard from '@/components/magic/GlassCard';
import MagicButton from '@/components/magic/MagicButton';
import { useMagicStore, useCurrentAura } from '@/store/magicStore';
import { MAGIC_AURAS, MagicAura } from '@/constants/magicThemes';
import { colors, spacing, typography } from '@/constants/theme';

function AuraOption({ aura, selected, onSelect }: { aura: MagicAura; selected: boolean; onSelect: () => void }) {
  return (
    <TouchableOpacity style={styles.auraOption} onPress={onSelect} activeOpacity={0.8}>
      <View
        style={[
          styles.auraPreview,
          { borderColor: selected ? aura.accent : 'transparent', borderWidth: selected ? 2 : 0 },
        ]}
      >
        <View style={[styles.auraPreviewInner, { backgroundColor: aura.background[2] }]}>
          <View style={[styles.auraDot, { backgroundColor: aura.accent }]} />
          <View style={[styles.auraDot, { backgroundColor: aura.accentAlt }]} />
        </View>
      </View>
      <Text style={[styles.auraName, selected && { color: aura.accent }]}>
        {aura.emoji} {aura.name}
      </Text>
      {selected && <Text style={[styles.selectedTag, { color: aura.accent }]}>ACTIVE ✦</Text>}
    </TouchableOpacity>
  );
}

export default function MagicSettingsScreen() {
  const aura = useCurrentAura();
  const s = useMagicStore();

  return (
    <View style={styles.container}>
      <AuroraBackground />
      <SafeAreaView style={styles.safe}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <Text style={styles.header}>🪄 Magic Settings</Text>
          <Text style={styles.subheader}>Choose your aura and tune the magic that surrounds your empire.</Text>

          <GlassCard accentGlow>
            <Text style={styles.sectionTitle}>Your Aura</Text>
            <FlatList
              data={MAGIC_AURAS}
              keyExtractor={item => item.id}
              numColumns={3}
              scrollEnabled={false}
              contentContainerStyle={styles.auraGrid}
              renderItem={({ item }) => (
                <AuraOption
                  aura={item}
                  selected={s.auraId === item.id}
                  onSelect={() => s.setAura(item.id)}
                />
              )}
            />
            <Text style={styles.auraDesc}>{aura.emoji} {aura.description}</Text>
          </GlassCard>

          <GlassCard>
            <Text style={styles.sectionTitle}>⚡ Magic Intensity</Text>
            <Text style={styles.hint}>Controls sparkle density and glow strength everywhere in the app.</Text>
            <View style={styles.sliderRow}>
              <TouchableOpacity onPress={() => s.setMagicIntensity(s.magicIntensity - 10)}>
                <Text style={styles.sliderBtn}>−</Text>
              </TouchableOpacity>
              <Text style={styles.sliderValue}>{s.magicIntensity}%</Text>
              <TouchableOpacity onPress={() => s.setMagicIntensity(s.magicIntensity + 10)}>
                <Text style={styles.sliderBtn}>+</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.hint}>
              {s.magicIntensity < 30 ? 'Subtle candlelight.' : s.magicIntensity < 70 ? 'Balanced sorcery.' : 'Maximum arcane energy!'}
            </Text>
          </GlassCard>

          <GlassCard>
            <Text style={styles.sectionTitle}>✨ Spell Effects</Text>
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Sparkle particles</Text>
              <Switch value={s.sparklesEnabled} onValueChange={s.toggleSparkles} color={aura.accent} />
            </View>
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Glow effects</Text>
              <Switch value={s.glowEffectsEnabled} onValueChange={s.toggleGlowEffects} color={aura.accent} />
            </View>
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Haptic feedback</Text>
              <Switch value={s.hapticsEnabled} onValueChange={s.toggleHaptics} color={aura.accent} />
            </View>
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Entrance animations</Text>
              <Switch value={s.entranceAnimationsEnabled} onValueChange={s.toggleEntranceAnimations} color={aura.accent} />
            </View>
          </GlassCard>

          <MagicButton title="Reset to Defaults" variant="ghost" onPress={s.resetToDefaults} style={styles.reset} />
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
  subheader: { ...typography.bodySmall, color: colors.textSecondary, marginBottom: spacing.lg },
  sectionTitle: { ...typography.h3, color: colors.softWhite, marginBottom: spacing.sm },
  auraGrid: { gap: spacing.sm },
  auraOption: { alignItems: 'center', flex: 1 / 3 },
  auraPreview: { borderRadius: 14, padding: 2 },
  auraPreviewInner: {
    width: 72,
    height: 72,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 8,
    paddingBottom: 10,
  },
  auraDot: { width: 14, height: 14, borderRadius: 7 },
  auraName: { ...typography.caption, color: colors.textSecondary, marginTop: 6, textAlign: 'center' },
  selectedTag: { ...typography.caption, fontWeight: '700', marginTop: 2 },
  auraDesc: { ...typography.bodySmall, color: colors.textSecondary, marginTop: spacing.md },
  hint: { ...typography.bodySmall, color: colors.textSecondary, marginTop: 4 },
  sliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    marginTop: spacing.sm,
  },
  sliderBtn: { fontSize: 28, color: colors.electricBlue, fontWeight: '700' },
  sliderValue: { ...typography.h2, color: colors.softWhite, minWidth: 80, textAlign: 'center' },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  toggleLabel: { ...typography.body, color: colors.softWhite },
  reset: { marginTop: spacing.lg },
});
