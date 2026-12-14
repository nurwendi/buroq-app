import React, { useRef, useCallback } from 'react';
import {
  Animated,
  Pressable,
  PressableProps,
  StyleProp,
  ViewStyle,
  GestureResponderEvent,
} from 'react-native';

interface AnimatedPressableProps extends PressableProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  damping?: number;
  stiffness?: number;
}

const AnimatedPressableBase = Animated.createAnimatedComponent(Pressable);

export default function AnimatedPressable({
  children,
  style,
  scaleTo = 0.96,
  onPressIn,
  onPressOut,
  ...rest
}: AnimatedPressableProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const handlePressIn = useCallback(
    (e: GestureResponderEvent) => {
      Animated.parallel([
        Animated.spring(scale, {
          toValue: scaleTo,
          speed: 32,
          bounciness: 4,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.88,
          duration: 90,
          useNativeDriver: true,
        }),
      ]).start();
      onPressIn?.(e);
    },
    [scale, opacity, scaleTo, onPressIn]
  );

  const handlePressOut = useCallback(
    (e: GestureResponderEvent) => {
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1,
          speed: 22,
          bounciness: 7,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 140,
          useNativeDriver: true,
        }),
      ]).start();
      onPressOut?.(e);
    },
    [scale, opacity, onPressOut]
  );

  return (
    <AnimatedPressableBase
      {...rest}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        style,
        {
          transform: [{ scale }],
          opacity,
        },
      ]}
    >
      {children}
    </AnimatedPressableBase>
  );
}
