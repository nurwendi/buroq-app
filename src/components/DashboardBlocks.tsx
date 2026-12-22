import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import {
  Users, UserPlus, Clock, CreditCard, Wallet, MapPin, MessageSquare, Activity, Network, Server,
  BarChart3, Shield, Receipt, ClipboardCheck, Globe, HelpCircle, Megaphone, Router,
} from 'lucide-react-native';
import GlassCard from './GlassCard';
import apiClient from '../api/client';
import AnimatedPressable from './AnimatedPressable';
import { useTheme } from '../context/ThemeContext';
import { palette, alpha, GOLD_BORDER } from '../theme/palette';

const rp = (n: number) => `Rp ${(Number(n) || 0).toLocaleString('id-ID')}`;

/** Status pelanggan: bar bersegmen online/offline + angka (pengganti diagram donat). */
export function CustomerStatusCard({ total, online, offline }: { total: number; online: number; offline: number }) {
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const sum = Math.max(1, online + offline);
  const pct = Math.round((online / sum) * 100);
  const Item = ({ color, label, value, filter }: { color: string; label: string; value: number; filter: string }) => (
    <AnimatedPressable style={s.legend} onPress={() => navigation.navigate('CustomerList', { filter })}>
      <View style={[s.dot, { backgroundColor: color }]} />
      <Text style={[s.legendLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[s.legendValue, { color: colors.text }]}>{value}</Text>
    </AnimatedPressable>
  );
  return (
    <GlassCard interactive onPress={() => navigation.navigate('CustomerList', { filter: 'all' })} borderGlowColor={alpha(palette.brand500, 0.35)}>
      <View style={s.headRow}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Users size={18} color={colors.gold} />
          <Text style={[s.title, { color: colors.text }]}>Status pelanggan</Text>
        </View>
        <Text style={[s.link, { color: colors.gold }]}>Detail ›</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 10 }}>
        <Text style={[s.big, { color: colors.text }]}>{total}</Text>
        <Text style={[s.sub, { color: colors.textSecondary, marginBottom: 6 }]}>pelanggan terdaftar</Text>
      </View>
      <View style={[s.bar, { backgroundColor: offline > 0 ? palette.danger400 : alpha(palette.neutral500, 0.25) }]}>
        {online > 0 && <View style={[s.barFill, { width: `${(online / sum) * 100}%`, backgroundColor: palette.success400 }]} />}
      </View>
      <View style={{ flexDirection: 'row', gap: 16, marginTop: 12 }}>
        <Item color={palette.success400} label="Online" value={online} filter="online" />
        <Item color={palette.danger400} label="Offline" value={offline} filter="offline" />
      </View>
      <Text style={[s.sub, { color: colors.textSecondary, marginTop: 8 }]}>{online + offline > 0 ? `${pct}% pelanggan sedang online` : 'Belum ada data koneksi'}</Text>
    </GlassCard>
  );
}


/** Jumlah pendaftaran menunggu persetujuan, sama persis dengan halaman Persetujuan. Diperbarui tiap layar dibuka. */
function usePendingApprovals(fallback = 0) {
  const [n, setN] = React.useState<number>(fallback);
  useFocusEffect(React.useCallback(() => {
    let alive = true;
    apiClient.get('/api/registrations?count=1').then((r) => { if (alive) setN(Number(r.data?.count) || 0); }).catch(() => {});
    return () => { alive = false; };
  }, []));
  return n;
}

function CountBadge({ n }: { n: number }) {
  if (!n) return null;
  return <View style={s.cardBadge}><Text style={s.badgeText}>{n > 99 ? '99+' : n}</Text></View>;
}

