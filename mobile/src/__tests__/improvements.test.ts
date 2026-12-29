import * as Linking from 'expo-linking';
import { renderHook, act } from '@testing-library/react-native';
import { useContentStore, Post } from '@/store/contentStore';
import { useNotificationStore } from '@/store/notificationStore';
import { parseDeepLink } from '@/utils/deepLinks';
import {
  cleanGeneratedText,
  countCharacters,
  extractHashtags,
  normalizeHashtagInput,
  truncateText,
} from '@/utils/text';
import { formatRelativeTime } from '@/utils/time';

function makePost(overrides: Partial<Post> = {}): Post {
  const now = new Date().toISOString();
  return {
    id: '1',
    batchId: 'batch-1',
    platformId: 'twitter',
    platformName: 'X/Twitter',
    content: 'Test post',
    hashtags: [],
    characterCount: 9,
    engagementScore: 0,
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe('text utils', () => {
  it('extractHashtags dedupes and respects the limit', () => {
    expect(extractHashtags('Love #AI and #Growth, more #AI!')).toEqual(['#AI', '#Growth']);
    expect(extractHashtags('#One #Two #Three', 2)).toEqual(['#One', '#Two']);
    expect(extractHashtags('no tags here')).toEqual([]);
  });

  it('truncateText cuts on a word boundary when sensible', () => {
    const text = 'word '.repeat(50).trim();
    const out = truncateText(text, 40);
    expect(out.length).toBeLessThanOrEqual(40);
    expect(out.endsWith('word')).toBe(true);
    expect(truncateText('short', 40)).toBe('short');
    expect(truncateText('anything', 0)).toBe('');
  });

  it('cleanGeneratedText strips code fences and collapses blank lines', () => {
    const raw = '```\nHello empire\n\n\n\nSecond line\n```';
    expect(cleanGeneratedText(raw)).toBe('Hello empire\n\nSecond line');
    expect(cleanGeneratedText('x'.repeat(300), 100)).toHaveLength(100);
  });

  it('normalizeHashtagInput cleans free-form input', () => {
    expect(normalizeHashtagInput('AI, #Growth marketing #AI')).toEqual([
      '#AI',
      '#Growth',
      '#marketing',
    ]);
    expect(normalizeHashtagInput('')).toEqual([]);
    expect(normalizeHashtagInput('#')).toEqual([]);
  });

  it('countCharacters counts code points', () => {
    expect(countCharacters('abc')).toBe(3);
    expect(countCharacters('a🚀b')).toBe(3);
  });
});

describe('formatRelativeTime', () => {
  const now = new Date('2026-01-15T12:00:00.000Z');

  it('formats recent timestamps relatively', () => {
    expect(formatRelativeTime('2026-01-15T11:59:30.000Z', now)).toBe('Just now');
    expect(formatRelativeTime('2026-01-15T11:45:00.000Z', now)).toBe('15m ago');
    expect(formatRelativeTime('2026-01-15T09:00:00.000Z', now)).toBe('3h ago');
    expect(formatRelativeTime('2026-01-13T12:00:00.000Z', now)).toBe('2d ago');
  });

  it('falls back to a date for old timestamps and handles invalid input', () => {
    const old = formatRelativeTime('2025-12-01T12:00:00.000Z', now);
    expect(old).not.toContain('ago');
    expect(old.length).toBeGreaterThan(0);
    expect(formatRelativeTime('not-a-date', now)).toBe('');
  });
});

describe('parseDeepLink', () => {
  const parseMock = Linking.parse as unknown as jest.Mock;

  it('parses promo links with a query code', () => {
    parseMock.mockReturnValue({ path: 'promo', queryParams: { code: 'WELCOME50' } });
    expect(parseDeepLink('qempire://promo?code=WELCOME50')).toEqual({
      type: 'promo',
      code: 'WELCOME50',
    });
  });

  it('parses referral links with the code as a path segment', () => {
    parseMock.mockReturnValue({ path: 'referral/ABC123', queryParams: {} });
    expect(parseDeepLink('qempire://referral/ABC123')).toEqual({
      type: 'referral',
      code: 'ABC123',
    });
  });

  it('returns unknown for unrelated links', () => {
    parseMock.mockReturnValue({ path: 'dashboard', queryParams: {} });
    expect(parseDeepLink('qempire://dashboard')).toEqual({
      type: 'unknown',
      path: 'dashboard',
    });
  });
});

describe('content store improvements', () => {
  beforeEach(() => {
    const { result } = renderHook(() => useContentStore());
    act(() => {
      result.current.posts.forEach(p => result.current.removePost(p.id));
      result.current.clearQueue();
    });
  });

  it('addPosts dedupes posts by id', () => {
    const { result } = renderHook(() => useContentStore());
    act(() => {
      result.current.addPosts([makePost()]);
      result.current.addPosts([makePost()]);
    });
    expect(result.current.posts).toHaveLength(1);
  });

  it('queuePost never queues the same post twice', () => {
    const { result } = renderHook(() => useContentStore());
    act(() => {
      result.current.addPosts([makePost()]);
      result.current.queuePost('1');
      result.current.queuePost('1');
    });
    expect(result.current.queue).toHaveLength(1);
    expect(result.current.posts[0].status).toBe('queued');
  });

  it('queuePost refuses already-published posts', () => {
    const { result } = renderHook(() => useContentStore());
    act(() => {
      result.current.addPosts([makePost({ status: 'published' })]);
      result.current.queuePost('1');
    });
    expect(result.current.queue).toHaveLength(0);
  });

  it('publishPost stores the published version in history', async () => {
    const { result } = renderHook(() => useContentStore());
    act(() => {
      result.current.addPosts([makePost()]);
    });
    await act(async () => {
      await result.current.publishPost('1');
    });
    expect(result.current.posts[0].status).toBe('published');
    expect(result.current.history).toHaveLength(1);
    expect(result.current.history[0].status).toBe('published');
    expect(result.current.history[0].publishedAt).toBeTruthy();
  });
});

describe('notification store improvements', () => {
  beforeEach(() => {
    const { result } = renderHook(() => useNotificationStore());
    act(() => {
      result.current.clearAll();
    });
  });

  it('unreadCount stays accurate when the 100-item cap drops unread items', () => {
    const { result } = renderHook(() => useNotificationStore());
    act(() => {
      for (let i = 0; i < 105; i++) {
        result.current.addNotification({
          type: 'info',
          title: `N${i}`,
          message: 'bulk',
        });
      }
    });
    expect(result.current.notifications).toHaveLength(100);
    expect(result.current.unreadCount).toBe(100);
    expect(result.current.unreadCount).toBe(
      result.current.notifications.filter(n => !n.read).length
    );
  });
});
