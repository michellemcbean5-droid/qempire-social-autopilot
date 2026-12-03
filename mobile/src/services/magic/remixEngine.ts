/**
 * Q-Empire Magic Edition — Magic Remix engine.
 * Takes one piece of content and conjures platform-perfect variations:
 * tone shifts, hook rewrites, hashtag blending and emoji passes.
 */

export type MagicTone = 'bold' | 'luxury' | 'playful' | 'expert' | 'mystical';

export interface RemixOptions {
  content: string;
  tone: MagicTone;
  platform: string;
  brandKeywords?: string[];
}

export interface RemixResult {
  hook: string;
  body: string;
  hashtags: string[];
  cta: string;
  charCount: number;
  tone: MagicTone;
}

const TONE_PACK: Record<MagicTone, { openers: string[]; emoji: string[]; cta: string }> = {
  bold: {
    openers: ['Stop scrolling.', 'This changes everything.', 'Nobody talks about this:'],
    emoji: ['🔥', '⚡', '💥'],
    cta: 'Double-tap if you agree. 👇',
  },
  luxury: {
    openers: ['Quiet luxury.', 'Crafted, not mass-made.', 'For those who know:'],
    emoji: ['👑', '✨', '🥂'],
    cta: 'Experience it yourself — link in bio.',
  },
  playful: {
    openers: ['Okay but hear me out…', 'Plot twist:', 'Not me obsessing over this 👀'],
    emoji: ['😄', '🎉', '💫'],
    cta: 'Tag someone who needs this!',
  },
  expert: {
    openers: ['3 lessons from the data:', 'Here is what actually works:', 'Case study:'],
    emoji: ['📊', '🧠', '✅'],
    cta: 'Save this for later. 📌',
  },
  mystical: {
    openers: ['The signs were clear.', 'Written in the stars:', 'Your empire called:'],
    emoji: ['🔮', '🌙', '✨'],
    cta: 'Claim your destiny — tap follow.',
  },
};

const PLATFORM_LIMITS: Record<string, number> = {
  'X / Twitter': 280,
  Twitter: 280,
  Instagram: 2200,
  TikTok: 2200,
  Facebook: 1000,
  LinkedIn: 3000,
};

export function platformLimit(platform: string): number {
  return PLATFORM_LIMITS[platform] ?? 2200;
}

export function generateHashtags(content: string, platform: string, brandKeywords: string[] = []): string[] {
  const words = content
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 5);
  const fromContent = [...new Set(words)]
    .slice(0, platform === 'X / Twitter' || platform === 'Twitter' ? 2 : 4)
    .map(w => `#${w}`);
  const brand = brandKeywords.slice(0, 2).map(k => `#${k.replace(/\s+/g, '')}`);
  const platformTag = `#${platform.replace(/[^A-Za-z]/g, '')}`;
  return [...new Set([...brand, ...fromContent, platformTag])].slice(0, 6);
}

export function remix(opts: RemixOptions): RemixResult {
  const { content, tone, platform, brandKeywords = [] } = opts;
  const pack = TONE_PACK[tone];
  const seed =
    content.length + tone.length + platform.length;
  const opener = pack.openers[seed % pack.openers.length];
  const emoji = pack.emoji[seed % pack.emoji.length];

  const cleaned = content.trim().replace(/\s+/g, ' ');
  // Manual sentence split (no lookbehind — safest across JS engines)
  const sentences: string[] = [];
  let current = '';
  for (const ch of cleaned) {
    current += ch;
    if (ch === '.' || ch === '!' || ch === '?') {
      sentences.push(current.trim());
      current = '';
    }
  }
  if (current.trim()) sentences.push(current.trim());
  const lead = sentences[0] ?? cleaned;

  const body =
    platform === 'LinkedIn'
      ? `${opener}\n\n${cleaned}\n\nWhat is your take?`
      : `${opener} ${emoji}\n\n${lead}${sentences.length > 1 ? ' ' + sentences.slice(1).join(' ') : ''}`;

  const hashtags = generateHashtags(cleaned, platform, brandKeywords);
  const cta = pack.cta;
  const charCount = `${body}\n\n${cta}${hashtags.length ? ' ' + hashtags.join(' ') : ''}`.length;

  return { hook: opener, body, hashtags, cta, charCount, tone };
}

/** Generate N distinct variations (different tone per variation). */
export function remixBatch(content: string, platform: string, brandKeywords: string[] = [], count = 3): RemixResult[] {
  const tones: MagicTone[] = ['bold', 'playful', 'expert', 'luxury', 'mystical'];
  return Array.from({ length: count }, (_, i) =>
    remix({ content, tone: tones[i % tones.length], platform, brandKeywords })
  );
}

export function fitsPlatform(result: RemixResult, platform: string): boolean {
  return result.charCount <= platformLimit(platform);
}
