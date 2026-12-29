import { renderHook, act } from '@testing-library/react-native';
import { useAuthStore } from '@/store/authStore';
import { useSubscriptionStore } from '@/store/subscriptionStore';
import { usePlatformStore, Platform } from '@/store/platformStore';
import { useContentStore, Post } from '@/store/contentStore';
import { useNotificationStore } from '@/store/notificationStore';
import { useBrandStore, BrandProfile } from '@/store/brandStore';

const TEST_USER = { id: 'user-1', email: 'test@example.com', name: 'Test User' };

function makePost(overrides: Partial<Post> = {}): Post {
  const now = new Date().toISOString();
  return {
    id: '1',
    batchId: 'batch-1',
    platformId: 'twitter',
    platformName: 'X/Twitter',
    content: 'Test post',
    hashtags: [],
    characterCount: 'Test post'.length,
    engagementScore: 0,
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function makePlatform(overrides: Partial<Platform> = {}): Platform {
  return {
    id: 'twitter',
    name: 'X/Twitter',
    emoji: '🐦',
    connected: false,
    status: 'disconnected',
    postsToday: 0,
    totalPosts: 0,
    ...overrides,
  };
}

describe('Auth Store', () => {
  beforeEach(() => {
    const { result } = renderHook(() => useAuthStore());
    act(() => {
      result.current.logout();
    });
  });

  it('should initialize with unauthenticated state', () => {
    const { result } = renderHook(() => useAuthStore());
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
  });

  it('should login successfully', () => {
    const { result } = renderHook(() => useAuthStore());

    act(() => {
      result.current.login(TEST_USER, 'token-123');
    });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user?.email).toBe('test@example.com');
    expect(result.current.user?.name).toBe('Test User');
    expect(result.current.token).toBe('token-123');
  });

  it('should logout and clear state', () => {
    const { result } = renderHook(() => useAuthStore());

    act(() => {
      result.current.login(TEST_USER, 'token-123');
    });
    expect(result.current.isAuthenticated).toBe(true);

    act(() => {
      result.current.logout();
    });
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
  });

  it('should update the stored user profile', () => {
    const { result } = renderHook(() => useAuthStore());

    // The real store has no updateProfile action; the stored user is
    // replaced by logging in with the updated user object.
    act(() => {
      result.current.login(TEST_USER, 'token-123');
      result.current.login({ ...TEST_USER, name: 'Updated Name' }, 'token-123');
    });

    expect(result.current.user?.name).toBe('Updated Name');
    expect(result.current.user?.email).toBe('test@example.com');
    expect(result.current.isAuthenticated).toBe(true);
  });
});

describe('Subscription Store', () => {
  beforeEach(() => {
    const { result } = renderHook(() => useSubscriptionStore());
    act(() => {
      result.current.cancelSubscription();
      result.current.setTier('free');
    });
  });

  it('should default to free tier', () => {
    const { result } = renderHook(() => useSubscriptionStore());
    expect(result.current.currentTier).toBe('free');
    expect(result.current.isPremium).toBe(false);
  });

  it('should upgrade to basic tier', () => {
    const { result } = renderHook(() => useSubscriptionStore());

    act(() => {
      result.current.setTier('basic');
    });

    expect(result.current.currentTier).toBe('basic');
    expect(result.current.isPremium).toBe(true);
    expect(result.current.getLimits().maxPlatforms).toBe(10);
  });

  it('should upgrade to pro tier', () => {
    const { result } = renderHook(() => useSubscriptionStore());

    act(() => {
      result.current.setTier('pro');
    });

    expect(result.current.currentTier).toBe('pro');
    expect(result.current.getLimits().maxPlatforms).toBe(25);
    expect(result.current.getLimits().teamMembers).toBe(3);
  });

  it('should upgrade to elite tier', () => {
    const { result } = renderHook(() => useSubscriptionStore());

    act(() => {
      result.current.setTier('elite');
    });

    expect(result.current.currentTier).toBe('elite');
    expect(result.current.getLimits().maxPlatforms).toBe(25);
    expect(result.current.getLimits().teamMembers).toBe(10);
  });

  it('should check feature availability', () => {
    const { result } = renderHook(() => useSubscriptionStore());

    expect(result.current.canUseFeature('autopilotEnabled')).toBe(false);
    expect(result.current.canUseFeature('advancedAnalytics')).toBe(false);

    act(() => {
      result.current.setTier('pro');
    });

    expect(result.current.canUseFeature('autopilotEnabled')).toBe(true);
    expect(result.current.canUseFeature('advancedAnalytics')).toBe(true);
  });

  it('should apply promo code', () => {
    const { result } = renderHook(() => useSubscriptionStore());

    let outcome: { success: boolean; message: string } | undefined;
    act(() => {
      outcome = result.current.applyPromoCode('WELCOME50');
    });

    expect(outcome?.success).toBe(true);
    expect(result.current.promoCodeApplied).toBe('WELCOME50');
    expect(result.current.discountApplied).toBe(0.5);
    expect(result.current.currentTier).toBe('basic');
    expect(result.current.isPremium).toBe(true);
  });

  it('should expose the AI generation allowance for the current tier', () => {
    const { result } = renderHook(() => useSubscriptionStore());

    // The real store tracks AI usage as a per-tier daily allowance in the
    // tier limits rather than a mutable generation counter.
    expect(result.current.getLimits().aiGenerationsPerDay).toBe(10);

    act(() => {
      result.current.setTier('pro');
    });

    expect(result.current.getLimits().aiGenerationsPerDay).toBe(200);
  });
});

describe('Platform Store', () => {
  beforeEach(() => {
    const { result } = renderHook(() => usePlatformStore());
    act(() => {
      // Restore the shipped default list to a pristine, disconnected state.
      result.current.setPlatforms(
        result.current.platforms.map((p) => ({
          ...p,
          connected: false,
          status: 'disconnected' as const,
          credentials: undefined,
          errorMessage: undefined,
          postsToday: 0,
          totalPosts: 0,
        }))
      );
    });
  });

  it('should initialize with the default platforms', () => {
    const { result } = renderHook(() => usePlatformStore());
    expect(result.current.platforms).toHaveLength(25);
    expect(result.current.platforms.map((p) => p.id)).toContain('twitter');
    expect(result.current.getConnectedCount()).toBe(0);
  });

  it('should set the platform list', () => {
    const { result } = renderHook(() => usePlatformStore());

    act(() => {
      result.current.setPlatforms([makePlatform()]);
    });

    expect(result.current.platforms).toHaveLength(1);
    expect(result.current.platforms[0].id).toBe('twitter');
    expect(result.current.platforms[0].name).toBe('X/Twitter');
  });

  it('should connect and disconnect a platform', async () => {
    const { result } = renderHook(() => usePlatformStore());

    await act(async () => {
      await result.current.connectPlatform('twitter', { apiKey: 'test-key' });
    });

    const twitter = result.current.platforms.find((p) => p.id === 'twitter');
    expect(twitter?.connected).toBe(true);
    expect(twitter?.status).toBe('active');
    expect(result.current.getConnectedCount()).toBe(1);

    act(() => {
      result.current.disconnectPlatform('twitter');
    });

    const disconnected = result.current.platforms.find((p) => p.id === 'twitter');
    expect(disconnected?.connected).toBe(false);
    expect(disconnected?.status).toBe('disconnected');
    expect(result.current.getConnectedCount()).toBe(0);
  });

  it('should remove a platform from the list', () => {
    const { result } = renderHook(() => usePlatformStore());

    act(() => {
      result.current.setPlatforms([makePlatform()]);
    });
    expect(result.current.platforms).toHaveLength(1);

    act(() => {
      result.current.setPlatforms(
        result.current.platforms.filter((p) => p.id !== 'twitter')
      );
    });

    expect(result.current.platforms).toHaveLength(0);
  });
});

describe('Content Store', () => {
  beforeEach(() => {
    const { result } = renderHook(() => useContentStore());
    act(() => {
      result.current.posts
        .map((p) => p.id)
        .forEach((id) => result.current.removePost(id));
      result.current.clearQueue();
      result.current.setGenerating(false, 0);
    });
  });

  it('should add posts', () => {
    const { result } = renderHook(() => useContentStore());

    act(() => {
      result.current.addPosts([makePost()]);
    });

    expect(result.current.posts).toHaveLength(1);
    expect(result.current.posts[0].content).toBe('Test post');
    expect(result.current.getStats().total).toBe(1);
    expect(result.current.getStats().draft).toBe(1);
  });

  it('should update post status', () => {
    const { result } = renderHook(() => useContentStore());

    act(() => {
      result.current.addPosts([makePost()]);
      result.current.updatePost('1', { status: 'queued' });
    });

    expect(result.current.posts[0].status).toBe('queued');
    expect(result.current.getStats().queued).toBe(1);
  });

  it('should set generating state', () => {
    const { result } = renderHook(() => useContentStore());

    act(() => {
      result.current.setGenerating(true, 0.5);
    });

    expect(result.current.isGenerating).toBe(true);
    expect(result.current.generationProgress).toBe(0.5);
  });
});

describe('Notification Store', () => {
  beforeEach(() => {
    const { result } = renderHook(() => useNotificationStore());
    act(() => {
      result.current.clearAll();
    });
  });

  it('should add notification', () => {
    const { result } = renderHook(() => useNotificationStore());

    act(() => {
      result.current.addNotification({
        type: 'success',
        title: 'Test',
        message: 'Test message',
      });
    });

    expect(result.current.notifications).toHaveLength(1);
    expect(result.current.notifications[0].title).toBe('Test');
  });

  it('should mark notification as read', () => {
    const { result } = renderHook(() => useNotificationStore());

    act(() => {
      result.current.addNotification({
        type: 'success',
        title: 'Test',
        message: 'Test message',
      });
    });

    // Separate act: result.current only refreshes after the first act flushes.
    act(() => {
      result.current.markAsRead(result.current.notifications[0].id);
    });

    expect(result.current.notifications[0].read).toBe(true);
  });

  it('should count unread notifications', () => {
    const { result } = renderHook(() => useNotificationStore());

    act(() => {
      result.current.addNotification({ type: 'success', title: '1', message: 'm' });
      result.current.addNotification({ type: 'warning', title: '2', message: 'm' });
    });

    expect(result.current.unreadCount).toBe(2);
  });
});

describe('Brand Store', () => {
  beforeEach(() => {
    const { result } = renderHook(() => useBrandStore());
    act(() => {
      result.current.clearProfile();
    });
  });

  it('should set profile', () => {
    const { result } = renderHook(() => useBrandStore());

    const profile: BrandProfile = {
      url: 'https://example.com',
      brandName: 'Test Brand',
      description: 'Test description',
      keywords: ['test'],
      tone: 'professional',
      productsServices: ['service1'],
      targetAudience: 'testers',
      contentThemes: ['testing'],
      colorScheme: ['#000000'],
      socialLinks: [],
      lastAnalyzed: new Date().toISOString(),
    };

    act(() => {
      result.current.setProfile(profile);
    });

    expect(result.current.profile?.brandName).toBe('Test Brand');
  });

  it('should set analyzing state', () => {
    const { result } = renderHook(() => useBrandStore());

    act(() => {
      result.current.setAnalyzing(true);
    });

    expect(result.current.isAnalyzing).toBe(true);
  });

  it('should set error', () => {
    const { result } = renderHook(() => useBrandStore());

    act(() => {
      result.current.setError('Analysis failed');
    });

    expect(result.current.analysisError).toBe('Analysis failed');
  });
});
