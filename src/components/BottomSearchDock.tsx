import React from 'react';
import { StyleSheet, StyleProp, ViewStyle } from 'react-native';
import Reanimated, { useAnimatedKeyboard, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { useTheme } from '../context/ThemeContext';

/**
 * Kolom pencarian di BAWAH layar (mudah dijangkau jempol).
 * Saat keyboard muncul, kolom naik mengikuti keyboard frame-per-frame (thread UI Android, halus).
 * Letakkan sebagai anak terakhir di kolom layar (setelah daftar), bukan position absolute,
 * sehingga daftar otomatis memendek dan item terakhir tidak tertutup.
 */
export default function BottomSearchDock({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { isDark, colors } = useTheme();
  const insets = useSafeAreaInsets();
  const keyboard = useAnimatedKeyboard();
  // Di layar tumpukan, latar sudah memberi jarak setinggi tombol Android; di tab, dock bawah yang memberi jarak.
  const inTabs = React.useContext(BottomTabBarHeightContext) !== undefined;
  const base = inTabs ? 0 : insets.bottom;
  const lift = useAnimatedStyle(() => ({ marginBottom: Math.max(keyboard.height.value - base, 0) }));
  return (
    <Reanimated.View
      style={[
        styles.dock,
        { backgroundColor: isDark ? 'rgba(10,10,10,0.94)' : colors.card, borderTopColor: colors.border },
        style,
        lift,
      ]}
    >
      {children}
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  dock: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 8, borderTopWidth: StyleSheet.hairlineWidth },
});
