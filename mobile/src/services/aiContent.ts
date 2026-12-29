/**
 * AI content features (captions, hashtags, variations) with a graceful
 * on-device fallback.
 *
 * Every function first tries the multi-provider AI layer
 * (apiProviders.ts). When no provider key is configured — the shipped
 * default — or every provider call fails, it falls back to the
 * on-device Magic engine (remixEngine) so the features always work,
 * fully offline. Results report their `source` so the UI can be honest
 * about where content came from.
 */

import {
  generateAIText,
  isAnyChatProviderConfigured,
  ProviderId,
} from './apiProviders';
import {
  generateHashtags,
  platformLimit,
  remix,
  remixBatch,
  MagicTone,
} from './magic/remixEngine';
import { cleanGeneratedText, extractHashtags, truncateText } from '@/utils/text';

export type ContentSource = 'ai' | 'on-device';

export interface CaptionRequest {
  brandName: string;
  description: string;
  tone: string;
  platform: string;
  theme?: string;
  maxChars?: number;
  brandKeywords?: string[];
}

export interface CaptionResult {
  content: string;
  hashtags: string[];
  source: ContentSource;
  providerId?: ProviderId;
}

/** Map the brand-profile tone vocabulary onto Magic engine tones. */
export function mapToneToMagic(tone: string): MagicTone {
  switch (tone.toLowerCase()) {
    case 'luxury':
      return 'luxury';
    case 'playful':
    case 'casual':
    case 'friendly':
      return 'playful';
    case 'mystical':
      return 'mystical';
    case 'authoritative':
    case 'edgy':
      return 'bold';
    case 'professional':
    default:
      return 'expert';
  }
}

const SYSTEM_PROMPT =
  'You are a professional social media content creator for Q-Empire. ' +
  'Return ONLY the post content — no explanations, no markdown, no meta commentary.';

function buildCaptionPrompt(req: CaptionRequest, maxChars: number): string {
  const themeText = req.theme ? ` about "${req.theme}"` : '';
  return (
    `Write a single, engaging ${req.platform} post for "${req.brandName}"${themeText}.\n\n` +
    `Brand description: ${req.description}\nTone: ${req.tone}\nMax length: ${maxChars} characters\n\n` +
    'Requirements: hook the reader in the first 10 words, include 3-5 relevant hashtags, ' +
    'end with a clear call-to-action, match the brand tone.'
  );
}

function onDeviceCaption(req: CaptionRequest, maxChars: number): CaptionResult {
  const seed = req.theme
    ? `${req.brandName}: ${req.theme}. ${req.description}`
    : `${req.brandName} — ${req.description}`;
  const result = remix({
    content: seed,
    tone: mapToneToMagic(req.tone),
    platform: req.platform,
    brandKeywords: req.brandKeywords ?? [],
  });
  const full = `${result.body}\n\n${result.cta}`;
  return {
    content: truncateText(full, maxChars),
    hashtags: result.hashtags,
    source: 'on-device',
  };
}

/** Generate one platform-ready caption (AI provider first, Magic fallback). */
export async function generateCaption(req: CaptionRequest): Promise<CaptionResult> {
  const maxChars = req.maxChars ?? platformLimit(req.platform);
  if (isAnyChatProviderConfigured()) {
    try {
      const { text, providerId } = await generateAIText(buildCaptionPrompt(req, maxChars), {
        system: SYSTEM_PROMPT,
        temperature: 0.75,
        maxTokens: 512,
      });
      const content = cleanGeneratedText(text, maxChars);
      if (content.length >= 10) {
        const hashtags = extractHashtags(content, 5);
        return {
          content,
          hashtags:
            hashtags.length > 0
              ? hashtags
              : generateHashtags(content, req.platform, req.brandKeywords ?? []),
          source: 'ai',
          providerId,
        };
      }
    } catch {
      // Fall through to the on-device engine.
    }
  }
  return onDeviceCaption(req, maxChars);
}

export interface BatchPlatformSpec {
  id: string;
  name: string;
  maxChars: number;
}

export interface BatchContentResult {
  platformId: string;
  content: string;
  hashtags: string[];
  source: ContentSource;
  providerId?: ProviderId;
}

/**
 * Batch version used by GenerateContentScreen — same result shape as
 * the legacy Hugging Face batch generator, but provider-powered with
 * per-platform on-device fallback.
 */
export async function generateBatchContentAI(
  brandName: string,
  description: string,
  tone: string,
  platforms: BatchPlatformSpec[],
  theme?: string
): Promise<BatchContentResult[]> {
  return Promise.all(
    platforms.map(async platform => {
      const result = await generateCaption({
        brandName,
        description,
        tone,
        platform: platform.name,
        theme,
        maxChars: platform.maxChars,
      });
      return {
        platformId: platform.id,
        content: result.content,
        hashtags: result.hashtags,
        source: result.source,
        providerId: result.providerId,
      };
    })
  );
}

/** Hashtag suggestions for existing content (AI first, Magic fallback). */
export async function generateHashtagsForContent(
  content: string,
  platform: string,
  brandKeywords: string[] = []
): Promise<{ hashtags: string[]; source: ContentSource; providerId?: ProviderId }> {
  if (isAnyChatProviderConfigured()) {
    try {
      const { text, providerId } = await generateAIText(
        `Suggest 5 relevant hashtags for this ${platform} post. Return ONLY the hashtags, space-separated.\n\nPost: "${content}"`,
        { system: SYSTEM_PROMPT, temperature: 0.5, maxTokens: 128 }
      );
      const hashtags = extractHashtags(text, 6);
      if (hashtags.length > 0) {
        return { hashtags, source: 'ai', providerId };
      }
    } catch {
      // Fall through to the on-device engine.
    }
  }
  return { hashtags: generateHashtags(content, platform, brandKeywords), source: 'on-device' };
}

/** A/B variations of a post (AI first, Magic remix fallback). */
export async function generateVariationsAI(
  baseContent: string,
  platform: string,
  count: number = 2
): Promise<{ variations: string[]; source: ContentSource; providerId?: ProviderId }> {
  if (isAnyChatProviderConfigured()) {
    try {
      const { text, providerId } = await generateAIText(
        `Generate ${count} alternative versions of this ${platform} post. Each different in tone or angle but equally engaging. Return ONLY the alternatives, one per line, no numbering.\n\nOriginal: "${baseContent}"`,
        { system: SYSTEM_PROMPT, temperature: 0.9, maxTokens: 1024 }
      );
      const variations = text
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 20);
      if (variations.length > 0) {
        return { variations, source: 'ai', providerId };
      }
    } catch {
      // Fall through to the on-device engine.
    }
  }
  const results = remixBatch(baseContent, platform, [], count);
  return {
    variations: results.map(r => `${r.body}\n\n${r.cta}`),
    source: 'on-device',
  };
}
