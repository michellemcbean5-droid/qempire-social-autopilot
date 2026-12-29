import Constants from 'expo-constants';
import {
  generateBatchContentAI,
  generateCaption,
  generateHashtagsForContent,
  generateVariationsAI,
  mapToneToMagic,
} from '@/services/aiContent';

const DEFAULT_EXTRA = { eas: { projectId: 'test-project-id' } };

function setExtra(extra: Record<string, unknown>) {
  (Constants as any).expoConfig.extra = extra;
}

beforeEach(() => {
  setExtra({ ...DEFAULT_EXTRA });
  (global.fetch as jest.Mock).mockReset();
});

afterAll(() => {
  setExtra({ ...DEFAULT_EXTRA });
});

const CAPTION_REQ = {
  brandName: 'Q-Empire',
  description: 'AI-powered social media automation for busy founders',
  tone: 'professional',
  platform: 'Instagram',
};

describe('aiContent on-device fallback (no provider keys configured)', () => {
  it('generateCaption falls back to the Magic engine', async () => {
    const result = await generateCaption(CAPTION_REQ);
    expect(result.source).toBe('on-device');
    expect(result.providerId).toBeUndefined();
    expect(result.content.length).toBeGreaterThan(10);
    expect(result.content).toContain('Q-Empire');
    expect(result.hashtags.length).toBeGreaterThan(0);
    expect(result.hashtags.every(h => h.startsWith('#'))).toBe(true);
  });

  it('generateCaption respects the platform character limit', async () => {
    const result = await generateCaption({ ...CAPTION_REQ, platform: 'X / Twitter' });
    expect(result.content.length).toBeLessThanOrEqual(280);
  });

  it('generateHashtagsForContent falls back to the Magic engine', async () => {
    const result = await generateHashtagsForContent(
      'Automation saves founders hours every single week',
      'Instagram',
      ['QEmpire']
    );
    expect(result.source).toBe('on-device');
    expect(result.hashtags.length).toBeGreaterThan(0);
    expect(result.hashtags.every(h => h.startsWith('#'))).toBe(true);
  });

  it('generateVariationsAI falls back to Magic remix variations', async () => {
    const result = await generateVariationsAI('Grow your empire on autopilot', 'Instagram', 2);
    expect(result.source).toBe('on-device');
    expect(result.variations).toHaveLength(2);
    expect(result.variations.every(v => v.length > 10)).toBe(true);
  });

  it('generateBatchContentAI returns one result per platform', async () => {
    const results = await generateBatchContentAI(
      'Q-Empire',
      'AI-powered social media automation',
      'professional',
      [
        { id: 'instagram', name: 'Instagram', maxChars: 2200 },
        { id: 'twitter', name: 'X / Twitter', maxChars: 280 },
      ],
      'growth'
    );
    expect(results).toHaveLength(2);
    expect(results.map(r => r.platformId)).toEqual(['instagram', 'twitter']);
    expect(results.every(r => r.source === 'on-device')).toBe(true);
    expect(results[1].content.length).toBeLessThanOrEqual(280);
  });
});

describe('aiContent with a configured provider', () => {
  it('generateCaption uses the provider and reports its id', async () => {
    setExtra({ ...DEFAULT_EXTRA, aiProviders: { openai: 'sk-test' } });
    (global.fetch as jest.Mock).mockImplementation(() =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({
            choices: [
              {
                message: {
                  content: 'Empire growth starts now — automate everything. #AI #Growth #Empire',
                },
              },
            ],
          }),
        text: () => Promise.resolve(''),
        headers: new Headers(),
      })
    );

    const result = await generateCaption(CAPTION_REQ);
    expect(result.source).toBe('ai');
    expect(result.providerId).toBe('openai');
    expect(result.content).toContain('Empire growth starts now');
    expect(result.hashtags).toContain('#AI');
  });

  it('generateCaption falls back on-device when the provider call fails', async () => {
    setExtra({ ...DEFAULT_EXTRA, aiProviders: { openai: 'sk-test' } });
    (global.fetch as jest.Mock).mockImplementation(() =>
      Promise.resolve({
        ok: false,
        status: 503,
        json: () => Promise.resolve({}),
        text: () => Promise.resolve('unavailable'),
        headers: new Headers(),
      })
    );

    const result = await generateCaption(CAPTION_REQ);
    expect(result.source).toBe('on-device');
    expect(result.content.length).toBeGreaterThan(10);
  });
});

describe('mapToneToMagic', () => {
  it('maps brand tones onto Magic tones', () => {
    expect(mapToneToMagic('professional')).toBe('expert');
    expect(mapToneToMagic('luxury')).toBe('luxury');
    expect(mapToneToMagic('playful')).toBe('playful');
    expect(mapToneToMagic('casual')).toBe('playful');
    expect(mapToneToMagic('friendly')).toBe('playful');
    expect(mapToneToMagic('authoritative')).toBe('bold');
    expect(mapToneToMagic('edgy')).toBe('bold');
    expect(mapToneToMagic('mystical')).toBe('mystical');
    expect(mapToneToMagic('something-else')).toBe('expert');
  });
});
