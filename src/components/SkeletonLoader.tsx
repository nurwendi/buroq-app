import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, ViewStyle, StyleProp } from 'react-native';
import { useTheme } from '../context/ThemeContext';

import { palette, alpha } from '../theme/palette';
interface SkeletonBoxProps {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonBox({
  width = '100%',
  height = 14,
  borderRadius = 8,
  style,
}: SkeletonBoxProps) {
  const { isDark } = useTheme();
  const opacity = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.75,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.35,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: isDark ? 'rgba(255, 255, 255, 0.12)' : palette.neutral200,
          opacity,
        },
        style,
      ]}
    />
  );
}

export function CustomerListSkeleton({ count = 5 }: { count?: number }) {
  const { isDark, colors } = useTheme();

  return (
    <View style={styles.list}>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.card,
            {
              backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : colors.card,
              borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : colors.border,
            },
          ]}
        >
          <View style={styles.row}>
            <SkeletonBox width={46} height={46} borderRadius={23} />
            <View style={styles.info}>
              <SkeletonBox width="62%" height={15} borderRadius={6} />
              <SkeletonBox width="38%" height={12} borderRadius={6} style={{ marginTop: 8 }} />
              <View style={styles.badges}>
                <SkeletonBox width={74} height={20} borderRadius={8} />
                <SkeletonBox width={58} height={20} borderRadius={8} />
              </View>
            </View>
            <SkeletonBox width={32} height={32} borderRadius={16} />
          </View>
          <View
            style={[
              styles.footer,
              { borderTopColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border },
            ]}
          >
            <SkeletonBox width="45%" height={11} borderRadius={5} />
            <SkeletonBox width="25%" height={11} borderRadius={5} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    padding: 16,
    gap: 12,
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
  },
  info: {
    flex: 1,
  },
  badges: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
});
