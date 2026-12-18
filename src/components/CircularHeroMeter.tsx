import { LITE_MODE } from '../utils/liteMode';
import React, { useEffect } from 'react';
import { StyleSheet, View, Text, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Wifi, ArrowUp, ArrowDown, Activity, CheckCircle2 } from 'lucide-react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
  SharedValue,
} from 'react-native-reanimated';
import AnimatedPressable from './AnimatedPressable';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

import { palette, alpha, GOLD_BORDER } from '../theme/palette';
interface CircularHeroMeterProps {
  status: 'online' | 'offline' | 'unpaid' | 'active';
  planName?: string;
  ipAddress?: string;
  uptime?: string;
  speedDownload?: string;
  speedUpload?: string;
  onPress?: () => void;
}

const { width } = Dimensions.get('window');
const CIRCLE_SIZE = Math.min(width * 0.58, 220);

export default function CircularHeroMeter({
  status = 'online',
  planName = 'Paket Internet',
  ipAddress,
  uptime,
  speedDownload,
  speedUpload,
  onPress,
}: CircularHeroMeterProps) {
  const { isDark, colors } = useTheme();
  const { t } = useLanguage();

  // Reanimated pulse for outer aura
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0.6);

  // Animated wave bars
  const wave1 = useSharedValue(12);
  const wave2 = useSharedValue(22);
  const wave3 = useSharedValue(32);
  const wave4 = useSharedValue(18);
  const wave5 = useSharedValue(28);
  const wave6 = useSharedValue(14);

  useEffect(() => {
    if (LITE_MODE) return; // mode ringan: tanpa animasi berulang
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.08, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(1.0, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    pulseOpacity.value = withRepeat(
      withSequence(
        withTiming(0.85, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.45, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    // Audio / Network waveform animation loop
    const animateWave = (val: SharedValue<number>, min: number, max: number, dur: number) => {
      val.value = withRepeat(
        withSequence(
          withTiming(max, { duration: dur, easing: Easing.linear }),
          withTiming(min, { duration: dur, easing: Easing.linear })
        ),
        -1,
        true
      );
    };

    animateWave(wave1, 8, 26, 450);
    animateWave(wave2, 14, 38, 600);
    animateWave(wave3, 20, 48, 500);
    animateWave(wave4, 10, 32, 550);
    animateWave(wave5, 16, 42, 650);
    animateWave(wave6, 8, 24, 400);
  }, []);

  const auraAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  const wave1Style = useAnimatedStyle(() => ({ height: wave1.value }));
  const wave2Style = useAnimatedStyle(() => ({ height: wave2.value }));
  const wave3Style = useAnimatedStyle(() => ({ height: wave3.value }));
  const wave4Style = useAnimatedStyle(() => ({ height: wave4.value }));
  const wave5Style = useAnimatedStyle(() => ({ height: wave5.value }));
  const wave6Style = useAnimatedStyle(() => ({ height: wave6.value }));

  const isOnline = status === 'online' || status === 'active';

  return (
    <AnimatedPressable onPress={onPress} style={styles.container}>
      {/* Outer Glowing Halo Aura */}
      <Animated.View style={[styles.haloAura, auraAnimatedStyle]}>
        <LinearGradient
          colors={
            isOnline
              ? [palette.brand500, palette.brand500, palette.accent500]
              : [palette.danger500, palette.warning600, palette.brand600]
          }
          style={styles.haloGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
      </Animated.View>

      {/* Outer Rim Ring */}
      <View
        style={[
          styles.outerRing,
          {
            borderColor: isDark ? GOLD_BORDER : 'rgba(0, 0, 0, 0.10)',
            backgroundColor: isDark ? alpha(palette.neutral950, 0.85) : '#ffffff',
          },
        ]}
      >
        {/* Inner Content Disc */}
        <LinearGradient
          colors={
            isDark
              ? [alpha(palette.brand950, 0.95), alpha(palette.neutral950, 0.98)]
              : ['#ffffff', palette.neutral100]
          }
          style={styles.innerDisc}
        >
          {/* Status Badge */}
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: isOnline
                  ? isDark
                    ? alpha(palette.success500, 0.22)
                    : palette.success100
                  : isDark
                  ? alpha(palette.danger500, 0.22)
                  : palette.neutral200,
                borderColor: isOnline ? palette.success500 : palette.danger500,
              },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isOnline ? palette.success500 : palette.danger500 },
              ]}
            />
            <Text
              style={[
                styles.statusText,
                { color: isOnline ? (isDark ? palette.success400 : palette.success600) : palette.danger500 },
              ]}
            >
              {isOnline ? t('dashboard.connected') : t('users.offline').toUpperCase()}
            </Text>
          </View>

          {/* Central Icon / Plan */}
          <View style={styles.centerSection}>
            <View
              style={[
                styles.iconBubble,
                {
                  backgroundColor: isOnline
                    ? isDark
                      ? alpha(palette.brand600, 0.18)
                      : palette.neutral100
                    : alpha(palette.danger500, 0.12),
                },
              ]}
            >
              <Wifi size={28} color={isOnline ? palette.brand500 : palette.danger500} />
            </View>
            <Text
              style={[styles.planTitle, { color: colors.text }]}
              numberOfLines={1}
            >
              {planName}
            </Text>
            {ipAddress ? (
              <Text style={[styles.ipSubtitle, { color: isDark ? palette.brand400 : colors.textSecondary }]}>
                {ipAddress}
              </Text>
            ) : uptime ? (
              <Text style={[styles.ipSubtitle, { color: isDark ? palette.brand400 : colors.textSecondary }]}>
                Up: {uptime}
              </Text>
            ) : null}
          </View>

          {/* Mini Real-time Waveform Bars (like music player in screenshot) */}
          <View style={styles.waveformContainer}>
            <Animated.View style={[styles.waveBar, wave1Style, { backgroundColor: palette.brand500 }]} />
            <Animated.View style={[styles.waveBar, wave2Style, { backgroundColor: palette.brand600 }]} />
            <Animated.View style={[styles.waveBar, wave3Style, { backgroundColor: palette.brand500 }]} />
            <Animated.View style={[styles.waveBar, wave4Style, { backgroundColor: palette.brand600 }]} />
            <Animated.View style={[styles.waveBar, wave5Style, { backgroundColor: palette.accent500 }]} />
            <Animated.View style={[styles.waveBar, wave6Style, { backgroundColor: palette.accent500 }]} />
          </View>
        </LinearGradient>
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 18,
  },
  haloAura: {
    position: 'absolute',
    width: CIRCLE_SIZE + 36,
    height: CIRCLE_SIZE + 36,
    borderRadius: (CIRCLE_SIZE + 36) / 2,
    filter: 'blur(24px)',
  },
  haloGradient: {
    flex: 1,
    borderRadius: 9999,
  },
  outerRing: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    borderWidth: 1.5,
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: palette.brand600,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 8,
  },
  innerDisc: {
    width: '100%',
    height: '100%',
    borderRadius: CIRCLE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 12,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  centerSection: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBubble: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  planTitle: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  ipSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  waveformContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 28,
  },
  waveBar: {
    width: 3.5,
    borderRadius: 2,
  },
});
