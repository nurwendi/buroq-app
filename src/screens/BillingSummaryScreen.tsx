import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  Linking,
} from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { Receipt, Clock, PauseCircle, CheckCircle2, AlertTriangle, Banknote, RotateCcw } from 'lucide-react-native';
import apiClient from '../api/client';
import { billingService } from '../services/billingService';
import GradientHeader from '../components/GradientHeader';
import { useTheme } from '../context/ThemeContext';
import { useAlert } from '../context/AlertContext';
import { palette, alpha } from '../theme/palette';
import { BORDER_RADIUS, FONT_SIZE } from '../constants/theme';

/**
 * Ringkasan Tagihan per pelanggan (semua periode).
 * File ini IDENTIK di aplikasi admin & aplikasi pelanggan.
 * allowPay = true menampilkan tombol Bayar (aplikasi pelanggan / akun pelanggan).
 * Data: GET /api/billing/summary?username=...
 */

type InvoiceItem = {
  id: string;
  invoiceNumber: string;
  period: string;
  month: number;
  year: number;
  amount: number;
  status: string;
};

type Summary = {
  customer?: { username: string; customerId: string; name: string };
  unpaidCount: number;
  unpaidAmount: number;
  postponedCount: number;
  postponedAmount: number;
  paidCount: number;
  paidAmount: number;
  totalOutstanding: number;
  outstandingInvoices: InvoiceItem[];
  isolationRisk: boolean;
};

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const rupiah = (n: number) => `Rp ${Number(n || 0).toLocaleString('id-ID')}`;

const STATUS_INFO: Record<string, { label: string; color: string }> = {
  postponed: { label: 'DITUNDA', color: palette.brand600 },
  pending: { label: 'BELUM BAYAR', color: palette.warning600 },
  unpaid: { label: 'BELUM BAYAR', color: palette.danger600 },
  failed: { label: 'BELUM BAYAR', color: palette.danger600 },
  challenge: { label: 'DIPROSES', color: palette.warning600 },
};

