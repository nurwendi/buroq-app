import React from 'react';
import { StyleSheet, View, Dimensions, StyleProp, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';

interface CyberGlowBackgroundProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

const { width, height } = Dimensions.get('window');

export default function CyberGlowBackground({ children, style }: CyberGlowBackgroundProps) {
  const { isDark } = useTheme();

  if (!isDark) {
    return (
      <View style={[styles.container, { backgroundColor: '#f8fafc' }, style]}>
        {/* Subtle light mesh accent */}
        <View style={styles.lightOrb1} pointerEvents="none">
          <LinearGradient
            colors={['rgba(99, 102, 241, 0.08)', 'rgba(192, 38, 211, 0.04)', 'transparent']}
            style={styles.orbFill}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />
        </View>
        <View style={styles.lightOrb2} pointerEvents="none">
          <LinearGradient
            colors={['rgba(6, 182, 212, 0.07)', 'transparent']}
            style={styles.orbFill}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
          />
        </View>
        {children}
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: '#070814' }, style]}>
      {/* Base Cosmic Gradient */}
      <LinearGradient
        colors={['#070814', '#0b0c1e', '#070814']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        pointerEvents="none"
      />

      {/* Top Aurora Glow: Neon Fuchsia & Purple Mesh */}
      <View style={styles.topOrb} pointerEvents="none">
        <LinearGradient
          colors={['rgba(192, 38, 211, 0.28)', 'rgba(124, 58, 237, 0.20)', 'transparent']}
          style={styles.orbFill}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.8, y: 1 }}
        />
      </View>

      {/* Mid Accent: Electric Purple / Indigo glow */}
      <View style={styles.midOrb} pointerEvents="none">
        <LinearGradient
          colors={['rgba(139, 92, 246, 0.22)', 'rgba(59, 130, 246, 0.14)', 'transparent']}
          style={styles.orbFill}
          start={{ x: 0, y: 0.3 }}
          end={{ x: 1, y: 0.7 }}
        />
      </View>

      {/* Bottom Accent: Deep Cyan & Electric Blue */}
      <View style={styles.bottomOrb} pointerEvents="none">
        <LinearGradient
          colors={['rgba(6, 182, 212, 0.18)', 'rgba(37, 99, 235, 0.12)', 'transparent']}
          style={styles.orbFill}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
        />
      </View>

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  topOrb: {
    position: 'absolute',
    top: -height * 0.12,
    right: -width * 0.2,
    width: width * 1.25,
    height: height * 0.55,
    borderRadius: (height * 0.55) / 2,
    opacity: 0.85,
  },
  midOrb: {
    position: 'absolute',
    top: height * 0.25,
    left: -width * 0.3,
    width: width * 1.1,
    height: height * 0.45,
    borderRadius: (height * 0.45) / 2,
    opacity: 0.65,
  },
  bottomOrb: {
    position: 'absolute',
    bottom: -height * 0.1,
    right: -width * 0.1,
    width: width * 1.15,
    height: height * 0.45,
    borderRadius: (height * 0.45) / 2,
    opacity: 0.75,
  },
  lightOrb1: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: width * 0.9,
    height: height * 0.4,
    borderRadius: (height * 0.4) / 2,
  },
  lightOrb2: {
    position: 'absolute',
    bottom: 50,
    left: -50,
    width: width * 0.8,
    height: height * 0.35,
    borderRadius: (height * 0.35) / 2,
  },
  orbFill: {
    flex: 1,
    borderRadius: 9999,
  },
});
