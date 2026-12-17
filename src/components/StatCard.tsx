import React from 'react';
import { View, Text, StyleSheet, Dimensions, Platform } from 'react-native';
import { LucideIcon } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useTheme } from '../context/ThemeContext';
import AnimatedPressable from './AnimatedPressable';

import { palette, alpha } from '../theme/palette';
interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  color: string;
  subtitle?: string;
  isPrimary?: boolean;
  isCurrency?: boolean;
  onPress?: () => void;
}

const { width } = Dimensions.get('window');

export default function StatCard({ 
  title, 
  value, 
  icon: Icon, 
  color, 
  subtitle, 
  isPrimary, 
  isCurrency,
  onPress 
}: StatCardProps) {
  const { colors, isDark } = useTheme();

  const displayValue = isCurrency && typeof value === 'number'
    ? `Rp ${value.toLocaleString('id-ID')}`
    : value;

  const content = (
    <View style={styles.cardInner}>
      <View style={styles.header}>
        <View style={[
          styles.iconContainer, 
          { 
            backgroundColor: isPrimary ? 'rgba(255,255,255,0.2)' : `${color}20`, 
            borderColor: isPrimary ? 'rgba(201, 162, 74, 0.35)' : `${color}30` 
          }
        ]}>
          <Icon size={20} color={isPrimary ? '#ffffff' : color} />
        </View>
        <Text 
          style={[
            styles.title, 
            { color: isPrimary ? 'rgba(255,255,255,0.85)' : colors.textSecondary }
          ]} 
          numberOfLines={1}
        >
          {title}
        </Text>
      </View>
      <Text style={[styles.value, { color: isPrimary ? '#ffffff' : colors.text }]}>{displayValue}</Text>
      {subtitle && (
        <Text style={[styles.subtitle, { color: isPrimary ? 'rgba(255,255,255,0.75)' : colors.textMuted }]}>
          {subtitle}
        </Text>
      )}
    </View>
  );

  const cardStyle = [
    styles.cardContainer,
    {
      borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : colors.border,
      backgroundColor: isDark ? alpha(palette.neutral900, 0.70) : colors.card,
    },
    isPrimary && isDark && styles.primaryGlow
  ];

  const body = isPrimary ? (
    <LinearGradient
      colors={[palette.brand600, palette.brand600]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.primaryGradient}
    >
      {content}
    </LinearGradient>
  ) : (
    content
  );

  if (onPress) {
    return (
      <AnimatedPressable onPress={onPress} style={cardStyle}>
        {body}
      </AnimatedPressable>
    );
  }

  return (
    <View style={cardStyle}>
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    width: '100%',
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  primaryGradient: {
    width: '100%',
  },
  primaryGlow: {
    borderColor: alpha(palette.brand500, 0.35),
    shadowColor: palette.brand600,
    shadowOpacity: 0.18,
  },
  cardInner: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  iconContainer: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    borderWidth: 1,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  value: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
  },
});
