import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle, ImageBackground } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { LITE_MODE } from '../utils/liteMode';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';

interface CyberGlowBackgroundProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** false jika layar sudah mengatur jarak bawahnya sendiri */
  bottomInset?: boolean;
}

// Corak luar angkasa garis: emas/perak di atas hitam (gelap) atau emas tua/abu di atas gading (terang)
const DARK_BG = require('../../assets/bg_space_lines.png');
const LIGHT_BG = require('../../assets/bg_space_lines_light.png');

/** Latar halaman standar aplikasi admin (nama komponen dipertahankan agar kompatibel). Statis, hemat baterai. */
export default function CyberGlowBackground({ children, style, bottomInset = true }: CyberGlowBackgroundProps) {
  const { isDark, colors } = useTheme();
  const insets = useSafeAreaInsets();
  // Di luar tab (layar tumpukan), isi tidak boleh tertutup tombol Back/Home Android di bawah
  const inTabs = React.useContext(BottomTabBarHeightContext) !== undefined;
  const padBottom = bottomInset && !inTabs ? insets.bottom : 0;
  // Mode ringan (HP spek rendah): latar warna polos tanpa gambar
  if (LITE_MODE) {
    return <View style={[styles.container, { backgroundColor: isDark ? '#000000' : colors.background }, style, padBottom ? { paddingBottom: padBottom } : null]}>{children}</View>;
  }
  return (
    <ImageBackground
      source={isDark ? DARK_BG : LIGHT_BG}
      resizeMode="cover"
      style={[styles.container, { backgroundColor: isDark ? '#000000' : colors.background }, style, padBottom ? { paddingBottom: padBottom } : null]}
      imageStyle={styles.image}
      fadeDuration={0}
    >
      {children}
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, position: 'relative' },
  // Gambar menempel di belakang seluruh layar, tidak ikut tergulung
  image: { width: '100%', height: '100%' },
});
