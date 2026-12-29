import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  [key: string]: unknown;
}

export interface PromoCodeValidation {
  valid: boolean;
  tier?: 'basic' | 'pro' | 'elite';
  discount?: number;
  duration?: number;
}

// Public promo codes — these are displayed to users in PromoCodeScreen.
const PROMO_CODES: Record<string, { tier: 'basic' | 'pro' | 'elite'; discount: number; duration: number }> = {
  WELCOME50: { tier: 'basic', discount: 0.5, duration: 30 },
  PROTRIAL: { tier: 'pro', discount: 1, duration: 14 },
  ELITE2024: { tier: 'elite', discount: 0.25, duration: 7 },
  LAUNCH: { tier: 'pro', discount: 0.3, duration: 30 },
  FRIEND: { tier: 'basic', discount: 0.2, duration: 30 },
};

export function validatePromoCode(code: string): PromoCodeValidation {
  const promo = PROMO_CODES[code.trim().toUpperCase()];
  if (!promo) return { valid: false };
  return { valid: true, ...promo };
}

export function validateMasterCode(code: string): boolean {
  // Master code is injected at build time via app.json "extra" (masterCode),
  // following the admin-credentials pattern in AdminLoginScreen. Never hardcoded.
  // If none is configured for this build, no master code is valid.
  const configured = (Constants.expoConfig?.extra?.masterCode as string | undefined) ?? '';
  return configured.length > 0 && code.trim() === configured;
}

interface AuthState {
  // User auth
  isAuthenticated: boolean;
  user: AuthUser | null;
  token: string | null;
  hasCompletedOnboarding: boolean;

  isLoading: boolean;
  error: string | null;
  clearError: () => void;

  // Admin auth
  isAdmin: boolean;
  adminToken: string | null;

  // Actions
  login: (user: AuthUser, token: string) => void;
  logout: () => void;
  completeOnboarding: () => void;
  resetOnboarding: () => void;
  initializeAuth: () => Promise<void>;

  // Admin actions
  adminLogin: () => void;
  adminLogout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      isLoading: false,
      error: null,
      clearError: () => set({ error: null }),
      user: null,
      token: null,
      hasCompletedOnboarding: false,
      isAdmin: false,
      adminToken: null,

      login: (user, token) => {
        set({ isAuthenticated: true, user, token });
      },

      logout: () => {
        set({ isAuthenticated: false, user: null, token: null, isAdmin: false, adminToken: null });
      },

      completeOnboarding: () => {
        set({ hasCompletedOnboarding: true });
      },

      resetOnboarding: () => {
        set({ hasCompletedOnboarding: false });
      },

      initializeAuth: async () => {
        // Check for stored auth state
        // In a real app, validate token with backend
        try {
          const storedToken = await AsyncStorage.getItem('auth_token');
          const storedAdminToken = await AsyncStorage.getItem('admin_token');

          if (storedAdminToken) {
            set({ isAdmin: true, adminToken: storedAdminToken });
          }

          if (storedToken) {
            // Validate token here in production
            set({ isAuthenticated: true, token: storedToken });
          }
        } catch (error) {
          // Storage can be unavailable (e.g. corrupted) — start signed out
          // instead of crashing app startup.
          console.warn('Failed to restore auth state:', error);
        }
      },

      adminLogin: () => {
        const adminToken = 'admin_' + Date.now();
        AsyncStorage.setItem('admin_token', adminToken);
        set({ isAdmin: true, adminToken, isAuthenticated: true });
      },

      adminLogout: () => {
        AsyncStorage.removeItem('admin_token');
        set({ isAdmin: false, adminToken: null, isAuthenticated: false, user: null, token: null });
      },
    }),
    {
      name: 'qempire-auth-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        isAuthenticated: state.isAuthenticated,
        user: state.user,
        token: state.token,
        isAdmin: state.isAdmin,
        adminToken: state.adminToken,
      }),
    }
  )
);
