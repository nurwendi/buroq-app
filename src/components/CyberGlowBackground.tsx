import React from 'react';
import { StyleSheet, StyleProp, ViewStyle, ImageBackground } from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface CyberGlowBackgroundProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

// Corak luar angkasa garis: emas/perak di atas hitam (gelap) atau emas tua/abu di atas gading (terang)
const DARK_BG = require('../../assets/bg_space_lines.png');
const LIGHT_BG = require('../../assets/bg_space_lines_light.png');

/** Latar halaman standar aplikasi admin (nama komponen dipertahankan agar kompatibel). Statis, hemat baterai. */
export default function CyberGlowBackground({ children, style }: CyberGlowBackgroundProps) {
  const { isDark, colors } = useTheme();
  return (
    <ImageBackground
      source={isDark ? DARK_BG : LIGHT_BG}
      resizeMode="cover"
      style={[styles.container, { backgroundColor: isDark ? '#000000' : colors.background }, style]}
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
