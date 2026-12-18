import React from 'react';
import { StyleSheet, View, StyleProp, ViewStyle, ImageBackground } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { palette, alpha } from '../theme/palette';

interface CyberGlowBackgroundProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Latar halaman standar (nama komponen dipertahankan agar kompatibel).
 * Gaya "Biru Profesional": latar netral bersih + pita gradasi warna utama yang sangat halus di atas.
 * Ringan: tanpa blur/orb besar sehingga hemat GPU di HP kelas menengah.
 */
// Latar mode gelap: luar angkasa bergaris emas/perak di atas hitam pekat (statis, hemat baterai AMOLED)
const DARK_BG = require('../../assets/bg_space_lines.png');
const LIGHT_BG = require('../../assets/bg_space_lines_light.png');

export default function CyberGlowBackground({ children, style }: CyberGlowBackgroundProps) {
  const { isDark, colors } = useTheme();

  // Corak luar angkasa garis: emas/perak di atas hitam (gelap) atau emas tua/abu di atas gading (terang)
  if (true) {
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

  return (
    <View style={[styles.container, { backgroundColor: colors.background }, style]}>
      <LinearGradient
        pointerEvents="none"
        colors={
          isDark
            ? [alpha(palette.brand500, 0.16), alpha(palette.brand500, 0)]
            : [alpha(palette.brand500, 0.09), alpha(palette.brand500, 0)]
        }
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.topBand}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  image: {
    // Gambar menempel di belakang seluruh layar, tidak ikut tergulung
    width: '100%',
    height: '100%',
  },
  topBand: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 320,
  },
});
