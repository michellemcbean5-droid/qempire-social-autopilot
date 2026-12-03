import {
  computeProfile,
  scoreVariation,
  rankByLearning,
  learnedHashtags,
  FeedbackEntry,
} from '@/services/magic/learningEngine';
import { act } from '@testing-library/react-native';
import { useLearningStore, selectProfile } from '@/store/learningStore';

const mk = (tone: string, hook: string, rating: 1 | -1, hashtags = ['#x']): FeedbackEntry => ({
  id: Math.random().toString(36),
  platform: 'Instagram',
  tone,
  hook,
  rating,
  hashtags,
  timestamp: Date.now(),
});

describe('Learning Engine', () => {
  it('returns an empty profile with no feedback', () => {
    const p = computeProfile([]);
    expect(p.totalFeedback).toBe(0);
    expect(p.favoriteTone).toBeNull();
  });

  it('learns the favorite tone from thumbs up', () => {
    const p = computeProfile([
      mk('bold', 'Stop scrolling.', 1, ['#AI']),
      mk('bold', 'This changes everything.', 1),
      mk('luxury', 'Quiet luxury.', -1),
      mk('playful', 'Okay but hear me out…', 1),
    ]);
    expect(p.totalFeedback).toBe(4);
    expect(p.positive).toBe(3);
    expect(p.favoriteTone).toBe('bold');
    expect(p.topHooks[0]).toBeTruthy();
    expect(p.topHashtags).toContain('#x');
    expect(p.avgRating).toBe(0.5);
  });

  it('ranks learned-favorite variations first', () => {
    const p = computeProfile([mk('bold', 'Stop scrolling.', 1)]);
    const ranked = rankByLearning(
      [
        { hook: 'Quiet luxury.', hashtags: [], tone: 'luxury' },
        { hook: 'Stop scrolling.', hashtags: ['#x'], tone: 'bold' },
      ],
      p
    );
    expect(ranked[0].hook).toBe('Stop scrolling.');
    expect(
      scoreVariation({ hook: 'Stop scrolling.', hashtags: ['#x'], tone: 'bold' }, p)
    ).toBeGreaterThan(
      scoreVariation({ hook: 'Quiet luxury.', hashtags: [], tone: 'luxury' }, p)
    );
  });

  it('falls back to default hashtags without feedback', () => {
    expect(learnedHashtags(computeProfile([]), ['#fb'])[0]).toBe('#fb');
  });
});

describe('Learning Store', () => {
  beforeEach(() => {
    act(() => useLearningStore.getState().clear());
  });

  it('stores feedback and derives the profile', () => {
    act(() => {
      useLearningStore.getState().addFeedback({
        platform: 'TikTok', tone: 'bold', hook: 'Stop scrolling.', rating: 1, hashtags: ['#viral'],
      });
    });
    const state = useLearningStore.getState();
    expect(state.entries).toHaveLength(1);
    expect(selectProfile(state).favoriteTone).toBe('bold');
    expect(selectProfile(state).topHashtags).toContain('#viral');
  });
});
