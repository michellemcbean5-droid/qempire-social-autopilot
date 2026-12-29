/**
 * Q-Empire Magic Edition — Trend Radar engine.
 * Pure logic powering the Trend Radar screen: scoring, momentum,
 * "ride the wave" timing windows and content angle suggestions.
 */

export type TrendCategory = 'viral' | 'rising' | 'evergreen' | 'seasonal';

export interface Trend {
  id: string;
  topic: string;
  platform: string;
  category: TrendCategory;
  /** 0..100 — current heat */
  heat: number;
  /** % change over the last 24h */
  momentum: number;
  /** Estimated hours before the wave crests */
  windowHours: number;
  volume: number;
  hashtags: string[];
}

export interface TrendRecommendation {
  trend: Trend;
  action: 'RIDE_NOW' | 'PREPARE' | 'WATCH';
  reason: string;
  suggestedAngle: string;
}

const ANGLES: Record<TrendCategory, string[]> = {
  viral: [
    'Jump in with a hot-take + your brand twist.',
    'Create a react-style post showing your product in the trend.',
    'Reply-style humor post tying the meme to your niche.',
  ],
  rising: [
    'Be an early adopter: post a "first look" take while competition is low.',
    'Build a mini-series around this emerging topic.',
    'Pair it with a giveaway to ride early engagement.',
  ],
  evergreen: [
    'Turn it into a how-to guide with your expertise.',
    'Make a carousel that positions you as the authority.',
    'Add a customer success story on this theme.',
  ],
  seasonal: [
    'Schedule a themed promotion while the season peaks.',
    'Bundle products/offers around the seasonal moment.',
    'Countdown post to build urgency.',
  ],
};

export function classifyTrend(_heat: number, momentum: number, windowHours: number): TrendCategory {
  if (windowHours <= 12 && momentum >= 50) return 'viral';
  if (momentum >= 20) return 'rising';
  if (windowHours >= 72) return 'evergreen';
  return 'seasonal';
}

export function recommend(trend: Trend, brandKeywords: string[] = []): TrendRecommendation {
  const urgency = trend.momentum >= 50 && trend.windowHours <= 24;
  const anglePool = ANGLES[trend.category];
  const seed = trend.id.length + trend.topic.length;
  const suggestedAngle =
    anglePool[seed % anglePool.length] +
    (brandKeywords.length ? ` Anchor it with: ${brandKeywords[0]}.` : '');

  if (urgency) {
    return {
      trend,
      action: 'RIDE_NOW',
      reason: `Heat ${trend.heat} with ${trend.momentum}% momentum — the wave crests in ~${trend.windowHours}h.`,
      suggestedAngle,
    };
  }
  if (trend.momentum >= 15 || trend.category === 'rising') {
    return {
      trend,
      action: 'PREPARE',
      reason: 'Steady climb — draft content now so you can post at the peak.',
      suggestedAngle,
    };
  }
  return {
    trend,
    action: 'WATCH',
    reason: 'Low momentum for now — keep it on your radar.',
    suggestedAngle,
  };
}

export function rankTrends(trends: Trend[]): Trend[] {
  return [...trends].sort(
    (a, b) =>
      b.heat * 0.6 +
      b.momentum * 0.3 +
      (100 / Math.max(1, b.windowHours)) * 0.1 -
      (a.heat * 0.6 + a.momentum * 0.3 + (100 / Math.max(1, a.windowHours)) * 0.1)
  );
}

export function filterTrends(trends: Trend[], platform?: string, category?: TrendCategory): Trend[] {
  return trends.filter(
    t => (!platform || t.platform === platform) && (!category || t.category === category)
  );
}

/** Starter dataset used by the Trend Radar screen until a live API is connected. */
export const SEED_TRENDS: Trend[] = [
  {
    id: 't1', topic: 'AI automation side-hustles', platform: 'TikTok', category: 'viral',
    heat: 94, momentum: 82, windowHours: 10, volume: 2_400_000,
    hashtags: ['#AIhustle', '#automation', '#sideincome'],
  },
  {
    id: 't2', topic: 'Behind-the-scenes founder clips', platform: 'Instagram', category: 'viral',
    heat: 88, momentum: 64, windowHours: 18, volume: 1_100_000,
    hashtags: ['#buildinpublic', '#founder', '#bts'],
  },
  {
    id: 't3', topic: 'Micro-habit productivity stacks', platform: 'X', category: 'rising',
    heat: 71, momentum: 38, windowHours: 30, volume: 640_000,
    hashtags: ['#habits', '#productivity'],
  },
  {
    id: 't4', topic: 'New Year business resets', platform: 'LinkedIn', category: 'seasonal',
    heat: 66, momentum: 22, windowHours: 48, volume: 380_000,
    hashtags: ['#NewYear', '#businessgoals'],
  },
  {
    id: 't5', topic: 'Customer story carousels', platform: 'Facebook', category: 'evergreen',
    heat: 54, momentum: 8, windowHours: 96, volume: 150_000,
    hashtags: ['#testimonial', '#casestudy'],
  },
];
