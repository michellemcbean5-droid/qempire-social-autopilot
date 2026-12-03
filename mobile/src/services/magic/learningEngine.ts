/**
 * Q-Empire Magic Edition — On-device learning engine.
 * The app learns from every piece of feedback: which tones, hooks and
 * hashtags you like, and biases all future generation toward them.
 */

export interface FeedbackEntry {
  id: string;
  platform: string;
  tone: string;
  hook: string;
  rating: 1 | -1; // thumbs up / thumbs down
  hashtags: string[];
  timestamp: number;
}

export interface PreferenceProfile {
  totalFeedback: number;
  positive: number;
  favoriteTone: string | null;
  topHooks: string[];
  topHashtags: string[];
  avgRating: number; // -1..1
}

/** Compute the learned preference profile from feedback history. */
export function computeProfile(entries: FeedbackEntry[]): PreferenceProfile {
  if (entries.length === 0) {
    return { totalFeedback: 0, positive: 0, favoriteTone: null, topHooks: [], topHashtags: [], avgRating: 0 };
  }
  const positive = entries.filter(e => e.rating === 1);
  const toneScore = new Map<string, number>();
  const hookScore = new Map<string, number>();
  const tagScore = new Map<string, number>();
  for (const e of entries) {
    toneScore.set(e.tone, (toneScore.get(e.tone) ?? 0) + e.rating);
    hookScore.set(e.hook, (hookScore.get(e.hook) ?? 0) + e.rating);
    for (const h of e.hashtags) tagScore.set(h, (tagScore.get(h) ?? 0) + e.rating);
  }
  const bestTone = [...toneScore.entries()].sort((a, b) => b[1] - a[1])[0];
  const top = (m: Map<string, number>) =>
    [...m.entries()].filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  return {
    totalFeedback: entries.length,
    positive: positive.length,
    favoriteTone: bestTone && bestTone[1] > 0 ? bestTone[0] : null,
    topHooks: top(hookScore).slice(0, 5),
    topHashtags: top(tagScore).slice(0, 8),
    avgRating: entries.reduce((s, e) => s + e.rating, 0) / entries.length,
  };
}

/**
 * Score a remix variation against the learned profile.
 * Higher = more likely to perform for this user.
 */
export function scoreVariation(
  variation: { hook: string; hashtags: string[]; tone?: string },
  profile: PreferenceProfile
): number {
  let score = 0;
  if (profile.favoriteTone && variation.tone === profile.favoriteTone) score += 2;
  if (profile.topHooks.includes(variation.hook)) score += 1.5;
  score += variation.hashtags.filter(h => profile.topHashtags.includes(h)).length * 0.5;
  return score;
}

/** Sort variations so the ones the app has learned to favor come first. */
export function rankByLearning<T extends { hook: string; hashtags: string[]; tone?: string }>(
  variations: T[],
  profile: PreferenceProfile
): T[] {
  return [...variations].sort((a, b) => scoreVariation(b, profile) - scoreVariation(a, profile));
}

/** Hashtags the app should prefer in future content. */
export function learnedHashtags(profile: PreferenceProfile, fallback: string[]): string[] {
  return profile.topHashtags.length ? profile.topHashtags : fallback;
}