/** Dua kartu berdampingan: tagihan belum dibayar (kiri) + persetujuan admin (kanan). */
export function UnpaidAndApprovalRow({ totalUnpaid, count, collected, pendingApprovals = 0, showApprovals = true }: {
  totalUnpaid: number; count?: number; collected?: number; pendingApprovals?: number; showApprovals?: boolean;
}) {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<any>();
  pendingApprovals = usePendingApprovals(pendingApprovals);
  const all = (collected || 0) + (totalUnpaid || 0);
  const pct = all > 0 ? Math.round(((collected || 0) / all) * 100) : 0;
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <GlassCard interactive onPress={() => navigation.navigate('UnpaidBills')} borderGlowColor={alpha(palette.brand500, 0.55)} padding={14}
        style={{ flex: 1, backgroundColor: isDark ? '#221b0f' : alpha(palette.brand500, 0.08) }}>
        <View style={s.cardHead}>
          <Receipt size={16} color={colors.gold} />
          <Text style={[s.cardTitle, { color: colors.text }]} numberOfLines={2}>Tagihan belum dibayar</Text>
        </View>
        <Text style={[s.moneySm, { color: colors.gold }]} numberOfLines={1} adjustsFontSizeToFit>{rp(totalUnpaid)}</Text>
        <Text style={[s.sub, { color: colors.textSecondary }]}>{count ? `${count} tagihan` : ' '}</Text>
        {all > 0 && (
          <>
            <View style={[s.progress, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : palette.neutral200 }]}>
              <View style={[s.progressFill, { width: `${pct}%`, backgroundColor: palette.brand500 }]} />
            </View>
            <Text style={[s.sub, { color: colors.gold, fontWeight: '700', marginTop: 4 }]}>{pct}% terkumpul</Text>
          </>
        )}
      </GlassCard>
      {showApprovals && (
        <GlassCard interactive onPress={() => navigation.navigate('PendingRegistrations')} padding={14}
          borderGlowColor={pendingApprovals > 0 ? alpha(palette.danger500, 0.5) : undefined} style={{ flex: 1 }}>
          <View style={s.cardHead}>
            <ClipboardCheck size={16} color={pendingApprovals > 0 ? palette.danger500 : colors.gold} />
            <Text style={[s.cardTitle, { color: colors.text }]} numberOfLines={2}>Persetujuan</Text>
            <CountBadge n={pendingApprovals} />
          </View>
          <Text style={[s.bigSm, { color: pendingApprovals > 0 ? palette.danger500 : colors.text }]}>{pendingApprovals}</Text>
          <Text style={[s.sub, { color: colors.textSecondary }]}>{pendingApprovals > 0 ? 'menunggu persetujuan' : 'tidak ada yang menunggu'}</Text>
          <Text style={[s.sub, { color: colors.gold, fontWeight: '700', marginTop: 8 }]}>Lihat ›</Text>
        </GlassCard>
      )}
    </View>
  );
}

/** Kartu persetujuan tunggal (superadmin): memuat jumlah sendiri. */
export function ApprovalCard() {
  const { colors } = useTheme();
  const navigation = useNavigation<any>();
  const n = usePendingApprovals(0);
  return (
    <GlassCard interactive onPress={() => navigation.navigate('PendingRegistrations')} padding={14} borderGlowColor={n > 0 ? alpha(palette.danger500, 0.5) : undefined}>
      <View style={[s.headRow]}>
        <View style={s.cardHead}>
          <ClipboardCheck size={16} color={n > 0 ? palette.danger500 : colors.gold} />
          <Text style={[s.cardTitle, { color: colors.text }]}>Persetujuan</Text>
          <CountBadge n={n} />
        </View>
        <Text style={[s.bigSm, { color: n > 0 ? palette.danger500 : colors.text, marginTop: 0 }]}>{n}</Text>
      </View>
      <Text style={[s.sub, { color: colors.textSecondary }]}>{n > 0 ? 'pendaftaran menunggu persetujuan' : 'tidak ada yang menunggu'}</Text>
    </GlassCard>
  );
}

type QuickItem = { label: string; icon: any; screen: string; params?: any; roles?: string[]; badge?: number };

/** Grid ikon menu kecil (4 kolom), tanpa judul. Item disaring sesuai peran. */
export function QuickMenu({ role, pendingRegistrations = 0 }: { role: string; pendingRegistrations?: number }) {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<any>();
  const STAFF = ['admin', 'manager', 'technician'];
  const items: QuickItem[] = [
    { label: 'Semua pelanggan', icon: Users, screen: 'SuperadminCustomerList', roles: ['superadmin'] },
    { label: 'Semua user', icon: Globe, screen: 'AllUsers', roles: ['superadmin'] },
    { label: 'Tambah pelanggan', icon: UserPlus, screen: 'CustomerForm', params: { mode: 'add' }, roles: STAFF },
    { label: 'Bayar', icon: Wallet, screen: 'PaymentForm', roles: STAFF },
    { label: 'Tagihan', icon: CreditCard, screen: 'BillingTab', roles: STAFF },
    { label: 'Peta', icon: MapPin, screen: 'MapScreen', roles: ['superadmin', ...STAFF] },
    { label: 'Komunikasi', icon: MessageSquare, screen: 'Communication', roles: STAFF },
    { label: 'Tiket', icon: HelpCircle, screen: 'Ticket', roles: ['superadmin'] },
    { label: 'Broadcast', icon: Megaphone, screen: 'Broadcast', roles: ['superadmin'] },
    { label: 'Monitor', icon: Activity, screen: 'PppoeNotify', roles: ['superadmin', ...STAFF] },
    { label: 'Profil PPPoE', icon: Network, screen: 'PppoeProfiles', roles: ['admin', 'manager'] },
    { label: 'Router', icon: Server, screen: 'RouterManagement', roles: ['admin', 'manager'] },
    { label: 'Buroq ACS', icon: Router, screen: 'GenieACS', roles: ['superadmin'] },
    { label: 'Laporan', icon: BarChart3, screen: 'FinancialReport', roles: ['admin', 'manager'] },
    { label: 'Pengguna', icon: Shield, screen: 'SystemUsers', roles: ['admin'] },
  ].filter((i) => !i.roles || i.roles.includes(role));

  return (
    <GlassCard padding={8}>
    <View style={s.grid}>
      {items.map((it) => {
        const Icon = it.icon;
        return (
          <AnimatedPressable key={it.label} style={s.cell} onPress={() => navigation.navigate(it.screen, it.params)}>
            <View style={[s.iconBox, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.card, borderColor: isDark ? GOLD_BORDER : colors.border }]}>
              <Icon size={20} color={colors.gold} />
              {(it.badge || 0) > 0 && (
                <View style={s.badge}><Text style={s.badgeText}>{(it.badge || 0) > 99 ? '99+' : it.badge}</Text></View>
              )}
            </View>
            <Text style={[s.cellLabel, { color: colors.text }]} numberOfLines={2}>{it.label}</Text>
          </AnimatedPressable>
        );
      })}
    </View>
    </GlassCard>
  );
}

