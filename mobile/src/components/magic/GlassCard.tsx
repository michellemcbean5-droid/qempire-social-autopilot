import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { useCurrentAura, useMagicStore } from '@/store/magicStore';
import { intensityToGlowOpacity } from '@/constants/magicThemes';

interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Stronger glow on the aura accent color */
  accentGlow?: boolean;
  /** Optional label so screen readers can announce the card as one unit. */
  accessibilityLabel?: string;
}

/**
 * Glassmorphism card with an aura-tinted glow border.
 * Uses layered translucency so it works on every device without native blur deps.
 */
export default function GlassCard({ children, style, accentGlow = false, accessibilityLabel }: GlassCardProps) {
  const aura = useCurrentAura();
  const magicIntensity = useMagicStore(s => s.magicIntensity);
  const glowEnabled = useMagicStore(s => s.glowEffectsEnabled);

  const glowOpacity = glowEnabled ? intensityToGlowOpacity(magicIntensity) : 0;

  return (
    <View
      style={[styles.outer, style]}
      accessible={!!accessibilityLabel}
      accessibilityLabel={accessibilityLabel}
    >
      <View
        style={[
          styles.glow,
          {
            backgroundColor: accentGlow ? aura.accent : aura.accentAlt,
            opacity: glowOpacity * 0.25,
          },
        ]}
      />
      <View
        style={[
          styles.card,
          { borderColor: `${aura.accent}${glowEnabled ? '55' : '22'}` },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'relative',
    borderRadius: 18,
    overflow: 'hidden',
  },
  glow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 18,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    backgroundColor: 'rgba(18, 18, 46, 0.72)',
    padding: 16,
  },
});
