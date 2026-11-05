import React from 'react';
import { StyleSheet, View, StyleProp, ViewStyle, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import AnimatedPressable from './AnimatedPressable';
import { useTheme } from '../context/ThemeContext';

interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  interactive?: boolean;
  borderGlowColor?: string;
  padding?: number;
}

export default function GlassCard({
  children,
  style,
  onPress,
  interactive = false,
  borderGlowColor,
  padding = 16,
}: GlassCardProps) {
  const { isDark, colors } = useTheme();

  const containerStyle: ViewStyle = {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: borderGlowColor || (isDark ? 'rgba(255, 255, 255, 0.12)' : colors.border),
    backgroundColor: isDark ? 'rgba(16, 20, 38, 0.72)' : colors.card,
    overflow: 'hidden',
    padding,
    ...Platform.select({
      ios: {
        shadowColor: isDark ? '#7c3aed' : '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: isDark ? 0.2 : 0.06,
        shadowRadius: 14,
      },
      android: {
        elevation: 4,
      },
    }),
  };

  if (interactive && onPress) {
    return (
      <AnimatedPressable onPress={onPress} style={[containerStyle, style]}>
        {children}
      </AnimatedPressable>
    );
  }

  return <View style={[containerStyle, style]}>{children}</View>;
}
