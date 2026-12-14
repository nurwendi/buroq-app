import React, { useCallback, useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  Linking,
  Alert,
} from 'react-native';
import { Receipt, Clock, PauseCircle, CheckCircle2, AlertTriangle } from 'lucide-react-native';
import apiClient from '../api/client';
import { billingService } from '../services/billingService';
import GradientHeader from '../components/GradientHeader';

/**
 * Ringkasan Tagihan per pelanggan (semua periode).
 * Dipakai di aplikasi pelanggan (allowPay = true) dan aplikasi admin (hanya tampilan).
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
  postponed: { label: 'DITUNDA', color: '#6366f1' },
  pending: { label: 'BELUM BAYAR', color: '#f59e0b' },
  unpaid: { label: 'BELUM BAYAR', color: '#ef4444' },
  failed: { label: 'BELUM BAYAR', color: '#ef4444' },
  challenge: { label: 'DIPROSES', color: '#f59e0b' },
};

export default function BillingSummaryScreen({ route, navigation }: any) {
  const { username, name, allowPay } = route?.params || {};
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
        Alert.alert('Pembayaran', 'Pembayaran online belum tersedia. Silakan hubungi petugas.');
      }
    } catch (e: any) {
      Alert.alert('Pembayaran', e?.response?.data?.error || 'Gagal memulai pembayaran.');
    } finally {
      setPayingId(null);
    }
  };

  const title = 'Ringkasan Tagihan';
  const subtitle = summary?.customer?.name || name || username || '';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <GradientHeader title={title} subtitle={subtitle} onBackPress={() => navigation.goBack()} />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {error ? (
            <View style={styles.errorBox}>
              <AlertTriangle size={18} color="#ef4444" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {summary ? (
            <>
              {/* Total utang */}
              <View style={[styles.totalCard, summary.totalOutstanding > 0 ? styles.totalDue : styles.totalClear]}>
                <Text style={styles.totalLabel}>Total Tagihan Belum Lunas</Text>
                <Text style={styles.totalAmount}>{rupiah(summary.totalOutstanding)}</Text>
                <Text style={styles.totalHint}>
                  {summary.totalOutstanding === 0
                    ? 'Semua tagihan sudah lunas. Terima kasih!'
                    : summary.isolationRisk
                      ? 'Ada tagihan yang belum dibayar. Segera lunasi agar layanan tidak terganggu.'
                      : 'Tagihan sedang ditunda sesuai konfirmasi dengan petugas.'}
                </Text>
              </View>

              {/* Rekap per status */}
              <View style={styles.statsRow}>
                <StatBox icon={<Clock size={18} color="#f59e0b" />} label="Belum Bayar" count={summary.unpaidCount} amount={summary.unpaidAmount} />
                <StatBox icon={<PauseCircle size={18} color="#6366f1" />} label="Ditunda" count={summary.postponedCount} amount={summary.postponedAmount} />
                <StatBox icon={<CheckCircle2 size={18} color="#10b981" />} label="Lunas" count={summary.paidCount} amount={summary.paidAmount} />
              </View>

              {/* Daftar tagihan terbuka */}
              <Text style={styles.sectionTitle}>Tagihan per Periode</Text>
              {summary.outstandingInvoices.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Receipt size={36} color="#cbd5e1" />
                  <Text style={styles.emptyText}>Tidak ada tagihan terbuka.</Text>
                </View>
              ) : (
                summary.outstandingInvoices.map((inv, idx) => {
                  const info = STATUS_INFO[inv.status] || { label: inv.status.toUpperCase(), color: '#64748b' };
                  return (
                    <View key={inv.id} style={styles.invoiceCard}>
                      <View style={styles.invoiceHeader}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.periodText}>
                            {MONTHS[inv.month] || inv.period} {inv.year}
                          </Text>
                          <Text style={styles.invoiceNumber}>{inv.invoiceNumber}</Text>
                        </View>
                        <View style={[styles.badge, { backgroundColor: `${info.color}18` }]}>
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
                          >
                            {payingId === inv.id ? (
                              <ActivityIndicator size="small" color="#fff" />
                            ) : (
                              <Text style={styles.payBtnText}>Bayar</Text>
                            )}
                          </TouchableOpacity>
                        ) : null}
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

function StatBox({ icon, label, count, amount }: { icon: React.ReactNode; label: string; count: number; amount: number }) {
  return (
    <View style={styles.statBox}>
      {icon}
      <Text style={styles.statCount}>{count}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statAmount} numberOfLines={1}>{rupiah(amount)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: 16, paddingBottom: 40 },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 12, backgroundColor: '#fef2f2', marginBottom: 12 },
  errorText: { color: '#b91c1c', fontSize: 13, flex: 1 },
  totalCard: { borderRadius: 18, padding: 18, marginBottom: 14 },
  totalDue: { backgroundColor: '#1e293b' },
  totalClear: { backgroundColor: '#065f46' },
  totalLabel: { color: '#cbd5e1', fontSize: 13, fontWeight: '600' },
  totalAmount: { color: '#ffffff', fontSize: 28, fontWeight: '900', marginTop: 4 },
  totalHint: { color: '#e2e8f0', fontSize: 12, marginTop: 6 },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 18 },
  statBox: { flex: 1, backgroundColor: '#ffffff', borderRadius: 14, padding: 10, borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'flex-start' },
  statCount: { fontSize: 20, fontWeight: '900', color: '#0f172a', marginTop: 6 },
  statLabel: { fontSize: 11, color: '#64748b', fontWeight: '700' },
  statAmount: { fontSize: 11, color: '#334155', marginTop: 2 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: '#0f172a', marginBottom: 10 },
  invoiceCard: { backgroundColor: '#ffffff', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#e2e8f0' },
  invoiceHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  periodText: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  invoiceNumber: { fontSize: 11, color: '#64748b', marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99, marginLeft: 8 },
  badgeText: { fontSize: 10, fontWeight: '800' },
  invoiceFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  amountText: { fontSize: 16, fontWeight: '900', color: '#0f172a' },
  payBtn: { backgroundColor: '#2563eb', paddingHorizontal: 18, paddingVertical: 8, borderRadius: 10, minWidth: 80, alignItems: 'center' },
  payBtnSecondary: { backgroundColor: '#64748b' },
  payBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 13 },
  emptyBox: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { marginTop: 8, color: '#94a3b8', fontWeight: '600' },
  footNote: { fontSize: 12, color: '#64748b', textAlign: 'center', marginTop: 6 },
});
