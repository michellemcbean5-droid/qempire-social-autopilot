/**
 * Q-Empire Magic Edition — Gamification engine.
 * Pure logic: XP, levels, streaks and achievements.
 */

export interface Achievement {
  id: string;
  title: string;
  description: string;
  emoji: string;
  xpReward: number;
  /** Condition evaluated against a stats snapshot */
  condition: (stats: GamificationStats) => boolean;
}

export interface GamificationStats {
  totalPosts: number;
  totalPlatforms: number;
  autopilotDays: number;
  currentStreak: number;
  totalReach: number;
}

export interface LevelInfo {
  level: number;
  title: string;
  xpIntoLevel: number;
  xpForLevel: number;
  progress: number; // 0..1
  xpForNextLevel: number;
}

/** XP required to reach level N (1-indexed). Quadratic growth feels rewarding. */
export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.round(100 * Math.pow(level - 1, 1.6));
}

export const LEVEL_TITLES = [
  'Apprentice',
  'Spellcaster',
  'Conjurer',
  'Sorcerer',
  'Archmage',
  'Empire Builder',
  'Empire Sovereign',
  'Mythic Overlord',
] as const;

export function getLevelInfo(xp: number): LevelInfo {
  let level = 1;
  while (xp >= xpForLevel(level + 1) && level < 99) {
    level += 1;
  }
  const baseXp = xpForLevel(level);
  const nextXp = xpForLevel(level + 1);
  const xpIntoLevel = xp - baseXp;
  const xpForLevelSpan = Math.max(1, nextXp - baseXp);
  const titleIndex = Math.min(LEVEL_TITLES.length - 1, Math.floor((level - 1) / 3));
  return {
    level,
    title: LEVEL_TITLES[titleIndex],
    xpIntoLevel,
    xpForLevel: xpForLevelSpan,
    progress: xpIntoLevel / xpForLevelSpan,
    xpForNextLevel: nextXp - xp,
  };
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first-spell',
    title: 'First Spell',
    description: 'Publish your first autopilot post.',
    emoji: '✨',
    xpReward: 50,
    condition: s => s.totalPosts >= 1,
  },
  {
    id: 'platform-pilot',
    title: 'Platform Pilot',
    description: 'Connect 5 or more platforms.',
    emoji: '🛫',
    xpReward: 100,
    condition: s => s.totalPlatforms >= 5,
  },
  {
    id: 'platform-legend',
    title: 'Platform Legend',
    description: 'Connect 15 or more platforms.',
    emoji: '🗺️',
    xpReward: 300,
    condition: s => s.totalPlatforms >= 15,
  },
  {
    id: 'streak-starter',
    title: 'Streak Starter',
    description: 'Keep a 3-day autopilot streak.',
    emoji: '🔥',
    xpReward: 75,
    condition: s => s.currentStreak >= 3,
  },
  {
    id: 'streak-sorcerer',
    title: 'Streak Sorcerer',
    description: 'Keep a 7-day autopilot streak.',
    emoji: '⚡',
    xpReward: 250,
    condition: s => s.currentStreak >= 7,
  },
  {
    id: 'content-machine',
    title: 'Content Machine',
    description: 'Publish 100 autopilot posts.',
    emoji: '🏭',
    xpReward: 400,
    condition: s => s.totalPosts >= 100,
  },
  {
    id: 'viral-touch',
    title: 'Viral Touch',
    description: 'Reach 100K total impressions.',
    emoji: '🚀',
    xpReward: 500,
    condition: s => s.totalReach >= 100000,
  },
  {
    id: 'empire-builder',
    title: 'Empire Builder',
    description: 'Run autopilot for 30 days.',
    emoji: '👑',
    xpReward: 1000,
    condition: s => s.autopilotDays >= 30,
  },
];

/**
 * Evaluate which achievements unlock for the given stats,
 * excluding ones already unlocked.
 */
export function evaluateAchievements(
  stats: GamificationStats,
  unlockedIds: string[]
): Achievement[] {
  const unlocked = new Set(unlockedIds);
  return ACHIEVEMENTS.filter(a => !unlocked.has(a.id) && a.condition(stats));
}

export function totalAchievementXp(): number {
  return ACHIEVEMENTS.reduce((sum, a) => sum + a.xpReward, 0);
}
