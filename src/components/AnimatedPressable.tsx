import React from 'react';
import { Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';

interface AnimatedPressableProps extends PressableProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  damping?: number;
  stiffness?: number;
}

export default function AnimatedPressable({
  children,
  style,
  scaleTo = 0.97,
  ...rest
}: AnimatedPressableProps) {
  return (
    <Pressable
      {...rest}
      style={({ pressed }) => [
        style,
        pressed && {
          transform: [{ scale: scaleTo }],
          opacity: 0.88,
        },
      ]}
    >
      {children}
    </Pressable>
  );
}
