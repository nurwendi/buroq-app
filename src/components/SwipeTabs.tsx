import React, { useMemo } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useNavigation } from '@react-navigation/native';

/**
 * Geser kiri/kanan untuk pindah tab di dock bawah.
 * Hanya aktif untuk geseran mendatar yang jelas (> 25 px mendatar, < 12 px tegak),
 * jadi scroll ke bawah dan tombol tetap bekerja normal.
 */
export function SwipeTabs({ children }: { children: React.ReactNode }) {
  const navigation = useNavigation<any>();

  const gesture = useMemo(() => {
    const go = (dir: 1 | -1) => {
      const state = navigation.getState?.();
      if (!state || !Array.isArray(state.routes)) return;
      const next = state.index + dir;
      if (next < 0 || next >= state.routes.length) return;
      navigation.navigate(state.routes[next].name);
    };
    return Gesture.Pan()
      .runOnJS(true)
      .activeOffsetX([-25, 25])
      .failOffsetY([-12, 12])
      .onEnd((e) => {
        const fast = Math.abs(e.velocityX) > 500;
        if (e.translationX < -70 || (fast && e.translationX < -30)) go(1);
        else if (e.translationX > 70 || (fast && e.translationX > 30)) go(-1);
      });
  }, [navigation]);

  return (
    <GestureDetector gesture={gesture}>
      <View style={{ flex: 1 }} collapsable={false}>
        {children}
      </View>
    </GestureDetector>
  );
}

/** Bungkus layar tab agar bisa di-swipe ke tab sebelah. */
export function withSwipeTabs<P extends object>(Screen: React.ComponentType<P>) {
  const Wrapped = (props: P) => (
    <SwipeTabs>
      <Screen {...props} />
    </SwipeTabs>
  );
  Wrapped.displayName = `SwipeTabs(${Screen.displayName || Screen.name || 'Screen'})`;
  return Wrapped;
}

export default SwipeTabs;
