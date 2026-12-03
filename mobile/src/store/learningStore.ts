import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  FeedbackEntry,
  PreferenceProfile,
  computeProfile,
} from '@/services/magic/learningEngine';

interface LearningState {
  entries: FeedbackEntry[];

  addFeedback: (entry: Omit<FeedbackEntry, 'id' | 'timestamp'>) => void;
  clear: () => void;
}

export const useLearningStore = create<LearningState>()(
  persist(
    (set, get) => ({
      entries: [],

      addFeedback: (entry) => {
        const full: FeedbackEntry = {
          ...entry,
          id: `fb-${Date.now()}-${Math.round(Math.random() * 1e6)}`,
          timestamp: Date.now(),
        };
        set({ entries: [full, ...get().entries].slice(0, 500) });
      },

      clear: () => set({ entries: [] }),
    }),
    {
      name: 'learning-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

/** Selector: the learned preference profile. */
export function selectProfile(state: { entries: FeedbackEntry[] }): PreferenceProfile {
  return computeProfile(state.entries);
}
