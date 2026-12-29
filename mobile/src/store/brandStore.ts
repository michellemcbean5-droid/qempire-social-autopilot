import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface BrandProfile {
  url: string;
  brandName: string;
  description: string;
  keywords: string[];
  tone: string;
  productsServices: string[];
  targetAudience: string;
  contentThemes: string[];
  colorScheme: string[];
  socialLinks: { platform: string; url: string }[];
  lastAnalyzed: string;
}

interface BrandState {
  profile: BrandProfile | null;
  isAnalyzing: boolean;
  analysisError: string | null;
  
  // Actions
  setProfile: (profile: BrandProfile) => void;
  clearProfile: () => void;
  setAnalyzing: (isAnalyzing: boolean) => void;
  setError: (error: string | null) => void;
  updateProfile: (updates: Partial<BrandProfile>) => void;
}

export const useBrandStore = create<BrandState>()(
  persist(
    (set, get) => ({
      profile: null,
      isAnalyzing: false,
      analysisError: null,

      setProfile: (profile) => {
        set({ profile, isAnalyzing: false, analysisError: null });
      },

      clearProfile: () => {
        set({ profile: null, isAnalyzing: false, analysisError: null });
      },

      setAnalyzing: (isAnalyzing) => {
        set({ isAnalyzing, analysisError: null });
      },

      setError: (error) => {
        set({ analysisError: error, isAnalyzing: false });
      },

      updateProfile: (updates) => {
        const { profile } = get();
        if (profile) {
          // Sanitize list fields on the way in: trim blanks and dedupe so
          // repeated analyses can't accumulate junk keywords/themes.
          const cleanList = (list?: string[]) =>
            list
              ? [...new Set(list.map(item => item.trim()).filter(Boolean))]
              : undefined;
          const sanitized: Partial<BrandProfile> = { ...updates };
          const keywords = cleanList(updates.keywords);
          if (keywords) sanitized.keywords = keywords;
          const themes = cleanList(updates.contentThemes);
          if (themes) sanitized.contentThemes = themes;
          const products = cleanList(updates.productsServices);
          if (products) sanitized.productsServices = products;
          set({ profile: { ...profile, ...sanitized } });
        }
      },
    }),
    {
      name: 'brand-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
