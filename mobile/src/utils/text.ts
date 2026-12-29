/**
 * Small text helpers shared by content generation, the post editor
 * and the AI services. Pure functions — unit tested.
 */

/** Extract hashtags (e.g. "#AI") from a block of text, deduped, order kept. */
export function extractHashtags(text: string, limit?: number): string[] {
  const matches = text.match(/#[\p{L}\p{N}_]+/gu) ?? [];
  const unique = [...new Set(matches)];
  return typeof limit === 'number' ? unique.slice(0, limit) : unique;
}

/**
 * Truncate text to at most `maxChars`, preferring to cut on a word
 * boundary. Adds no ellipsis — callers decide how to present the cut.
 */
export function truncateText(text: string, maxChars: number): string {
  if (maxChars <= 0) return '';
  if (text.length <= maxChars) return text;
  const slice = text.slice(0, maxChars);
  const lastSpace = slice.lastIndexOf(' ');
  // Only use the word boundary if it doesn't throw away most of the text.
  return (lastSpace > maxChars * 0.6 ? slice.slice(0, lastSpace) : slice).trimEnd();
}

/**
 * Clean raw AI-generated text for posting: strip markdown code fences,
 * collapse 3+ blank lines, trim, and enforce the character limit.
 */
export function cleanGeneratedText(text: string, maxChars?: number): string {
  const cleaned = text
    .replace(/```[a-z]*\n?/gi, '')
    .replace(/```/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return typeof maxChars === 'number' ? truncateText(cleaned, maxChars) : cleaned;
}

/**
 * Normalize free-form hashtag input ("AI, #Growth marketing") into a
 * clean list of "#tag" strings: split on spaces/commas, strip stray
 * punctuation, ensure the leading #, dedupe, drop empties.
 */
export function normalizeHashtagInput(input: string): string[] {
  const parts = input.split(/[\s,]+/).filter(Boolean);
  const tags = parts
    .map(part => part.replace(/[^#\p{L}\p{N}_]/gu, ''))
    .map(part => (part.startsWith('#') ? part : `#${part}`))
    .filter(part => part.length > 1);
  return [...new Set(tags)];
}

/** Count characters the way most platforms do (Unicode code points). */
export function countCharacters(text: string): number {
  return [...text].length;
}
