import React from 'react';
import { StyleProp, ViewStyle, View } from 'react-native';
import Reanimated, { FadeInDown } from 'react-native-reanimated';
import { LITE_MODE } from '../utils/liteMode';

/**
 * Anak-anak muncul bertahap: memudar & naik sedikit, jeda 60 ms per kartu (dijalankan Android, halus).
 * Mode ringan: langsung tampil tanpa animasi.
 */
export default function StaggerIn({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  if (LITE_MODE) return <View style={style}>{children}</View>;
  let i = 0;
  return (
    <View style={style}>
      {React.Children.map(children, (child) => {
        if (!React.isValidElement(child)) return child;
        const delay = Math.min(i++, 8) * 60;
        return <Reanimated.View entering={FadeInDown.delay(delay).duration(280)}>{child}</Reanimated.View>;
      })}
    </View>
  );
}
