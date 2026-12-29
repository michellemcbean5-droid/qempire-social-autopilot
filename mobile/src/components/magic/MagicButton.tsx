import React, { useRef } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  Animated,
  StyleProp,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useCurrentAura, useMagicStore } from '@/store/magicStore';
import { intensityToGlowOpacity } from '@/constants/magicThemes';

interface MagicButtonProps {
  title: string;
  onPress: () => void;
  icon?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  variant?: 'primary' | 'ghost';
  /** Defaults to the button title when not provided. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

/**
 * Glowing gradient button with a springy press animation.
 * Colors follow the selected magic aura.
 */
export default function MagicButton({
  title,
  onPress,
  disabled = false,
  style,
  textStyle,
  variant = 'primary',
  accessibilityLabel,
  accessibilityHint,
}: MagicButtonProps) {
  const aura = useCurrentAura();
  const magicIntensity = useMagicStore(s => s.magicIntensity);
  const glowEnabled = useMagicStore(s => s.glowEffectsEnabled);
  const scale = useRef(new Animated.Value(1)).current;

  const glowOpacity = glowEnabled && !disabled ? intensityToGlowOpacity(magicIntensity) : 0;

  const handlePressIn = () => {
    Animated.spring(scale, { toValue: 0.95, useNativeDriver: true, speed: 40 }).start();
  };
  const handlePressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 8 }).start();
  };

  if (variant === 'ghost') {
    return (
      <Animated.View style={[{ transform: [{ scale }] }, style]}>
        <TouchableOpacity
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel ?? title}
          accessibilityHint={accessibilityHint}
          accessibilityState={{ disabled }}
          style={[styles.ghost, { borderColor: `${aura.accent}66` }]}
        >
          <Text style={[styles.ghostText, { color: aura.accent }, textStyle]}>{title}</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      style={[
        {
          transform: [{ scale }],
          shadowColor: aura.accent,
          shadowOpacity: glowOpacity,
          shadowOffset: { width: 0, height: 0 },
          shadowRadius: 16,
          elevation: 8,
        },
        style,
      ]}
    >
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        activeOpacity={0.9}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled }}
      >
        <LinearGradient
          colors={[aura.accent, aura.accentAlt]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.button, disabled && styles.disabled]}
        >
          <Text style={[styles.text, disabled && styles.disabledText]}>{title}</Text>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.4,
  },
  text: {
    color: '#0A0A1A',
    fontWeight: '700',
    fontSize: 16,
    letterSpacing: 0.5,
  },
  disabledText: {
    color: '#6B7280',
  },
  ghost: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostText: {
    fontWeight: '600',
    fontSize: 15,
  },
});
