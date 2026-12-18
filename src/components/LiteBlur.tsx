import React from 'react';
import { View, ViewProps } from 'react-native';
import { BlurView as ExpoBlurView, BlurViewProps } from 'expo-blur';
import { LITE_MODE } from '../utils/liteMode';

/** Pengganti BlurView: di mode ringan memakai View biasa (blur sangat berat untuk GPU kelas bawah). */
export function BlurView(props: BlurViewProps) {
  if (LITE_MODE) {
    const { intensity, tint, experimentalBlurMethod, ...rest } = props as any;
    return <View {...(rest as ViewProps)} />;
  }
  return <ExpoBlurView {...props} />;
}
