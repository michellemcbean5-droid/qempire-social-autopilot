import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  ACHIEVEMENTS,
  Achievement,
  GamificationStats,
  evaluateAchievements,
  getLevelInfo,
  LevelInfo,
} from '@/services/magic/gamificationEngine';

interface GamificationState extends GamificationStats {
  xp: number;
  unlockedAchievements: string[];

  recordPost: (reach?: number) => Achievement[];
  recordStreakDay: (streak: number) => Achievement[];
  syncPlatformCount: (count: number) => Achievement[];
  syncAutopilotDays: (days: number) => Achievement[];
  syncTotalReach: (reach: number) => Achievement[];
  reset: () => void;
}

const POST_XP = 10;
const STREAK_DAY_XP = 25;

function award(
  state: GamificationState,
  stats: GamificationStats
): { xp: number; unlocked: string[]; newAchievements: Achievement[] } {
  const newlyUnlocked = evaluateAchievements(stats, state.unlockedAchievements);
  const bonusXp = newlyUnlocked.reduce((sum, a) => sum + a.xpReward, 0);
  return {
    xp: state.xp + bonusXp,
    unlocked: [...state.unlockedAchievements, ...newlyUnlocked.map(a => a.id)],
    newAchievements: newlyUnlocked,
  };
}

export const useGamificationStore = create<GamificationState>()(
  persist(
    (set, get) => ({
      xp: 0,
      totalPosts: 0,
      totalPlatforms: 0,
      autopilotDays: 0,
      currentStreak: 0,
      totalReach: 0,
      unlockedAchievements: [],

      recordPost: (reach = 0) => {
        const s = get();
        const stats: GamificationStats = {
          ...s,
          totalPosts: s.totalPosts + 1,
          totalReach: s.totalReach + reach,
        };
        const res = award(s, stats);
        set({ ...stats, xp: s.xp + POST_XP + (res.xp - s.xp), unlockedAchievements: res.unlocked });
        return res.newAchievements;
      },

      recordStreakDay: (streak) => {
        const s = get();
        const stats: GamificationStats = { ...s, currentStreak: streak };
        const res = award(s, stats);
        set({ ...stats, xp: s.xp + STREAK_DAY_XP + (res.xp - s.xp), unlockedAchievements: res.unlocked });
        return res.newAchievements;
      },

      syncPlatformCount: (count) => {
        const s = get();
        const stats: GamificationStats = { ...s, totalPlatforms: count };
        const res = award(s, stats);
        set({ ...stats, xp: res.xp, unlockedAchievements: res.unlocked });
        return res.newAchievements;
      },

      syncAutopilotDays: (days) => {
        const s = get();
        const stats: GamificationStats = { ...s, autopilotDays: days };
        const res = award(s, stats);
        set({ ...stats, xp: res.xp, unlockedAchievements: res.unlocked });
        return res.newAchievements;
      },

      syncTotalReach: (reach) => {
        const s = get();
        const stats: GamificationStats = { ...s, totalReach: reach };
        const res = award(s, stats);
        set({ ...stats, xp: res.xp, unlockedAchievements: res.unlocked });
        return res.newAchievements;
      },

      reset: () =>
        set({
          xp: 0,
          totalPosts: 0,
          totalPlatforms: 0,
          autopilotDays: 0,
          currentStreak: 0,
          totalReach: 0,
          unlockedAchievements: [],
        }),
    }),
    {
      name: 'gamification-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

/** Selector helper for level info. */
export function selectLevelInfo(state: { xp: number }): LevelInfo {
  return getLevelInfo(state.xp);
}

export const ALL_ACHIEVEMENTS = ACHIEVEMENTS;
