import { LITE_MODE } from '../utils/liteMode';
import React from 'react';
import { View, StyleProp, ViewStyle, Platform } from 'react-native';
import AnimatedPressable from './AnimatedPressable';
import { useTheme } from '../context/ThemeContext';
import { BORDER_RADIUS } from '../constants/theme';

interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  interactive?: boolean;
  borderGlowColor?: string;
  padding?: number;
}

/**
 * Kartu standar aplikasi (nama dipertahankan agar kompatibel).
 * Latar solid + border tipis + bayangan lembut. borderGlowColor dipakai sebagai warna border aksen.
 */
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
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: borderGlowColor || colors.border,
    backgroundColor: colors.card,
    overflow: 'hidden',
    padding,
    ...Platform.select({
      ios: {
        shadowColor: '#0f172a',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: isDark ? 0 : 0.06,
        shadowRadius: 8,
      },
      android: {
        elevation: isDark || LITE_MODE ? 0 : 2, // mode ringan: tanpa bayangan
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
