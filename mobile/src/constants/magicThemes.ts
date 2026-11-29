/**
 * Q-Empire Magic Edition — Aura themes.
 * Each aura is a full "magical setting" that repaints the whole app:
 * background gradient, accent glows, particle colors and spell effects.
 */

export interface MagicAura {
  id: string;
  name: string;
  emoji: string;
  description: string;
  /** Background gradient stops (dark -> light) */
  background: [string, string, string];
  /** Primary accent + glow color */
  accent: string;
  /** Secondary accent for gradients */
  accentAlt: string;
  /** Sparkle / particle colors */
  sparkles: string[];
  /** Particle drift speed multiplier (1 = normal) */
  energy: number;
}

export const MAGIC_AURAS: MagicAura[] = [
  {
    id: 'aurora',
    name: 'Aurora Nebula',
    emoji: '🌌',
    description: 'Cyan & violet northern lights over obsidian.',
    background: ['#0A0A1A', '#141432', '#1B1240'],
    accent: '#00D4FF',
    accentAlt: '#BF00FF',
    sparkles: ['#00FFFF', '#BF00FF', '#FFE600'],
    energy: 1,
  },
  {
    id: 'royal',
    name: 'Royal Gold',
    emoji: '👑',
    description: 'Imperial gold glow worthy of an empire.',
    background: ['#0A0A1A', '#1A1408', '#241A0A'],
    accent: '#D4AF37',
    accentAlt: '#FFE600',
    sparkles: ['#D4AF37', '#FFE600', '#FFF5C0'],
    energy: 0.7,
  },
  {
    id: 'inferno',
    name: 'Inferno Rush',
    emoji: '🔥',
    description: 'High-energy crimson pulse for maximum hype.',
    background: ['#0A0A1A', '#200A14', '#2A0A0A'],
    accent: '#FF1493',
    accentAlt: '#FF6B6B',
    sparkles: ['#FF1493', '#FF6B6B', '#FFE600'],
    energy: 1.6,
  },
  {
    id: 'forest',
    name: 'Enchanted Forest',
    emoji: '🌿',
    description: 'Emerald mist with nature magic sparkles.',
    background: ['#0A0A1A', '#0A1A14', '#0A2418'],
    accent: '#39FF14',
    accentAlt: '#00D4FF',
    sparkles: ['#39FF14', '#00FFFF', '#D4FFC0'],
    energy: 0.8,
  },
  {
    id: 'sorcery',
    name: 'Cyber Sorcery',
    emoji: '🪄',
    description: 'Electric blue spellcast energy. The signature look.',
    background: ['#0A0A1A', '#0A1430', '#141E4A'],
    accent: '#00D4FF',
    accentAlt: '#FFE600',
    sparkles: ['#00D4FF', '#FFE600', '#BF00FF'],
    energy: 1.2,
  },
];

export const DEFAULT_AURA_ID = 'aurora';

export function getAuraById(id: string): MagicAura {
  return MAGIC_AURAS.find(a => a.id === id) ?? MAGIC_AURAS[0];
}

/**
 * Magic intensity 0..100 controls particle count and glow strength.
 * Returns tuned values so the UI stays pretty at every level.
 */
export function intensityToParticles(intensity: number): number {
  const clamped = Math.max(0, Math.min(100, intensity));
  return Math.round(8 + (clamped / 100) * 40);
}

export function intensityToGlowOpacity(intensity: number): number {
  const clamped = Math.max(0, Math.min(100, intensity));
  return 0.25 + (clamped / 100) * 0.55;
}