const s = StyleSheet.create({
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 15, fontWeight: '800' },
  link: { fontSize: 12, fontWeight: '800' },
  big: { fontSize: 30, fontWeight: '800' },
  sub: { fontSize: 12 },
  bar: { height: 14, borderRadius: 7, overflow: 'hidden', marginTop: 10 },
  barFill: { height: '100%', borderRadius: 7 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { fontSize: 13, flex: 1 },
  legendValue: { fontSize: 15, fontWeight: '800' },
  money: { fontSize: 26, fontWeight: '800', marginTop: 10 },
  moneySm: { fontSize: 19, fontWeight: '800', marginTop: 10 },
  bigSm: { fontSize: 26, fontWeight: '800', marginTop: 8 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardTitle: { fontSize: 13, fontWeight: '800', flex: 1 },
  progress: { height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 8 },
  progressFill: { height: '100%', borderRadius: 3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '25%', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 2 },
  iconBox: { width: 50, height: 50, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -5, right: -6, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: palette.danger500, alignItems: 'center', justifyContent: 'center' },
  cardBadge: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: palette.danger500, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#ffffff', fontSize: 10, fontWeight: '800' },
  cellLabel: { fontSize: 11, fontWeight: '600', textAlign: 'center', marginTop: 6 },
});

/**
 * Pengingat nomor HP teknisi (nomor dicetak di struk pembayaran).
 * Admin: daftar teknisi tanpa nomor (ketuk -> halaman pengguna). Teknisi: nomornya sendiri belum diisi.
 */
export function PhoneReminder({ names, self }: { names?: { fullName?: string; username: string }[]; self?: boolean }) {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const list = names || [];
  if (!self && list.length === 0) return null;
  const tone = palette.warning500;
  const title = self ? 'Nomor HP Anda belum diisi' : `${list.length} teknisi belum mengisi nomor HP`;
  const sub = self
    ? 'Nomor HP teknisi dicetak di struk pembayaran. Minta admin melengkapinya.'
    : `Nomor HP dicetak di struk. Lengkapi: ${list.slice(0, 3).map((u) => u.fullName || u.username).join(', ')}${list.length > 3 ? ` dan ${list.length - 3} lainnya` : ''}`;
  const body = (
    <View style={[phoneStyles.box, { borderColor: alpha(tone, 0.5), backgroundColor: alpha(tone, 0.08) }]}>
      <View style={[phoneStyles.dot, { backgroundColor: alpha(tone, 0.2) }]}><Text style={{ color: tone, fontWeight: '800' }}>!</Text></View>
      <View style={{ flex: 1 }}>
        <Text style={[phoneStyles.title, { color: colors.text }]}>{title}</Text>
        <Text style={[phoneStyles.sub, { color: colors.textSecondary }]} numberOfLines={2}>{sub}</Text>
      </View>
      {!self ? <Text style={{ color: colors.gold, fontWeight: '700', fontSize: 13 }}>Lengkapi ›</Text> : null}
    </View>
  );
  return self ? body : (
    <AnimatedPressable onPress={() => navigation.navigate('SystemUsers')}>{body}</AnimatedPressable>
  );
}

const phoneStyles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 18, padding: 14 },
  dot: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 14, fontWeight: '700' },
  sub: { fontSize: 12, marginTop: 2 },
});
