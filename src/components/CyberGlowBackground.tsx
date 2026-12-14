import React from 'react';
import { StyleSheet, View, StyleProp, ViewStyle } from 'react-native';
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
export default function CyberGlowBackground({ children, style }: CyberGlowBackgroundProps) {
  const { isDark, colors } = useTheme();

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
  topBand: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 320,
  },
});
