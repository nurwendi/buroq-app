import React from 'react';
import { StyleSheet, Text, View, StyleProp, ViewStyle, TextStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { LucideIcon } from 'lucide-react-native';
import AnimatedPressable from './AnimatedPressable';
import { useTheme } from '../context/ThemeContext';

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
  gradientColors = ['#d946ef', '#7c3aed'],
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
            color={isDark ? '#cbd5e1' : colors.textSecondary}
            style={styles.icon}
          />
        )}
        <Text
          style={[
            styles.inactiveText,
            { color: isDark ? '#e2e8f0' : colors.textSecondary },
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
    borderRadius: 22,
    marginRight: 8,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 22,
    shadowColor: '#c026d3',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 6,
  },
  inactivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 22,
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
    fontSize: 11,
    fontWeight: '800',
  },
  inactiveBadge: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  inactiveBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
