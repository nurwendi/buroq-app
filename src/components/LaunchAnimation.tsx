import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, Text, AccessibilityInfo, Image } from 'react-native';

const LOGO = require('../../assets/icon.png');
const GOLD = '#c9a24a';
const GOLD_LIGHT = '#e6c77a';

/**
 * Animasi pembuka saat ikon aplikasi ditekan.
 * Lanjutan mulus dari splash bawaan (latar hitam + logo), lalu: cincin emas melebar,
 * logo memantul, nama aplikasi muncul, kemudian layar memudar ke aplikasi.
 */
export default function LaunchAnimation({ title, subtitle }: { title: string; subtitle?: string }) {
  const [done, setDone] = useState(false);
  const logoScale = useRef(new Animated.Value(1)).current;
  const ring = useRef(new Animated.Value(0)).current;
  const textIn = useRef(new Animated.Value(0)).current;
  const out = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) {
          Animated.timing(out, { toValue: 1, duration: 250, delay: 300, useNativeDriver: true }).start(() => setDone(true));
          return;
        }
        Animated.sequence([
          Animated.parallel([
            Animated.timing(ring, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
            Animated.sequence([
              Animated.timing(logoScale, { toValue: 0.88, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: true }),
              Animated.spring(logoScale, { toValue: 1.08, friction: 4, tension: 120, useNativeDriver: true }),
            ]),
            Animated.timing(textIn, { toValue: 1, duration: 500, delay: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
          ]),
          Animated.delay(250),
          Animated.timing(out, { toValue: 1, duration: 380, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
        ]).start(() => setDone(true));
      });
    return () => { cancelled = true; };
  }, []);

  if (done) return null;

  const ringScale = ring.interpolate({ inputRange: [0, 1], outputRange: [0.6, 2.4] });
  const ringOpacity = ring.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.9, 0] });
  const ring2Scale = ring.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.7] });
  const ring2Opacity = ring.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 0.6, 0] });
  const overlayOpacity = out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const overlayScale = out.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });
  const textY = textIn.interpolate({ inputRange: [0, 1], outputRange: [12, 0] });

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.overlay, { opacity: overlayOpacity, transform: [{ scale: overlayScale }] }]}>
      <View style={styles.center}>
        <Animated.View style={[styles.ring, { borderColor: GOLD, opacity: ringOpacity, transform: [{ scale: ringScale }] }]} />
        <Animated.View style={[styles.ring, { borderColor: GOLD_LIGHT, opacity: ring2Opacity, transform: [{ scale: ring2Scale }] }]} />
        <Animated.View style={{ transform: [{ scale: logoScale }] }}>
          <Image source={LOGO} style={styles.logo} resizeMode="contain" />
        </Animated.View>
      </View>
      <Animated.View style={[styles.textWrap, { opacity: textIn, transform: [{ translateY: textY }] }]}>
        <Text style={styles.title}>{title}</Text>
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center', zIndex: 9999, elevation: 9999 },
  center: { width: 220, height: 220, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 140, height: 140, borderRadius: 70, borderWidth: 2 },
  logo: { width: 112, height: 112 },
  textWrap: { position: 'absolute', bottom: '30%', alignItems: 'center' },
  title: { color: GOLD_LIGHT, fontSize: 22, fontWeight: '800', letterSpacing: 1 },
  subtitle: { color: '#a39e91', fontSize: 13, marginTop: 4, letterSpacing: 2 },
});
