import { LITE_MODE } from '../utils/liteMode';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, AccessibilityInfo, useWindowDimensions } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { onAppReady } from '../utils/appReady';

const MIN_MS = 900;   // skeleton tampil minimal sebentar agar tidak berkedip
const MAX_MS = 3500;  // batas maksimal, walau data belum selesai

/**
 * Pembuka berupa kerangka (skeleton) aplikasi: bentuk header, kartu, daftar, dan dock
 * dengan kilau emas yang menyapu. Begitu halaman pertama siap, kerangka memudar dan aplikasi muncul.
 */
export default function LaunchSkeleton() {
  const { isDark } = useTheme(); // ikut pilihan tema aplikasi (gelap/terang)
  const { width: W } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [done, setDone] = useState(false);
  const shimmer = useRef(new Animated.Value(0)).current;
  const out = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const start = Date.now();
    let reduce = LITE_MODE; // mode ringan: tanpa animasi kilau
    let finished = false;
    AccessibilityInfo.isReduceMotionEnabled().then((r) => { reduce = !!r; }).catch(() => {});
    const loop = Animated.loop(Animated.timing(shimmer, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }));
    if (!LITE_MODE) loop.start();
    const finish = () => {
      if (finished) return;
      finished = true;
      const wait = Math.max(0, MIN_MS - (Date.now() - start));
      setTimeout(() => {
        Animated.timing(out, { toValue: 1, duration: reduce ? 150 : 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => {
          loop.stop();
          setDone(true);
        });
      }, wait);
    };
    const off = onAppReady(finish);
    const t = setTimeout(finish, MAX_MS);
    return () => { off(); clearTimeout(t); loop.stop(); };
  }, []);

  if (done) return null;

  const bg = isDark ? '#000000' : '#faf7f0';
  const card = isDark ? '#0a0a0a' : '#ffffff';
  const bone = isDark ? '#1a1610' : '#efe6d2';
  const border = 'rgba(201, 162, 74, 0.35)';
  const shine = isDark ? 'rgba(230, 199, 122, 0.18)' : 'rgba(201, 162, 74, 0.22)';
  const tx = shimmer.interpolate({ inputRange: [0, 1], outputRange: [-W, W] });

  // Satu "tulang" kerangka dengan kilau emas berjalan
  const Bone = ({ w, h, r = 6, style }: { w: number | string; h: number; r?: number; style?: any }) => (
    <View style={[{ width: w as any, height: h, borderRadius: r, backgroundColor: bone, overflow: 'hidden' }, style]}>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: tx }] }]}>
        <LinearGradient colors={['transparent', shine, 'transparent']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ width: W * 0.6, height: '100%' }} />
      </Animated.View>
    </View>
  );
  const Card = ({ children, style }: any) => (
    <View style={[{ backgroundColor: card, borderColor: border, borderWidth: 1, borderRadius: 8, padding: 16 }, style]}>{children}</View>
  );

  const opacity = out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const scale = out.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] });

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.root, { backgroundColor: bg, opacity, transform: [{ scale }] }]}>
      <View style={{ paddingTop: insets.top + 14, paddingHorizontal: 16, gap: 14, flex: 1 }}>
        {/* header */}
        <View style={styles.row}>
          <Bone w={48} h={48} r={24} />
          <View style={{ flex: 1, gap: 8 }}>
            <Bone w="35%" h={12} />
            <Bone w="60%" h={18} />
          </View>
          <Bone w={44} h={44} r={8} />
        </View>
        {/* kartu utama */}
        <Card style={{ gap: 12 }}>
          <View style={styles.rowBetween}><Bone w="40%" h={14} /><Bone w={70} h={20} /></View>
          <Bone w="70%" h={28} />
          <Bone w="90%" h={12} />
        </Card>
        {/* dua kartu kecil */}
        <View style={[styles.row, { gap: 12 }]}>
          <Card style={{ flex: 1, gap: 10 }}><Bone w={28} h={28} r={6} /><Bone w="70%" h={12} /><Bone w="50%" h={18} /></Card>
          <Card style={{ flex: 1, gap: 10 }}><Bone w={28} h={28} r={6} /><Bone w="70%" h={12} /><Bone w="50%" h={18} /></Card>
        </View>
        {/* daftar */}
        <Card style={{ gap: 16 }}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={styles.row}>
              <Bone w={40} h={40} r={20} />
              <View style={{ flex: 1, gap: 8 }}><Bone w="60%" h={13} /><Bone w="40%" h={11} /></View>
              <Bone w={56} h={14} />
            </View>
          ))}
        </Card>
      </View>
      {/* dock bawah */}
      <View style={[styles.dock, { backgroundColor: isDark ? '#000000' : '#ffffff', borderTopColor: border, paddingBottom: Math.max(insets.bottom, 10) }]}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={{ alignItems: 'center', gap: 6 }}><Bone w={24} h={24} r={6} /><Bone w={44} h={9} /></View>
        ))}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { zIndex: 9999, elevation: 9999 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dock: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 10, borderTopWidth: 1 },
});