export default function BillingSummaryScreen({ route, navigation }: any) {
  const { username, name, allowPay } = route?.params || {};
  const { colors, isDark } = useTheme();
  const { showAlert } = useAlert();
  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);

  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [payingId, setPayingId] = useState<string | null>(null);

  const fetchSummary = useCallback(async () => {
    try {
      setError('');
      const url = username
        ? `/api/billing/summary?username=${encodeURIComponent(username)}`
        : '/api/billing/summary';
      const res = await apiClient.get(url);
      setSummary(res.data);
    } catch (e: any) {
      setError(e?.response?.data?.error || 'Gagal memuat ringkasan tagihan.');
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchSummary();
    setRefreshing(false);
  };

  const handlePay = async (inv: InvoiceItem) => {
    try {
      setPayingId(inv.id);
      const res = await billingService.initiateGatewayPayment(inv.invoiceNumber, Number(inv.amount));
      if (res?.redirect_url) {
        await Linking.openURL(res.redirect_url);
      } else {
        showAlert({ title: 'Pembayaran', message: 'Pembayaran online belum tersedia. Silakan hubungi petugas.', type: 'info' });
      }
    } catch (e: any) {
      showAlert({ title: 'Pembayaran', message: e?.response?.data?.error || 'Gagal memulai pembayaran.', type: 'error' });
    } finally {
      setPayingId(null);
    }
  };

  const handleTogglePostpone = (inv: InvoiceItem) => {
    const isPostponed = inv.status === 'postponed';
    const nextStatus = isPostponed ? 'pending' : 'postponed';
    showAlert({
      title: isPostponed ? 'Batalkan Tunda Bayar' : 'Tunda Bayar',
      message: isPostponed
        ? `Kembalikan tagihan ${MONTHS[inv.month] || inv.period} ${inv.year} ke status Belum Bayar?`
        : `Tunda pembayaran tagihan ${MONTHS[inv.month] || inv.period} ${inv.year} agar tidak terisolir otomatis?`,
      type: 'warning',
      confirmText: isPostponed ? 'Ya, Batalkan' : 'Ya, Tunda Bayar',
      onConfirm: async () => {
        try {
          setPayingId(inv.id);
          await apiClient.put(`/api/billing/payments/${inv.id}`, { status: nextStatus });
          await fetchSummary();
          showAlert({
            title: 'Berhasil',
            message: isPostponed ? 'Status tunda bayar dibatalkan.' : 'Tagihan berhasil ditunda.',
            type: 'success',
          });
        } catch (e: any) {
          showAlert({
            title: 'Gagal',
            message: e?.response?.data?.error || 'Gagal memperbarui status tagihan.',
            type: 'error',
          });
        } finally {
          setPayingId(null);
        }
      },
    });
  };
  const subtitle = summary?.customer?.name || name || username || '';
  const hasDebt = (summary?.totalOutstanding || 0) > 0;

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <GradientHeader title="Ringkasan Tagihan" subtitle={subtitle} onBackPress={() => navigation.goBack()} />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        >
          {error ? (
            <View style={styles.errorBox}>
              <AlertTriangle size={18} color={palette.danger600} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {summary ? (
            <>
              <View style={[styles.totalCard, { backgroundColor: hasDebt ? palette.brand700 : palette.success700 }]}>
                <Text style={styles.totalLabel}>Total Tagihan Belum Lunas</Text>
                <Text style={styles.totalAmount}>{rupiah(summary.totalOutstanding)}</Text>
                <Text style={styles.totalHint}>
                  {!hasDebt
                    ? 'Semua tagihan sudah lunas. Terima kasih!'
                    : summary.isolationRisk
                      ? 'Ada tagihan yang belum dibayar. Segera lunasi agar layanan tidak terganggu.'
                      : 'Tagihan sedang ditunda sesuai konfirmasi dengan petugas.'}
                </Text>
              </View>

              <View style={styles.statsRow}>
                <StatBox styles={styles} icon={<Clock size={18} color={palette.warning600} />} label="Belum Bayar" count={summary.unpaidCount} amount={summary.unpaidAmount} />
                <StatBox styles={styles} icon={<PauseCircle size={18} color={palette.brand600} />} label="Ditunda" count={summary.postponedCount} amount={summary.postponedAmount} />
                <StatBox styles={styles} icon={<CheckCircle2 size={18} color={palette.success600} />} label="Lunas" count={summary.paidCount} amount={summary.paidAmount} />
              </View>

              <Text style={styles.sectionTitle}>Tagihan per Periode</Text>
              {summary.outstandingInvoices.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Receipt size={36} color={colors.textMuted} />
                  <Text style={styles.emptyText}>Tidak ada tagihan terbuka.</Text>
                </View>
              ) : (
                summary.outstandingInvoices.map((inv, idx) => {
                  const info = STATUS_INFO[inv.status] || { label: inv.status.toUpperCase(), color: palette.neutral500 };
                  return (
                    <View key={inv.id} style={styles.invoiceCard}>
                      <View style={styles.invoiceHeader}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.periodText}>{MONTHS[inv.month] || inv.period} {inv.year}</Text>
                          <Text style={styles.invoiceNumber} numberOfLines={1}>{inv.invoiceNumber}</Text>
                        </View>
                        <View style={[styles.badge, { backgroundColor: alpha(info.color, isDark ? 0.22 : 0.1) }]}>
                          <Text style={[styles.badgeText, { color: info.color }]}>{info.label}</Text>
                        </View>
                      </View>
                      <View style={styles.invoiceFooter}>
                        <Text style={styles.amountText}>{rupiah(inv.amount)}</Text>
                        {allowPay ? (
                          <TouchableOpacity
                            style={[styles.payBtn, idx > 0 && styles.payBtnSecondary]}
                            onPress={() => handlePay(inv)}
                            disabled={payingId !== null}
                            accessibilityRole="button"
                            accessibilityLabel={`Bayar tagihan ${MONTHS[inv.month] || inv.period} ${inv.year}`}
                          >
                            {payingId === inv.id ? (
                              <ActivityIndicator size="small" color="#ffffff" />
                            ) : (
                              <Text style={[styles.payBtnText, idx > 0 && { color: colors.primary }]}>Bayar</Text>
                            )}
                          </TouchableOpacity>
                        ) : (
                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            <TouchableOpacity
                              style={[
                                styles.payBtn,
                                {
                                  backgroundColor: isDark ? alpha(palette.warning500, 0.2) : palette.warning100,
                                  borderWidth: 1,
                                  borderColor: palette.warning500,
                                  flexDirection: 'row',
                                  gap: 5,
                                  paddingHorizontal: 12,
                                },
                              ]}
                              onPress={() => handleTogglePostpone(inv)}
                              disabled={payingId !== null}
                            >
                              {payingId === inv.id ? (
                                <ActivityIndicator size="small" color={palette.warning600} />
                              ) : inv.status === 'postponed' ? (
                                <>
                                  <RotateCcw size={13} color={isDark ? palette.warning400 : palette.warning700} />
                                  <Text style={[styles.payBtnText, { color: isDark ? palette.warning400 : palette.warning700 }]}>Batal Tunda</Text>
                                </>
                              ) : (
                                <>
                                  <PauseCircle size={13} color={isDark ? palette.warning400 : palette.warning700} />
                                  <Text style={[styles.payBtnText, { color: isDark ? palette.warning400 : palette.warning700 }]}>Tunda Bayar</Text>
                                </>
                              )}
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[styles.payBtn, { flexDirection: 'row', gap: 5, paddingHorizontal: 14 }]}
                              onPress={() =>
                                navigation.navigate('PaymentForm', {
                                  username: summary?.customer?.username || username,
                                  amount: inv.amount,
                                  month: inv.month,
                                  year: inv.year,
                                })
                              }
                            >
                              <Banknote size={14} color="#ffffff" />
                              <Text style={styles.payBtnText}>Bayar</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    </View>
                  );
                })
              )}
              {allowPay && summary.outstandingInvoices.length > 1 ? (
                <Text style={styles.footNote}>Disarankan membayar dari tagihan paling lama (paling atas).</Text>
              ) : null}
            </>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

function StatBox({ styles, icon, label, count, amount }: { styles: any; icon: React.ReactNode; label: string; count: number; amount: number }) {
  return (
    <View style={styles.statBox}>
      {icon}
      <Text style={styles.statCount}>{count}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statAmount} numberOfLines={1}>{rupiah(amount)}</Text>
    </View>
  );
}

const makeStyles = (c: any, isDark: boolean) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    content: { padding: 16, paddingBottom: 40 },
    errorBox: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: BORDER_RADIUS.md, backgroundColor: alpha(palette.danger600, isDark ? 0.18 : 0.08), marginBottom: 12 },
    errorText: { color: isDark ? palette.danger300 : palette.danger700, fontSize: FONT_SIZE.sm, flex: 1 },
    totalCard: { borderRadius: BORDER_RADIUS.lg, padding: 18, marginBottom: 14 },
    totalLabel: { color: 'rgba(255, 255, 255, 0.8)', fontSize: FONT_SIZE.sm, fontWeight: '600' },
    totalAmount: { color: '#ffffff', fontSize: FONT_SIZE.display, fontWeight: '800', marginTop: 4 },
    totalHint: { color: 'rgba(255, 255, 255, 0.88)', fontSize: FONT_SIZE.xs, marginTop: 6, lineHeight: 17 },
    statsRow: { flexDirection: 'row', gap: 8, marginBottom: 18 },
    statBox: { flex: 1, backgroundColor: c.card, borderRadius: BORDER_RADIUS.md, padding: 10, borderWidth: 1, borderColor: c.border },
    statCount: { fontSize: FONT_SIZE.xxl, fontWeight: '800', color: c.text, marginTop: 6 },
    statLabel: { fontSize: FONT_SIZE.xs, color: c.textSecondary, fontWeight: '600' },
    statAmount: { fontSize: FONT_SIZE.xs, color: c.textSecondary, marginTop: 2 },
    sectionTitle: { fontSize: FONT_SIZE.lg, fontWeight: '700', color: c.text, marginBottom: 10 },
    invoiceCard: { backgroundColor: c.card, borderRadius: BORDER_RADIUS.md, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: c.border },
    invoiceHeader: { flexDirection: 'row', alignItems: 'flex-start' },
    periodText: { fontSize: FONT_SIZE.base, fontWeight: '700', color: c.text },
    invoiceNumber: { fontSize: FONT_SIZE.xs, color: c.textSecondary, marginTop: 2 },
    badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: BORDER_RADIUS.round, marginLeft: 8 },
    badgeText: { fontSize: FONT_SIZE.xs, fontWeight: '700' },
    invoiceFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: c.border },
    amountText: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: c.text },
    payBtn: { backgroundColor: c.primary, paddingHorizontal: 18, paddingVertical: 9, borderRadius: BORDER_RADIUS.md, minWidth: 84, alignItems: 'center' },
    payBtnSecondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.primary },
    payBtnText: { color: '#ffffff', fontWeight: '700', fontSize: FONT_SIZE.sm },
    emptyBox: { alignItems: 'center', paddingVertical: 40 },
    emptyText: { marginTop: 8, color: c.textSecondary, fontWeight: '600', fontSize: FONT_SIZE.md },
    footNote: { fontSize: FONT_SIZE.xs, color: c.textSecondary, textAlign: 'center', marginTop: 6 },
  });
