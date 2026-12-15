import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import TouchableOpacity from './TouchableScale';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { CheckCircle2, Circle, X, Rocket, ChevronRight } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { palette, alpha } from '../theme/palette';

/**
 * Panduan "Mulai di sini" untuk admin baru (sama dengan versi web).
 * Langkah tercentang otomatis bila datanya sudah ada, atau saat layar tujuannya dibuka.
 */
const STORAGE_KEY = 'buroq.gettingStarted';

export type GuideStep = { id: string; title: string; desc: string; screen: string; params?: any };

const ADMIN_STEPS: GuideStep[] = [
  { id: 'router', title: 'Hubungkan router MikroTik', desc: 'Agar status online & isolir otomatis.', screen: 'RouterManagement' },
  { id: 'profile', title: 'Buat paket internet', desc: 'Nama paket, kecepatan, harga.', screen: 'PppoeProfiles' },
  { id: 'staff', title: 'Tambahkan teknisi', desc: 'Untuk pemasangan, tiket & penagihan.', screen: 'SystemUsers' },
  { id: 'customer', title: 'Tambahkan pelanggan pertama', desc: 'Tagihan bulanan dibuat otomatis.', screen: 'CustomerForm', params: { mode: 'add' } },
  { id: 'payment', title: 'Atur pembayaran online', desc: 'Opsional: Midtrans / Tripay.', screen: 'PaymentGatewaySettings' },
];

type Saved = { hidden?: boolean; visited?: Record<string, boolean> };

export const TECHNICIAN_STEPS: GuideStep[] = [
  { id: 'customers', title: 'Lihat pelanggan Anda', desc: 'Status online/offline & data pelanggan.', screen: 'CustomerList', params: { filter: 'all' } },
  { id: 'unpaid', title: 'Tagih yang belum bayar', desc: 'Catat pembayaran langsung dari HP.', screen: 'UnpaidBills' },
  { id: 'register', title: 'Daftarkan pelanggan baru', desc: 'Isi data, pilih paket, lalu simpan.', screen: 'CustomerForm', params: { mode: 'add' } },
  { id: 'tickets', title: 'Tangani tiket gangguan', desc: 'Ambil tiket, ubah status hingga selesai.', screen: 'Ticket' },
  { id: 'chat', title: 'Hubungi tim lewat Chat', desc: 'Balas pesan langsung dari notifikasi.', screen: 'ChatTab' },
];

type Props = {
  totalCustomers?: number;
  systemUserCount?: number;
  steps?: GuideStep[];
  storageKey?: string;
  title?: string;
};

export default function GettingStartedCard({ totalCustomers = 0, systemUserCount = 0, steps, storageKey, title = 'Mulai di sini' }: Props) {
  const STEPS = steps || ADMIN_STEPS;
  const KEY = storageKey || STORAGE_KEY;
  const navigation = useNavigation<any>();
  const { colors, isDark } = useTheme();
  const [state, setState] = useState<Saved | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => setState(v ? JSON.parse(v) : {}))
      .catch(() => setState({}));
  }, []);

  if (!state || state.hidden) return null;

  const auto: Record<string, boolean> = steps ? {} : { staff: systemUserCount > 1, customer: totalCustomers > 0 };
  const isDone = (id: string) => Boolean(auto[id] || state.visited?.[id]);
  const doneCount = STEPS.filter((s) => isDone(s.id)).length;
  if (doneCount === STEPS.length) return null;

  const persist = (next: Saved) => {
    setState(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  };

  const cardBg = isDark ? alpha(palette.neutral900, 0.72) : colors.card;
  const border = isDark ? 'rgba(255,255,255,0.12)' : colors.border;

  return (
    <View style={[styles.card, { backgroundColor: cardBg, borderColor: border }]}>
      <View style={styles.header}>
        <View style={[styles.iconBox, { backgroundColor: alpha(palette.brand500, isDark ? 0.18 : 0.1) }]}>
          <Rocket size={20} color={isDark ? palette.brand300 : palette.brand600} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>{doneCount} dari {STEPS.length} langkah selesai</Text>
        </View>
        <TouchableOpacity
          onPress={() => persist({ ...state, hidden: true })}
          hitSlop={12}
          accessibilityLabel="Sembunyikan panduan"
        >
          <X size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={[styles.track, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : palette.neutral100 }]}>
        <View style={[styles.fill, { width: `${(doneCount / STEPS.length) * 100}%`, backgroundColor: palette.brand600 }]} />
      </View>

      {STEPS.map((s, i) => {
        const done = isDone(s.id);
        return (
          <TouchableOpacity
            key={s.id}
            style={[styles.row, { opacity: done ? 0.55 : 1 }]}
            activeOpacity={0.7}
            onPress={() => {
              persist({ ...state, visited: { ...(state.visited || {}), [s.id]: true } });
              navigation.navigate(s.screen, s.params);
            }}
          >
            {done
              ? <CheckCircle2 size={20} color={palette.success500} />
              : <Circle size={20} color={isDark ? palette.neutral500 : palette.neutral300} />}
            <View style={{ flex: 1 }}>
              <Text style={[styles.stepTitle, { color: colors.text }, done && { textDecorationLine: 'line-through' }]}>
                {i + 1}. {s.title}
              </Text>
              <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>{s.desc}</Text>
            </View>
            {!done && <ChevronRight size={18} color={colors.textSecondary} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 20, padding: 16, marginBottom: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '700' },
  sub: { fontSize: 13, marginTop: 2 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 12, marginBottom: 6 },
  fill: { height: '100%', borderRadius: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  stepTitle: { fontSize: 14, fontWeight: '600' },
  stepDesc: { fontSize: 12, marginTop: 2 },
});
