import React from 'react';
import { ImageBackground, View, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { LITE_MODE } from '../utils/liteMode';

const DARK_BG = require('../../assets/bg_space_lines.png');
const LIGHT_BG = require('../../assets/bg_space_lines_light.png');

/** Latar halaman: corak luar angkasa garis (statis) — versi gelap & versi terang. */
export default function ScreenBackground({ children, style }: { children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { isDark, colors } = useTheme();
  if (LITE_MODE) {
    return <View style={[styles.fill, { backgroundColor: isDark ? '#000000' : colors.background }, style]}>{children}</View>;
  }
  return (
    <ImageBackground
      source={isDark ? DARK_BG : LIGHT_BG}
      resizeMode="cover"
      fadeDuration={0}
      style={[styles.fill, { backgroundColor: isDark ? '#000000' : colors.background }, style]}
    >
      {children}
    </ImageBackground>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
