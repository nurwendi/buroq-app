import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, StyleSheet, Text, View, AccessibilityInfo } from 'react-native';
import { Printer, Check } from 'lucide-react-native';
import { subscribePrinting, PrintingPhase } from '../utils/printingState';
import { useTheme } from '../context/ThemeContext';
import { palette } from '../theme/palette';

/**
 * Animasi saat mencetak ke printer thermal: kertas struk keluar dari printer berulang-ulang,
 * lalu tanda centang saat selesai. Dipasang sekali di App.
 */
export default function PrintingOverlay() {
  const { isDark } = useTheme();
  const [phase, setPhase] = useState<PrintingPhase>('idle');
  const [label, setLabel] = useState('');
  const paper = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const loop = useRef<Animated.CompositeAnimation | null>(null);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  useEffect(() => subscribePrinting((p, l) => { setPhase(p); setLabel(l); }), []);

  useEffect(() => {
    loop.current?.stop();
    if (phase === 'printing' && !reduceMotion) {
      paper.setValue(0);
      loop.current = Animated.parallel([
        Animated.loop(Animated.timing(paper, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.cubic), useNativeDriver: true })),
        Animated.loop(Animated.sequence([
          Animated.timing(pulse, { toValue: 1, duration: 500, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 0, duration: 500, useNativeDriver: true }),
        ])),
      ]);
      loop.current.start();
    } else if (phase === 'printing') {
      paper.setValue(0.6);
    } else if (phase === 'done') {
      paper.setValue(1);
    }
  }, [phase, reduceMotion]);

  const visible = phase === 'printing' || phase === 'done';
  const gold = isDark ? palette.brand300 : palette.brand600;
  const translateY = paper.interpolate({ inputRange: [0, 1], outputRange: [64, 0] });
  const ledOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] });

  return (
    <Modal transparent visible={visible} animationType="fade" statusBarTranslucent>
      <View style={styles.backdrop} accessibilityViewIsModal accessibilityLiveRegion="polite">
        <View style={[styles.card, { backgroundColor: isDark ? '#0a0a0a' : '#ffffff', borderColor: gold }]}>
          <View style={styles.stage}>
            {/* Kertas struk */}
            <View style={styles.paperClip}>
              <Animated.View style={[styles.paper, { transform: [{ translateY }] }]}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <View key={i} style={[styles.line, { width: i === 2 ? '50%' : i % 2 ? '80%' : '65%' }]} />
                ))}
              </Animated.View>
            </View>
            {/* Badan printer */}
            <View style={[styles.printer, { backgroundColor: isDark ? '#141414' : palette.neutral100, borderColor: gold }]}>
              {phase === 'done' ? <Check size={26} color={gold} /> : <Printer size={26} color={gold} />}
              <Animated.View style={[styles.led, { backgroundColor: phase === 'done' ? palette.success500 : gold, opacity: phase === 'done' ? 1 : ledOpacity }]} />
            </View>
          </View>
          <Text style={[styles.title, { color: isDark ? '#f3eee2' : palette.neutral900 }]}>
            {phase === 'done' ? 'Selesai dicetak' : `${label || 'Mencetak'}…`}
          </Text>
          {phase === 'printing' && (
            <Text style={[styles.sub, { color: isDark ? palette.neutral400 : palette.neutral600 }]}>Jangan matikan printer</Text>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  card: { width: 240, borderRadius: 8, borderWidth: 1, paddingVertical: 24, paddingHorizontal: 20, alignItems: 'center' },
  stage: { width: 120, height: 120, alignItems: 'center', justifyContent: 'flex-end', marginBottom: 14 },
  paperClip: { position: 'absolute', top: 0, width: 64, height: 70, overflow: 'hidden', alignItems: 'center' },
  paper: { width: 56, height: 70, backgroundColor: '#ffffff', borderRadius: 2, paddingTop: 10, paddingHorizontal: 8, gap: 6, borderWidth: 1, borderColor: '#e8dcc0' },
  line: { height: 3, borderRadius: 1, backgroundColor: '#c9a24a' },
  printer: { width: 110, height: 56, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  led: { position: 'absolute', right: 10, top: 10, width: 7, height: 7, borderRadius: 4 },
  title: { fontSize: 16, fontWeight: '800', textAlign: 'center' },
  sub: { fontSize: 12, marginTop: 4, textAlign: 'center' },
});
