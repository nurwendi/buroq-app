import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, AccessibilityInfo, useWindowDimensions, InteractionManager } from 'react-native';
import Svg, { Circle, Ellipse, Path, G } from 'react-native-svg';

const GOLD = '#c9a24a';
const GOLD_LIGHT = '#e6c77a';
const SILVER = '#c9ccd3';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);
const AnimatedG = Animated.createAnimatedComponent(G);

// Logo Buroq (dua panah) dalam bentuk garis saja
const CHEVRON_BIG = 'M58 12 H86 L116 64 L86 116 H58 L88 64 Z';
const CHEVRON_SMALL = 'M16 38 H36 L58 64 L36 90 H16 L38 64 Z';
const CHEVRON_LEN = 330; // perkiraan panjang garis untuk efek "digambar"

/**
 * Animasi pembuka: luar angkasa bergaris (seperti latar aplikasi) yang digambar garis demi garis,
 * bintang berkelip, lalu logo Buroq dalam bentuk garis. Setelah itu memudar ke aplikasi.
 */
export default function LaunchAnimation({ title, subtitle }: { title: string; subtitle?: string }) {
  const { width: W, height: H } = useWindowDimensions();
  const [done, setDone] = useState(false);
  const draw = useRef(new Animated.Value(0)).current;   // 0..1 garis planet tergambar
  const logo = useRef(new Animated.Value(0)).current;   // 0..1 logo tergambar
  const twinkle = useRef(new Animated.Value(0)).current;
  const textIn = useRef(new Animated.Value(0)).current;
  const out = useRef(new Animated.Value(0)).current;

  // bintang tetap per sesi
  const stars = useMemo(() => {
    const r = (seed: number) => { const x = Math.sin(seed * 9301 + 49297) * 233280; return x - Math.floor(x); };
    return Array.from({ length: 70 }, (_, i) => ({
      x: r(i + 1) * W, y: r(i + 101) * H, rad: 0.6 + r(i + 201) * 1.3,
      color: [GOLD_LIGHT, '#ffffff', SILVER, GOLD][i % 4], phase: r(i + 301),
    }));
  }, [W, H]);

  useEffect(() => {
    let cancelled = false;
    const begin = (reduce: boolean) => {
      if (cancelled) return;
      Animated.loop(Animated.timing(twinkle, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: false })).start();
      if (reduce) {
        draw.setValue(1); logo.setValue(1); textIn.setValue(1);
        Animated.timing(out, { toValue: 1, duration: 250, delay: 500, useNativeDriver: true }).start(() => setDone(true));
        return;
      }
      // Garis digambar (JS) berjalan bersamaan; teks & pudar keluar memakai native driver agar mulus
      Animated.timing(draw, { toValue: 1, duration: 1200, easing: Easing.bezier(0.4, 0, 0.2, 1), useNativeDriver: false }).start();
      Animated.timing(logo, { toValue: 1, duration: 950, delay: 380, easing: Easing.bezier(0.4, 0, 0.2, 1), useNativeDriver: false }).start();
      Animated.sequence([
        Animated.timing(textIn, { toValue: 1, duration: 520, delay: 820, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.delay(420),
        Animated.timing(out, { toValue: 1, duration: 420, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
      ]).start(() => setDone(true));
    };
    // Tunggu frame pertama tergambar & tugas awal aplikasi selesai, supaya gerakan awal tidak tersendat
    const task = InteractionManager.runAfterInteractions(() => {
      requestAnimationFrame(() => {
        AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((r) => begin(!!r));
      });
    });
    return () => { cancelled = true; task.cancel?.(); };
  }, []);

  if (done) return null;

  // posisi planet mengikuti layar
  const big = { cx: W * 0.8, cy: H * 0.8, r: W * 0.27 };
  const small = { cx: W * 0.2, cy: H * 0.22, r: W * 0.11 };
  const moon = { cx: W * 0.7, cy: H * 0.14, r: W * 0.035 };
  const circ = (r: number) => 2 * Math.PI * r;
  const dash = (len: number) => draw.interpolate({ inputRange: [0, 1], outputRange: [len, 0] });
  const ringLen = (rx: number, ry: number) => Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
  const rings = [1.55, 1.8, 2.1].map((k) => ({ rx: big.r * k, ry: big.r * k * 0.27 }));
  const bands = [-0.5, -0.15, 0.2, 0.55].map((dy) => {
    const y = big.cy + dy * big.r; const hw = big.r * Math.sqrt(1 - dy * dy) * 0.95;
    return { d: `M${big.cx - hw} ${y} Q ${big.cx} ${y + 10} ${big.cx + hw} ${y}`, len: hw * 2.1 };
  });

  const logoDash = logo.interpolate({ inputRange: [0, 1], outputRange: [CHEVRON_LEN, 0] });
  const overlayOpacity = out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const zoom = out.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] });
  const textY = textIn.interpolate({ inputRange: [0, 1], outputRange: [12, 0] });
  const L = Math.min(W * 0.36, 150); // ukuran logo

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.overlay, { opacity: overlayOpacity, transform: [{ scale: zoom }] }]}>
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <AnimatedG opacity={twinkle.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.3, 1, 0.3] })}>
          {stars.filter((s) => s.phase > 0.5).map((s, i) => <Circle key={i} cx={s.x} cy={s.y} r={s.rad} fill={s.color} />)}
        </AnimatedG>
        <AnimatedG opacity={twinkle.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.35, 1] })}>
          {stars.filter((s) => s.phase <= 0.5).map((s, i) => <Circle key={i} cx={s.x} cy={s.y} r={s.rad} fill={s.color} />)}
        </AnimatedG>
        {/* orbit putus-putus */}
        <AnimatedEllipse cx={W * 0.52} cy={H * 0.52} rx={W * 0.62} ry={H * 0.42} stroke={GOLD} strokeOpacity={0.22} strokeWidth={1}
          fill="none" strokeDasharray="4 8" opacity={draw} />
        {/* cincin & planet besar */}
        {rings.map((r, i) => {
          const len = ringLen(r.rx, r.ry);
          return (
            <G key={i} rotation={-18} origin={`${big.cx}, ${big.cy}`}>
              <AnimatedEllipse cx={big.cx} cy={big.cy} rx={r.rx} ry={r.ry} stroke={GOLD_LIGHT} strokeOpacity={0.75 - i * 0.15}
                strokeWidth={1.4} fill="none" strokeDasharray={`${len} ${len}`} strokeDashoffset={dash(len)} />
            </G>
          );
        })}
        <AnimatedCircle cx={big.cx} cy={big.cy} r={big.r} fill="#000000" stroke={GOLD_LIGHT} strokeWidth={2}
          strokeDasharray={`${circ(big.r)} ${circ(big.r)}`} strokeDashoffset={dash(circ(big.r))} />
        {bands.map((b, i) => (
          <AnimatedPath key={i} d={b.d} stroke={GOLD} strokeOpacity={0.6} strokeWidth={1.2} fill="none"
            strokeDasharray={`${b.len} ${b.len}`} strokeDashoffset={dash(b.len)} />
        ))}
        {/* planet perak & bulan */}
        <AnimatedCircle cx={small.cx} cy={small.cy} r={small.r} fill="none" stroke={SILVER} strokeWidth={1.6}
          strokeDasharray={`${circ(small.r)} ${circ(small.r)}`} strokeDashoffset={dash(circ(small.r))} />
        {[-0.45, 0, 0.45].map((dy, i) => {
          const hw = small.r * Math.sqrt(1 - dy * dy) * 0.9; const y = small.cy + dy * small.r;
          return <AnimatedPath key={i} d={`M${small.cx - hw} ${y} H${small.cx + hw}`} stroke={SILVER} strokeOpacity={0.5} strokeWidth={1}
            strokeDasharray={`${hw * 2} ${hw * 2}`} strokeDashoffset={dash(hw * 2)} />;
        })}
        <AnimatedCircle cx={moon.cx} cy={moon.cy} r={moon.r} fill="none" stroke={GOLD_LIGHT} strokeWidth={1.4}
          strokeDasharray={`${circ(moon.r)} ${circ(moon.r)}`} strokeDashoffset={dash(circ(moon.r))} />
      </Svg>

      {/* Logo Buroq versi garis */}
      <Svg width={L} height={L} viewBox="0 0 128 128">
        <AnimatedPath d={CHEVRON_SMALL} stroke={GOLD_LIGHT} strokeWidth={4} strokeLinejoin="round" fill="none"
          strokeDasharray={`${CHEVRON_LEN} ${CHEVRON_LEN}`} strokeDashoffset={logoDash} />
        <AnimatedPath d={CHEVRON_BIG} stroke={GOLD} strokeWidth={4} strokeLinejoin="round" fill="none"
          strokeDasharray={`${CHEVRON_LEN} ${CHEVRON_LEN}`} strokeDashoffset={logoDash} />
      </Svg>

      <Animated.View style={[styles.textWrap, { opacity: textIn, transform: [{ translateY: textY }] }]}>
        <Text style={styles.title}>{title}</Text>
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center', zIndex: 9999, elevation: 9999 },
  textWrap: { alignItems: 'center', marginTop: 18 },
  title: { color: GOLD_LIGHT, fontSize: 22, fontWeight: '800', letterSpacing: 1 },
  subtitle: { color: '#a39e91', fontSize: 12, marginTop: 4, letterSpacing: 2 },
});
