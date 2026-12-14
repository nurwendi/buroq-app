import React from 'react';
import { StyleSheet, View, Text, Platform, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, ArrowLeft } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import AnimatedPressable from './AnimatedPressable';

import { palette, alpha } from '../theme/palette';
interface GradientHeaderProps {
  title?: string;
  subtitle?: string;
  role?: string;
  backgroundImage?: string;
  userAvatar?: string;
  onProfilePress?: () => void;
  onBackPress?: () => void;
  rightElement?: React.ReactNode;
  isFullBackground?: boolean;
  children?: React.ReactNode;
}

export default function GradientHeader({ 
  title, 
  subtitle, 
  role, 
  userAvatar, 
  onProfilePress, 
  onBackPress,
  rightElement,
  children 
}: GradientHeaderProps) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { colors, isDark } = useTheme();

  const headerHeight = insets.top + 68;

  return (
    <View style={[
      styles.container, 
      { 
        height: headerHeight,
        backgroundColor: isDark ? alpha(palette.neutral950, 0.92) : colors.card,
        borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border
      }
    ]}>
      <View style={[styles.navbar, { paddingTop: insets.top }]}>
        <View style={styles.navLeft}>
            {onBackPress && (
              <AnimatedPressable 
                onPress={onBackPress} 
                style={[
                  styles.circleButton,
                  { 
                    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.surface, 
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : colors.border 
                  }
                ]}
              >
                <ArrowLeft size={20} color={colors.text} />
              </AnimatedPressable>
            )}
            <AnimatedPressable onPress={onProfilePress} style={[styles.compactAvatar, onBackPress && { marginLeft: 0 }]}>
              {userAvatar ? (
                 <Image source={{ uri: userAvatar }} style={[styles.avatarImage, isDark && styles.avatarGlowDark]} />
              ) : (
                 <View style={[styles.avatarPlaceholder, { backgroundColor: isDark ? palette.brand600 : colors.primary }]}>
                    <Text style={styles.avatarInitial}>
                      {subtitle ? subtitle.charAt(0).toUpperCase() : 'U'}
                    </Text>
                 </View>
              )}
            </AnimatedPressable>

            <View style={styles.titleContainer}>
              <Text style={[styles.titleText, { color: colors.text }]} numberOfLines={1}>{title}</Text>
              {role ? (
                <Text style={[styles.roleText, { color: isDark ? palette.brand600 : colors.primary }]}>{role}</Text>
              ) : subtitle ? (
                <Text style={[styles.subtitleText, { color: colors.textSecondary }]} numberOfLines={1}>{subtitle}</Text>
              ) : null}
            </View>
        </View>

        <View style={styles.navRight}>
          {rightElement ? (
            rightElement
          ) : (
            <AnimatedPressable 
              style={[
                styles.circleButton,
                { 
                  backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.surface, 
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : colors.border 
                }
              ]}
              onPress={() => navigation.navigate('Notification')}
            >
              <Bell size={19} color={isDark ? palette.neutral200 : colors.textSecondary} />
            </AnimatedPressable>
          )}
        </View>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    zIndex: 10,
    borderBottomWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  navbar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  navLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  navRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  compactAvatar: {
    marginRight: 0,
  },
  avatarImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  avatarGlowDark: {
    borderColor: palette.brand600,
  },
  avatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  avatarInitial: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ffffff',
  },
  titleContainer: {
    marginLeft: 14,
    flex: 1,
  },
  titleText: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitleText: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 1,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: 2,
  },
  circleButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: palette.brand600,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
});
