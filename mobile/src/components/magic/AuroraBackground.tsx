import React, { useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Dimensions,
  Easing,
} from 'react-native';
import { useCurrentAura, useMagicStore } from '@/store/magicStore';
import { intensityToParticles } from '@/constants/magicThemes';

const { width, height } = Dimensions.get('window');

interface BlobProps {
  color: string;
  size: number;
  x: number;
  y: number;
  duration: number;
  opacity: number;
}

function AuroraBlob({ color, size, x, y, duration, opacity }: BlobProps) {
  const drift = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, { toValue: 1, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(drift, { toValue: 0, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: duration * 0.8, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: duration * 0.8, useNativeDriver: true }),
      ])
    );
    loop.start();
    pulseLoop.start();
    return () => {
      loop.stop();
      pulseLoop.stop();
    };
  }, [drift, pulse, duration]);

  const translateX = drift.interpolate({ inputRange: [0, 1], outputRange: [-60, 60] });
  const translateY = drift.interpolate({ inputRange: [0, 1], outputRange: [30, -30] });
  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] });

  return (
    <Animated.View
      style={[
        styles.blob,
        {
          width: size,
          height: size,
          left: x - size / 2,
          top: y - size / 2,
          backgroundColor: color,
          opacity,
          transform: [{ translateX }, { translateY }, { scale }],
        },
      ]}
    />
  );
}

interface SparkleProps {
  color: string;
  x: number;
  y: number;
  delay: number;
  size: number;
}

function Sparkle({ color, x, y, delay, size }: SparkleProps) {
  const twinkle = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(twinkle, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(twinkle, { toValue: 0, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [twinkle, delay]);

  return (
    <Animated.View
      style={[
        styles.sparkle,
        {
          left: x,
          top: y,
          width: size,
          height: size,
          backgroundColor: color,
          opacity: twinkle,
        },
      ]}
    />
  );
}

/**
 * Magical animated background: drifting aurora blobs + twinkling sparkles.
 * Colors follow the aura selected in Magic Settings.
 */
export default function AuroraBackground() {
  const aura = useCurrentAura();
  const magicIntensity = useMagicStore(s => s.magicIntensity);
  const sparklesEnabled = useMagicStore(s => s.sparklesEnabled);
  const glowEnabled = useMagicStore(s => s.glowEffectsEnabled);

  const particleCount = intensityToParticles(magicIntensity);
  const blobOpacity = 0.10 + (magicIntensity / 100) * 0.15;

  const sparkles = aura.sparkles;
  const sparkleViews = sparklesEnabled
    ? Array.from({ length: particleCount }, (_, i) => ({
        key: `sp-${i}`,
        color: sparkles[i % sparkles.length],
        x: (i * 97 + 31) % width,
        y: (i * 53 + 17) % height,
        delay: (i * 137) % 1400,
        size: (i % 3) + 1.5,
      }))
    : [];

  return (
    <View style={styles.container} pointerEvents="none">
      {glowEnabled && (
        <>
          <AuroraBlob
            color={aura.background[2]}
            size={Math.max(width, height) * 0.9}
            x={width * 0.2}
            y={height * 0.2}
            duration={9000 / aura.energy}
            opacity={blobOpacity}
          />
          <AuroraBlob
            color={aura.accent}
            size={Math.max(width, height) * 0.7}
            x={width * 0.85}
            y={height * 0.35}
            duration={12000 / aura.energy}
            opacity={blobOpacity * 0.8}
          />
          <AuroraBlob
            color={aura.accentAlt}
            size={Math.max(width, height) * 0.55}
            x={width * 0.5}
            y={height * 0.85}
            duration={15000 / aura.energy}
            opacity={blobOpacity * 0.7}
          />
        </>
      )}
      {sparkleViews.map(({ key, ...s }) => (
        <Sparkle key={key} {...s} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  blob: {
    position: 'absolute',
    borderRadius: 9999,
  },
  sparkle: {
    position: 'absolute',
    borderRadius: 4,
  },
});
