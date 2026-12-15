import React, { forwardRef, useCallback, useRef } from 'react';
import {
  Animated,
  GestureResponderEvent,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';

/**
 * Pengganti TouchableOpacity untuk SELURUH aplikasi: saat ditekan tombol mengecil sedikit dengan
 * gerakan pegas & meredup halus, tanpa kotak/ripple Android. Props sama dengan TouchableOpacity
 * (activeOpacity, disabled, style, onPress, hitSlop, ...), jadi cukup ganti import-nya.
 * File ini identik di aplikasi admin & aplikasi pelanggan.
 */
type Props = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  activeOpacity?: number;
  /** Skala saat ditekan (default 0.97; tombol besar sebaiknya 0.98) */
  scaleTo?: number;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const TouchableScale = forwardRef<View, Props>(function TouchableScale(
  { style, children, activeOpacity = 0.75, scaleTo = 0.97, onPressIn, onPressOut, disabled, ...rest },
  ref
) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const pressIn = useCallback(
    (e: GestureResponderEvent) => {
      Animated.parallel([
        Animated.spring(scale, { toValue: scaleTo, speed: 40, bounciness: 0, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: Math.max(activeOpacity, 0.6), duration: 80, useNativeDriver: true }),
      ]).start();
      onPressIn?.(e);
    },
    [scale, opacity, scaleTo, activeOpacity, onPressIn]
  );

  const pressOut = useCallback(
    (e: GestureResponderEvent) => {
      Animated.parallel([
        Animated.spring(scale, { toValue: 1, speed: 18, bounciness: 8, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: true }),
      ]).start();
      onPressOut?.(e);
    },
    [scale, opacity, onPressOut]
  );

  // Gabungkan transform milik tombol (jika ada) dengan animasi skala
  const flat = (StyleSheet.flatten(style) || {}) as ViewStyle;
  const ownTransform = Array.isArray(flat.transform) ? flat.transform : [];

  return (
    <AnimatedPressable
      ref={ref as any}
      {...rest}
      disabled={disabled}
      onPressIn={pressIn}
      onPressOut={pressOut}
      android_ripple={null}
      // opacity asli tombol (mis. 0.5 saat nonaktif) tetap dihormati, dikalikan efek tekan
      style={[flat, { opacity: Animated.multiply(opacity, flat.opacity ?? 1), transform: [...ownTransform, { scale }] as any }]}
    >
      {children}
    </AnimatedPressable>
  );
});

export default TouchableScale;
