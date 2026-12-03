import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Text, ProgressBar } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import AuroraBackground from '@/components/magic/AuroraBackground';
import GlassCard from '@/components/magic/GlassCard';
import { useCurrentAura } from '@/store/magicStore';
import { useGamificationStore, ALL_ACHIEVEMENTS } from '@/store/gamificationStore';
import { getLevelInfo } from '@/services/magic/gamificationEngine';
import { useLearningStore, selectProfile } from '@/store/learningStore';
import { colors, spacing, typography } from '@/constants/theme';

export default function AchievementsScreen() {
  const aura = useCurrentAura();
  const gam = useGamificationStore();
  const level = getLevelInfo(gam.xp);
  const unlocked = new Set(gam.unlockedAchievements);
  const learnProfile = selectProfile(useLearningStore(s => ({ entries: s.entries })));

  return (
    <View style={styles.container}>
      <AuroraBackground />
      <SafeAreaView style={styles.safe}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <Text style={styles.header}>🏆 Empire Achievements</Text>
          <Text style={styles.subheader}>Earn XP, level up your magic and dominate the leaderboard of you.</Text>

          <GlassCard accentGlow>
            <View style={styles.levelRow}>
              <Text style={styles.levelEmoji}>{level.level >= 7 ? '👑' : level.level >= 4 ? '🔮' : '✨'}</Text>
              <View style={styles.levelInfo}>
                <Text style={[styles.levelTitle, { color: aura.accent }]}>
                  Level {level.level} · {level.title}
                </Text>
                <Text style={styles.levelXp}>
                  {level.xpIntoLevel} / {level.xpForLevel} XP · {level.xpForNextLevel} XP to next level
                </Text>
              </View>
            </View>
            <ProgressBar
              progress={level.progress}
              color={aura.accent}
              style={styles.progress}
            />
            <View style={styles.statsRow}>
              <View style={styles.stat}>
                <Text style={styles.statValue}>{gam.totalPosts}</Text>
                <Text style={styles.statLabel}>Posts</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statValue}>{gam.currentStreak}🔥</Text>
                <Text style={styles.statLabel}>Streak</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statValue}>{gam.unlockedAchievements.length}/{ALL_ACHIEVEMENTS.length}</Text>
                <Text style={styles.statLabel}>Badges</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statValue}>{gam.xp}</Text>
                <Text style={styles.statLabel}>Total XP</Text>
              </View>
            </View>
          </GlassCard>

          <GlassCard style={styles.learnCard}>
            <Text style={styles.learnTitle}>🧠 What Q-Bot has learned about you</Text>
            {learnProfile.totalFeedback === 0 ? (
              <Text style={styles.learnEmpty}>
                Rate content with 👍/👎 in Magic Remix and Q-Bot will learn your style and get smarter with every post.
              </Text>
            ) : (
              <>
                <Text style={styles.learnLine}>Feedback given: {learnProfile.totalFeedback} ({learnProfile.positive} 👍)</Text>
                <Text style={styles.learnLine}>Favorite tone: {learnProfile.favoriteTone ?? 'still learning…'}</Text>
                <Text style={styles.learnLine}>Winning hashtags: {learnProfile.topHashtags.slice(0, 5).join(' ') || 'still learning…'}</Text>
              </>
            )}
          </GlassCard>

          <View style={styles.badgeGrid}>
            {ALL_ACHIEVEMENTS.map(a => {
              const isUnlocked = unlocked.has(a.id);
              return (
                <GlassCard key={a.id} style={styles.badgeCard}>
                  <Text style={[styles.badgeEmoji, !isUnlocked && styles.badgeLocked]}>{isUnlocked ? a.emoji : '🔒'}</Text>
                  <Text style={[styles.badgeTitle, isUnlocked && { color: aura.accent }]}>{a.title}</Text>
                  <Text style={styles.badgeDesc}>{a.description}</Text>
                  <Text style={[styles.badgeXp, { color: isUnlocked ? colors.neonGreen : colors.textMuted }]}>
                    {isUnlocked ? '+' + a.xpReward + ' XP earned' : a.xpReward + ' XP reward'}
                  </Text>
                </GlassCard>
              );
            })}
          </View>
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
  levelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  levelEmoji: { fontSize: 40, marginRight: spacing.md },
  levelInfo: { flex: 1 },
  levelTitle: { ...typography.h2, fontWeight: '700' },
  levelXp: { ...typography.bodySmall, color: colors.textSecondary, marginTop: 2 },
  progress: { height: 10, borderRadius: 5, marginBottom: spacing.md },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  stat: { alignItems: 'center', flex: 1 },
  statValue: { ...typography.h3, color: colors.softWhite, fontWeight: '700' },
  statLabel: { ...typography.caption, color: colors.textSecondary },
  learnCard: { marginTop: spacing.md },
  learnTitle: { ...typography.h3, color: colors.softWhite, marginBottom: 6 },
  learnEmpty: { ...typography.bodySmall, color: colors.textSecondary },
  learnLine: { ...typography.bodySmall, color: colors.softWhite, marginTop: 2 },
  badgeGrid: { marginTop: spacing.md },
  badgeCard: { marginBottom: spacing.sm },
  badgeEmoji: { fontSize: 30, marginBottom: 4 },
  badgeLocked: { opacity: 0.4 },
  badgeTitle: { ...typography.h3, color: colors.softWhite, marginBottom: 2 },
  badgeDesc: { ...typography.bodySmall, color: colors.textSecondary, marginBottom: 4 },
  badgeXp: { ...typography.caption, fontWeight: '700' },
});
