import {
  MAGIC_AURAS,
  DEFAULT_AURA_ID,
  getAuraById,
  intensityToParticles,
  intensityToGlowOpacity,
} from '@/constants/magicThemes';
import {
  xpForLevel,
  getLevelInfo,
  evaluateAchievements,
} from '@/services/magic/gamificationEngine';
import { renderHook, act } from '@testing-library/react-native';
import { useGamificationStore } from '@/store/gamificationStore';
import { useMagicStore } from '@/store/magicStore';
import {
  classifyTrend,
  recommend,
  rankTrends,
  filterTrends,
  SEED_TRENDS,
} from '@/services/magic/trendEngine';
import {
  remix,
  remixBatch,
  generateHashtags,
  fitsPlatform,
  platformLimit,
} from '@/services/magic/remixEngine';

describe('Magic Auras', () => {
  it('exposes at least 5 auras with unique ids', () => {
    expect(MAGIC_AURAS.length).toBeGreaterThanOrEqual(5);
    expect(new Set(MAGIC_AURAS.map(a => a.id)).size).toBe(MAGIC_AURAS.length);
  });

  it('falls back to the first aura for unknown ids', () => {
    expect(getAuraById('does-not-exist').id).toBe(DEFAULT_AURA_ID);
  });

  it('maps magic intensity to sane particle and glow values', () => {
    expect(intensityToParticles(0)).toBe(8);
    expect(intensityToParticles(100)).toBe(48);
    expect(intensityToParticles(150)).toBe(48); // clamped
    expect(intensityToGlowOpacity(0)).toBeCloseTo(0.25);
    expect(intensityToGlowOpacity(100)).toBeCloseTo(0.8);
  });
});

describe('Magic Settings Store', () => {
  beforeEach(() => {
    act(() => {
      useMagicStore.getState().resetToDefaults();
    });
  });

  it('selects a valid aura and rejects unknown ones', () => {
    act(() => {
      useMagicStore.getState().setAura('royal');
    });
    expect(useMagicStore.getState().auraId).toBe('royal');
    act(() => {
      useMagicStore.getState().setAura('hocus-pocus');
    });
    expect(useMagicStore.getState().auraId).toBe('royal');
  });

  it('clamps magic intensity between 0 and 100', () => {
    act(() => {
      useMagicStore.getState().setMagicIntensity(140);
    });
    expect(useMagicStore.getState().magicIntensity).toBe(100);
    act(() => {
      useMagicStore.getState().setMagicIntensity(-5);
    });
    expect(useMagicStore.getState().magicIntensity).toBe(0);
  });

  it('toggles spell effects', () => {
    const before = useMagicStore.getState().sparklesEnabled;
    act(() => {
      useMagicStore.getState().toggleSparkles();
    });
    expect(useMagicStore.getState().sparklesEnabled).toBe(!before);
  });
});

describe('Gamification Engine', () => {
  it('has increasing XP requirements per level', () => {
    for (let level = 2; level < 10; level++) {
      expect(xpForLevel(level)).toBeLessThan(xpForLevel(level + 1));
    }
  });

  it('computes level 1 for zero XP with progress 0', () => {
    const info = getLevelInfo(0);
    expect(info.level).toBe(1);
    expect(info.progress).toBe(0);
  });

  it('levels up as XP grows', () => {
    expect(getLevelInfo(1000).level).toBeGreaterThan(1);
  });

  it('unlocks only achievements whose conditions are met', () => {
    const unlocked = evaluateAchievements(
      { totalPosts: 1, totalPlatforms: 6, autopilotDays: 0, currentStreak: 0, totalReach: 0 },
      []
    );
    const ids = unlocked.map(a => a.id);
    expect(ids).toContain('first-spell');
    expect(ids).toContain('platform-pilot');
    expect(ids).not.toContain('empire-builder');
  });

  it('does not re-unlock already unlocked achievements', () => {
    const stats = { totalPosts: 1, totalPlatforms: 0, autopilotDays: 0, currentStreak: 0, totalReach: 0 };
    expect(evaluateAchievements(stats, ['first-spell'])).toHaveLength(0);
  });
});

describe('Gamification Store', () => {
  beforeEach(() => {
    act(() => {
      useGamificationStore.getState().reset();
    });
  });

  it('awards XP for posts and grants achievement bonuses', () => {
    act(() => {
      useGamificationStore.getState().recordPost(0);
    });
    expect(useGamificationStore.getState().xp).toBe(10 + 50); // post XP + First Spell bonus
    act(() => {
      useGamificationStore.getState().syncPlatformCount(5);
    });
    expect(useGamificationStore.getState().unlockedAchievements).toContain('platform-pilot');
  });

  it('tracks streak days', () => {
    act(() => {
      useGamificationStore.getState().recordStreakDay(3);
    });
    expect(useGamificationStore.getState().currentStreak).toBe(3);
    expect(useGamificationStore.getState().unlockedAchievements).toContain('streak-starter');
  });
});

describe('Trend Radar Engine', () => {
  it('classifies trends by momentum and window', () => {
    expect(classifyTrend(95, 80, 8)).toBe('viral');
    expect(classifyTrend(60, 30, 40)).toBe('rising');
    expect(classifyTrend(50, 5, 100)).toBe('evergreen');
  });

  it('recommends RIDE_NOW for urgent viral waves', () => {
    const rec = recommend(SEED_TRENDS[0], ['AI']);
    expect(rec.action).toBe('RIDE_NOW');
    expect(rec.suggestedAngle).toContain('AI');
  });

  it('ranks hotter trends first', () => {
    const ranked = rankTrends(SEED_TRENDS);
    expect(ranked[0].heat).toBeGreaterThanOrEqual(ranked[ranked.length - 1].heat);
  });

  it('filters by platform and category', () => {
    expect(filterTrends(SEED_TRENDS, 'TikTok').every(t => t.platform === 'TikTok')).toBe(true);
    expect(filterTrends(SEED_TRENDS, undefined, 'evergreen').every(t => t.category === 'evergreen')).toBe(true);
  });
});

describe('Magic Remix Engine', () => {
  const content = 'Our new AI autopilot just landed. It posts for you while you sleep. Try it free today!';

  it('generates a hook, body, hashtags and cta', () => {
    const result = remix({ content, tone: 'bold', platform: 'Instagram' });
    expect(result.hook.length).toBeGreaterThan(0);
    expect(result.body).toContain('autopilot');
    expect(result.hashtags.length).toBeGreaterThan(0);
    expect(result.cta.length).toBeGreaterThan(0);
    expect(result.charCount).toBeGreaterThan(0);
  });

  it('respects X character limits', () => {
    const result = remix({ content, tone: 'expert', platform: 'X / Twitter' });
    expect(result.charCount).toBeLessThanOrEqual(platformLimit('X / Twitter'));
  });

  it('produces distinct variations in a batch', () => {
    const batch = remixBatch(content, 'Instagram', ['AI', 'automation'], 3);
    expect(batch).toHaveLength(3);
    expect(new Set(batch.map(r => r.hook)).size).toBe(batch.length);
  });

  it('blends brand keywords into hashtags', () => {
    const tags = generateHashtags('awesome growth hacking secrets', 'Instagram', ['QEmpire']);
    expect(tags.some(t => t.includes('QEmpire'))).toBe(true);
  });

  it('flags content that does not fit a platform', () => {
    const long = remix({ content: 'x'.repeat(300), tone: 'bold', platform: 'X / Twitter' });
    expect(fitsPlatform(long, 'X / Twitter')).toBe(false);
  });
});
