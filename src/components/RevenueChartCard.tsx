import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, LayoutChangeEvent } from 'react-native';
import Svg, { Rect, Line } from 'react-native-svg';
import { TrendingUp } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { palette, GOLD_BORDER } from '../theme/palette';

/** Grafik pendapatan bulanan (data monthlyRevenue dari /api/billing/stats), sama dengan grafik di dashboard web. */
export default function RevenueChartCard({ data }: { data: { name: string; revenue: number }[] }) {
  const { isDark, colors } = useTheme();
  const [w, setW] = useState(0);
  const rows = Array.isArray(data) ? data : [];
  const max = useMemo(() => Math.max(1, ...rows.map((r) => Number(r.revenue) || 0)), [rows]);
  const total = rows.reduce((t, r) => t + (Number(r.revenue) || 0), 0);
  const H = 150;
  const short = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)} jt` : n >= 1e3 ? `${Math.round(n / 1e3)} rb` : String(n));

  return (
    <View style={[s.card, { backgroundColor: isDark ? 'rgba(10,10,10,0.92)' : colors.card, borderColor: GOLD_BORDER }]}>
      <View style={s.head}>
        <TrendingUp size={18} color={colors.gold} />
        <Text style={[s.title, { color: colors.text }]}>Pendapatan Bulanan</Text>
        <Text style={[s.total, { color: colors.gold }]}>Rp {total.toLocaleString('id-ID')}</Text>
      </View>
      {rows.length === 0 ? (
        <Text style={[s.empty, { color: colors.textSecondary }]}>Belum ada data</Text>
      ) : (
        <View onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}>
          {w > 0 && (
            <Svg width={w} height={H}>
              {[0.25, 0.5, 0.75].map((p) => (
                <Line key={p} x1={0} x2={w} y1={H * p} y2={H * p} stroke={isDark ? 'rgba(201,162,74,0.15)' : palette.neutral200} strokeDasharray="4 4" />
              ))}
              {rows.map((r, i) => {
                const slot = w / rows.length;
                const bw = Math.min(36, slot * 0.6);
                const h = Math.max(2, ((Number(r.revenue) || 0) / max) * (H - 8));
                return (
                  <Rect key={r.name + i} x={i * slot + (slot - bw) / 2} y={H - h} width={bw} height={h} rx={4}
                    fill={i === rows.length - 1 ? palette.brand400 : palette.brand600} />
                );
              })}
            </Svg>
          )}
          <View style={s.labels}>
            {rows.map((r, i) => (
              <View key={r.name + i} style={{ flex: 1, alignItems: 'center' }}>
                <Text style={[s.val, { color: colors.text }]} numberOfLines={1}>{short(Number(r.revenue) || 0)}</Text>
                <Text style={[s.month, { color: colors.textSecondary }]} numberOfLines={1}>{r.name}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 8, padding: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  title: { fontSize: 15, fontWeight: '800', flex: 1 },
  total: { fontSize: 13, fontWeight: '800' },
  empty: { textAlign: 'center', paddingVertical: 24, fontSize: 13 },
  labels: { flexDirection: 'row', marginTop: 6 },
  val: { fontSize: 11, fontWeight: '700' },
  month: { fontSize: 11 },
});
