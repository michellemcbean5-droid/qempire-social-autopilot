import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  MAGIC_AURAS,
  DEFAULT_AURA_ID,
  getAuraById,
  MagicAura,
} from '@/constants/magicThemes';

export interface MagicSettingsState {
  auraId: string;
  /** 0..100 — particle density & glow strength */
  magicIntensity: number;
  sparklesEnabled: boolean;
  glowEffectsEnabled: boolean;
  hapticsEnabled: boolean;
  entranceAnimationsEnabled: boolean;

  setAura: (auraId: string) => void;
  setMagicIntensity: (value: number) => void;
  toggleSparkles: () => void;
  toggleGlowEffects: () => void;
  toggleHaptics: () => void;
  toggleEntranceAnimations: () => void;
  resetToDefaults: () => void;
}

const DEFAULTS = {
  auraId: DEFAULT_AURA_ID,
  magicIntensity: 60,
  sparklesEnabled: true,
  glowEffectsEnabled: true,
  hapticsEnabled: true,
  entranceAnimationsEnabled: true,
};

export const useMagicStore = create<MagicSettingsState>()(
  persist(
    (set) => ({
      ...DEFAULTS,

      setAura: (auraId) => {
        if (MAGIC_AURAS.some(a => a.id === auraId)) {
          set({ auraId });
        }
      },

      setMagicIntensity: (value) => {
        // Guard against NaN from slider edge cases — NaN would poison
        // every intensity-derived render value.
        if (!Number.isFinite(value)) return;
        set({ magicIntensity: Math.max(0, Math.min(100, Math.round(value))) });
      },

      toggleSparkles: () => set(s => ({ sparklesEnabled: !s.sparklesEnabled })),
      toggleGlowEffects: () => set(s => ({ glowEffectsEnabled: !s.glowEffectsEnabled })),
      toggleHaptics: () => set(s => ({ hapticsEnabled: !s.hapticsEnabled })),
      toggleEntranceAnimations: () =>
        set(s => ({ entranceAnimationsEnabled: !s.entranceAnimationsEnabled })),

      resetToDefaults: () => set({ ...DEFAULTS }),
    }),
    {
      name: 'magic-settings-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

/** Convenience hook: the currently selected aura. */
export function useCurrentAura(): MagicAura {
  const auraId = useMagicStore(s => s.auraId);
  return getAuraById(auraId);
}
