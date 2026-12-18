import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions, ActivityIndicator } from 'react-native';
import TouchableOpacity from './TouchableScale';
import { PieChart } from 'react-native-gifted-charts';
import { Users } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

import { palette, alpha, GOLD_BORDER } from '../theme/palette';
interface PppoePieChartProps {
  active: number;
  offline: number;
  total: number;
  loading?: boolean;
  onPress?: () => void;
}

export default function PppoePieChart({ active, offline, total, loading = false, onPress }: PppoePieChartProps) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { t } = useLanguage();
  // Ensure we have numbers
  const activeNum = Math.max(0, Number(active) || 0);
  const offlineNum = Math.max(0, Number(offline) || 0);
  const totalNum = Math.max(activeNum + offlineNum, Number(total) || 0);
  
  const isEmpty = activeNum === 0 && offlineNum === 0;

  const data = isEmpty
    ? [{ value: 1, color: isDark ? 'rgba(255,255,255,0.12)' : palette.neutral100, text: 'N/A' }]
    : [
        {
          value: activeNum,
          color: colors.gold, // online = emas
          text: 'Online',
          focused: true,
        },
        {
          value: offlineNum,
          color: isDark ? palette.neutral700 : palette.neutral300, // offline = abu hangat
          text: 'Offline',
        },
      ];

  return (
    <TouchableOpacity 
      activeOpacity={0.9} 
      onPress={onPress}
      style={[styles.container, { backgroundColor: colors.card, borderColor: colors.border }]}
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={[styles.title, { color: colors.text }, { color: colors.text }]}>{t('users.title').toUpperCase()}</Text>
          <Text style={[styles.subtitle, { color: colors.gold }, { color: colors.textSecondary }]}>{t('dashboard.realtimeConnStatus')}</Text>
        </View>
        <View style={[styles.iconContainer, { backgroundColor: isDark ? alpha(palette.brand600, 0.18) : palette.neutral100 }]}>
          <Users size={18} color={colors.gold} />
        </View>
      </View>

      <View style={styles.chartContainer}>
        {loading ? (
          <ActivityIndicator size="large" color={colors.gold} />
        ) : (
          <View style={styles.chartWrapper}>
            <PieChart
              donut
              radius={80}
              innerRadius={60}
              data={data}
              innerCircleColor={colors.card}
              centerLabelComponent={() => (
                <View style={styles.centerLabel}>
                  <Text style={[styles.centerValue, { color: colors.text }, { color: colors.text }]}>{totalNum}</Text>
                  <Text style={[styles.centerText, { color: colors.gold }, { color: colors.textSecondary }]}>{t('dashboard.total').toUpperCase()}</Text>
                </View>
              )}
              backgroundColor="transparent"
            />
          </View>
        )}
      </View>

      <View style={[styles.legendContainer, { borderTopColor: colors.border }]}>
        <View style={[styles.legendItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : palette.neutral50, borderColor: colors.border }]}>
          <View style={[styles.statusDot, { backgroundColor: isDark ? palette.brand300 : palette.brand500 }]} />
          <View style={styles.legendInfo}>
            <Text style={[styles.legendLabel, { color: colors.gold }, { color: colors.gold }]}>{t('users.online').toUpperCase()}</Text>
            <View style={styles.legendValueRow}>
              <Text style={[styles.legendValue, { color: colors.text }, { color: colors.text }]}>{activeNum}</Text>
              <Text style={[styles.legendUnit, { color: colors.gold }, { color: colors.textSecondary }]}>{t('sidebar.users')}</Text>
            </View>
          </View>
        </View>

        <View style={[styles.legendItem, { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : palette.neutral50, borderColor: colors.border }]}>
          <View style={[styles.statusDot, { backgroundColor: isDark ? palette.neutral700 : palette.neutral300 }]} />
          <View style={styles.legendInfo}>
            <Text style={[styles.legendLabel, { color: colors.gold }, { color: colors.gold }]}>{t('users.offline').toUpperCase()}</Text>
            <View style={styles.legendValueRow}>
              <Text style={[styles.legendValue, { color: colors.text }, { color: colors.text }]}>{offlineNum}</Text>
              <Text style={[styles.legendUnit, { color: colors.gold }, { color: colors.textSecondary }]}>{t('sidebar.users')}</Text>
            </View>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 6,
    padding: 24,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    shadowColor: palette.brand600,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  headerLeft: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 12,
    color: colors.gold,
    marginTop: 2,
  },
  iconContainer: {
    padding: 10,
    backgroundColor: palette.neutral100,
    borderRadius: 6,
  },
  chartContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 180,
    marginVertical: 10,
  },
  chartWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  centerLabel: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerValue: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.text,
  },
  centerText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.gold,
    letterSpacing: 1.5,
    marginTop: -2,
  },
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    gap: 16,
  },
  legendItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: palette.neutral50,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 10,
  },
  legendInfo: {
    flex: 1,
  },
  legendLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.gold,
    letterSpacing: 0.5,
  },
  legendValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginTop: 2,
  },
  legendValue: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  legendUnit: {
    fontSize: 12,
    color: colors.gold,
    fontWeight: '600',
  },
});
