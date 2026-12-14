import React from 'react';
import { StyleSheet, Text, View, StyleProp, ViewStyle, TextStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { LucideIcon } from 'lucide-react-native';
import AnimatedPressable from './AnimatedPressable';
import { useTheme } from '../context/ThemeContext';

import { palette } from '../theme/palette';
interface NeonPillProps {
  label: string;
  active?: boolean;
  onPress?: () => void;
  icon?: LucideIcon;
  badge?: number | string;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  gradientColors?: readonly [string, string, ...string[]];
}

export default function NeonPill({
  label,
  active = false,
  onPress,
  icon: Icon,
  badge,
  style,
  labelStyle,
  gradientColors = [palette.brand500, palette.brand600],
}: NeonPillProps) {
  const { isDark, colors } = useTheme();

  if (active) {
    return (
      <AnimatedPressable onPress={onPress} style={[styles.pressableWrapper, style]}>
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.activePill}
        >
          {Icon && <Icon size={15} color="#ffffff" style={styles.icon} />}
          <Text style={[styles.activeText, labelStyle]}>{label}</Text>
          {badge !== undefined && badge !== null && (
            <View style={styles.activeBadge}>
              <Text style={styles.activeBadgeText}>{badge}</Text>
            </View>
          )}
        </LinearGradient>
      </AnimatedPressable>
    );
  }

  return (
    <AnimatedPressable onPress={onPress} style={[styles.pressableWrapper, style]}>
      <View
        style={[
          styles.inactivePill,
          {
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
            borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : colors.border,
          },
        ]}
      >
        {Icon && (
          <Icon
            size={15}
            color={isDark ? palette.neutral300 : colors.textSecondary}
            style={styles.icon}
          />
        )}
        <Text
          style={[
            styles.inactiveText,
            { color: isDark ? palette.neutral200 : colors.textSecondary },
            labelStyle,
          ]}
        >
          {label}
        </Text>
        {badge !== undefined && badge !== null && (
          <View
            style={[
              styles.inactiveBadge,
              { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)' },
            ]}
          >
            <Text
              style={[
                styles.inactiveBadgeText,
                { color: isDark ? '#ffffff' : colors.text },
              ]}
            >
              {badge}
            </Text>
          </View>
        )}
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  pressableWrapper: {
    borderRadius: 999,
    marginRight: 8,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
    shadowColor: palette.brand700,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 2,
  },
  inactivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  icon: {
    marginRight: 6,
  },
  activeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.2,
  },
  inactiveText: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  activeBadge: {
    marginLeft: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  activeBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  inactiveBadge: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  inactiveBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
