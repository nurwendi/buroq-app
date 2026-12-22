import BottomSearchDock from '../components/BottomSearchDock';
import { goBackSafe } from '../utils/goBackSafe';
import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  ScrollView,
  TextInput,
} from 'react-native';
import { CreditCard, Printer, Clock, PauseCircle, Banknote, RotateCcw, Search, Share2, MessageCircle } from 'lucide-react-native';
import { useReceiptShare } from '../components/ReceiptShareHost';
import type { ReceiptData } from '../utils/printer';
import { useFocusEffect } from '@react-navigation/native';
import apiClient from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { useAlert } from '../context/AlertContext';
import { useTheme } from '../context/ThemeContext';
import { printReceipt } from '../utils/printer';
import PrinterSettingsModal from '../components/PrinterSettingsModal';
import GradientHeader from '../components/GradientHeader';
import CyberGlowBackground from '../components/CyberGlowBackground';
import GlassCard from '../components/GlassCard';
import AnimatedPressable from '../components/AnimatedPressable';
import NeonPill from '../components/NeonPill';
import { palette, alpha, GOLD_BORDER } from '../theme/palette';

type HistoryFilter = 'completed' | 'all' | 'pending' | 'postponed';


/** Tagihan yang masih belum lunas (untuk dicetak di struk). null jika gagal diambil. */
async function fetchUnpaid(username: string) {
  try {
    const r = await apiClient.get(`/api/billing/summary?username=${encodeURIComponent(username)}`);
    return (r.data?.outstandingInvoices || []).map((i: any) => ({ period: i.period, amount: Number(i.amount) || 0 }));
  } catch {
    return null;
  }
}

export default function PaymentHistoryScreen({ route, navigation }: any) {
  const { showAlert } = useAlert();
  const { username, name, initialFilter } = route.params || {};
  const { t } = useLanguage();
  const { colors, isDark } = useTheme();

  // Jika dibuka dari menu "Tagihan Lunas" (tanpa username spesifik), tampilkan yang benar-benar LUNAS secara default!
  const defaultTab: HistoryFilter = initialFilter || (username ? 'all' : 'completed');

  const [filterTab, setFilterTab] = useState<HistoryFilter>(defaultTab);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [printerModalVisible, setPrinterModalVisible] = useState(false);

  const fetchPayments = useCallback(async () => {
    try {
      const url = username
        ? `/api/billing/payments?username=${encodeURIComponent(username)}`
        : '/api/billing/payments';
      const response = await apiClient.get(url);
      setPayments(Array.isArray(response.data) ? response.data : []);
    } catch (e) {
      console.error('Failed to fetch payments', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [username]);

  useFocusEffect(
    useCallback(() => {
      fetchPayments();
    }, [fetchPayments])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchPayments();
  };

  const { shareReceipt, sendReceiptWhatsApp, receiptHost } = useReceiptShare();

  // Data struk yang sama untuk cetak thermal dan gambar yang dibagikan
  const buildReceipt = async (item: any): Promise<ReceiptData> => ({
        invoiceNumber: item.invoiceNumber,
        customerName: item.customerName || item.username,
        username: item.username,
        amount: item.amount,
        customerId: item.customerId || undefined,
        verifyUrl: item.verifyUrl || undefined,
        period: item.month !== undefined && item.year ? `${(item.month ?? 0) + 1}/${item.year}` : undefined,
        unpaid: item.username ? await fetchUnpaid(item.username) : null,
        date: item.date || item.createdAt,
        status: ['completed', 'paid'].includes(String(item.status)) ? 'PAID' : 'UNPAID',
        paymentMethod: String(item.method || 'cash').toLowerCase() === 'cash' ? 'Tunai' : String(item.method).toLowerCase() === 'transfer' ? 'Transfer' : String(item.method || 'Tunai'),
        // Petugas: teknisi/agen yang menangani pelanggan (data dari server)
        agentPhone: item.agentPhone || undefined,
        agentFullName: (item.agentFullName && item.agentFullName !== '-') ? item.agentFullName : (item.technicianName && item.technicianName !== '-') ? item.technicianName : 'Teknisi',
  });

  const handleShare = async (item: any) => {
    try {
      await shareReceipt(await buildReceipt(item));
    } catch (error: any) {
      showAlert({ title: t('common.error'), message: error?.message || 'Gagal membagikan struk', type: 'error' });
    }
  };

  const handleWhatsApp = async (item: any) => {
    try {
      await sendReceiptWhatsApp(await buildReceipt(item), item.phone || item.customerPhone);
    } catch (error: any) {
      showAlert({ title: t('common.error'), message: error?.message || 'Gagal mengirim ke WhatsApp', type: 'error' });
    }
  };

  const handlePrint = async (item: any) => {
    try {
      await printReceipt(await buildReceipt(item));
      showAlert({
        title: t('common.success'),
        message: t('billing.printSuccess') || 'Struk berhasil dicetak',
        type: 'success',
      });
    } catch (error: any) {
      if (error.message && (error.message.includes('belum dipilih') || error.message.includes('belum disetting'))) {
        setPrinterModalVisible(true);
      } else {
        showAlert({
          title: 'Printer bermasalah',
          message: error.message || t('billing.printError') || 'Gagal mencetak struk',
          type: 'error',
        });
      }
    }
  };

  const handleTogglePostpone = (item: any) => {
    const isPostponed = item.status === 'postponed';
    const nextStatus = isPostponed ? 'pending' : 'postponed';
    showAlert({
      title: isPostponed
        ? (t('billing.unpostponePay') || 'Batalkan Tunda Bayar')
        : (t('billing.postponePay') || 'Tunda Bayar'),
      message: isPostponed
        ? `Kembalikan tagihan ${item.customerName || item.username} ke status Belum Bayar?`
        : `Tunda pembayaran tagihan ${item.customerName || item.username} agar tidak terisolir otomatis?`,
      type: 'warning',
      confirmText: isPostponed ? 'Ya, Batalkan' : 'Ya, Tunda Bayar',
      onConfirm: async () => {
        try {
          setProcessingId(item.id);
          await apiClient.put(`/api/billing/payments/${item.id}`, { status: nextStatus });
          setPayments((prev) =>
            prev.map((p) => (p.id === item.id ? { ...p, status: nextStatus } : p))
          );
          showAlert({
            title: t('common.success'),
            message: isPostponed ? 'Tunda bayar dibatalkan.' : (t('billing.postponeSuccess') || 'Tagihan berhasil ditunda.'),
            type: 'success',
          });
        } catch (err: any) {
          showAlert({
            title: t('common.error'),
            message: err?.response?.data?.error || 'Gagal mengubah status tagihan.',
            type: 'error',
          });
        } finally {
          setProcessingId(null);
        }
      },
    });
  };

  const isPaidStatus = (s?: string) => s === 'completed' || s === 'paid';
  const isPostponedStatus = (s?: string) => s === 'postponed';
  const isClosedStatus = (s?: string) => s === 'merged' || s === 'cancelled';

  const q = searchQuery.trim().toLowerCase();
  const searched = payments.filter((p) => {
    if (!q) return true;
    return (
      (p.username || '').toLowerCase().includes(q) ||
      (p.customerName || '').toLowerCase().includes(q) ||
      (p.invoiceNumber || '').toLowerCase().includes(q)
    );
  });

  const paidCount = searched.filter((p) => isPaidStatus(p.status)).length;
  const pendingCount = searched.filter((p) => !isPaidStatus(p.status) && !isPostponedStatus(p.status) && !isClosedStatus(p.status)).length;
  const postponedCount = searched.filter((p) => isPostponedStatus(p.status)).length;

  const filteredPayments = searched.filter((p) => {
    if (filterTab === 'completed') return isPaidStatus(p.status);
    if (filterTab === 'postponed') return isPostponedStatus(p.status);
    if (filterTab === 'pending') return !isPaidStatus(p.status) && !isPostponedStatus(p.status) && !isClosedStatus(p.status);
    return !isClosedStatus(p.status);
  });

  const getStatusMeta = (status?: string) => {
    if (isPaidStatus(status)) {
      return {
        label: (t('dashboard.paid') || 'LUNAS').replace('!', '').toUpperCase(),
        color: palette.success500,
        bg: isDark ? alpha(palette.success500, 0.16) : palette.success100,
        Icon: CreditCard,
      };
    }
    if (isPostponedStatus(status)) {
      return {
        label: (t('billing.postponed') || 'TUNDA BAYAR').toUpperCase(),
        color: palette.warning500,
        bg: isDark ? alpha(palette.warning500, 0.18) : palette.warning100,
        Icon: PauseCircle,
      };
    }
    if (isClosedStatus(status)) {
      return {
        label: status === 'merged' ? 'DIGABUNG' : 'DIBATALKAN',
        color: colors.textSecondary,
        bg: isDark ? 'rgba(255,255,255,0.08)' : palette.neutral200,
        Icon: Clock,
      };
    }
    return {
      label: (t('dashboard.unpaid') || 'BELUM BAYAR').toUpperCase(),
      color: palette.danger500,
      bg: isDark ? alpha(palette.danger500, 0.16) : palette.danger100,
      Icon: Clock,
    };
  };

  const renderPaymentItem = ({ item }: { item: any }) => {
    const meta = getStatusMeta(item.status);
    const paid = isPaidStatus(item.status);
    const postponed = isPostponedStatus(item.status);
    const closed = isClosedStatus(item.status);
    const StatusIcon = meta.Icon;
    const isBusy = processingId === item.id;

    return (
      <GlassCard
        borderGlowColor={isDark ? alpha(meta.color, 0.35) : undefined}
        style={styles.cardSpacing}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.iconContainer, { backgroundColor: meta.bg }]}>
            <StatusIcon size={18} color={meta.color} />
          </View>
          <View style={styles.headerText}>
            <Text style={[styles.invoiceNumber, { color: colors.text }]} numberOfLines={1}>
              {item.customerName || item.username}
            </Text>
            <Text style={[styles.dateText, { color: colors.textSecondary }]} numberOfLines={1}>
              {item.invoiceNumber} •{' '}
              {new Date(item.date || item.createdAt).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: meta.bg }]}>
            <Text style={[styles.statusText, { color: meta.color }]}>{meta.label}</Text>
          </View>
        </View>

        <View
          style={[
            styles.divider,
            { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border },
          ]}
        />

        <View style={styles.detailsRow}>
          <View>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              {t('users.period') || 'Periode'}
            </Text>
            <Text style={[styles.value, { color: colors.text }]}>
              {(item.month ?? 0) + 1}/{item.year}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              {t('billing.amount') || 'Nominal'}
            </Text>
            <Text style={[styles.amountText, { color: meta.color }]}>
              Rp {Number(item.amount || 0).toLocaleString('id-ID')}
            </Text>
          </View>
        </View>

        {item.notes ? (
          <View
            style={[
              styles.notesBox,
              {
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : palette.neutral50,
                borderColor: isDark ? GOLD_BORDER : colors.border,
              },
            ]}
          >
            <Text style={[styles.notesText, { color: colors.textSecondary }]} numberOfLines={1}>
              {item.notes}
            </Text>
          </View>
        ) : null}

        {paid ? (
          <View style={styles.unpaidActionsRow}>
            <AnimatedPressable
              style={[
                styles.printButton,
                { flex: 1 },
                {
                  backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0,0,0,0.05)',
                  borderColor: isDark ? GOLD_BORDER : colors.border,
                },
              ]}
              onPress={() => handlePrint(item)}
            >
              <Printer size={15} color={colors.text} />
              <Text style={[styles.printButtonText, { color: colors.text }]}>
                {t('billing.printReceipt') || 'Cetak Struk'}
              </Text>
            </AnimatedPressable>
            <AnimatedPressable
              style={[
                styles.printButton,
                { flex: 1 },
                {
                  backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0,0,0,0.05)',
                  borderColor: isDark ? GOLD_BORDER : colors.border,
                },
              ]}
              onPress={() => handleShare(item)}
            >
              <Share2 size={15} color={colors.text} />
              <Text style={[styles.printButtonText, { color: colors.text }]}>Bagikan</Text>
            </AnimatedPressable>
            <AnimatedPressable
              style={[
                styles.printButton,
                { flex: 1, backgroundColor: 'rgba(31,168,85,0.14)', borderColor: 'rgba(31,168,85,0.5)' },
              ]}
              onPress={() => handleWhatsApp(item)}
            >
              <MessageCircle size={15} color="#1fa855" />
              <Text style={[styles.printButtonText, { color: '#1fa855' }]}>WhatsApp</Text>
            </AnimatedPressable>
          </View>
        ) : !closed ? (
          <View style={styles.unpaidActionsRow}>
            <AnimatedPressable
              style={[
                styles.printButton,
                {
                  flex: 1,
                  backgroundColor: isDark ? alpha(palette.warning500, 0.16) : palette.warning100,
                  borderColor: alpha(palette.warning500, 0.4),
                },
              ]}
              disabled={isBusy}
              onPress={() => handleTogglePostpone(item)}
            >
              {isBusy ? (
                <ActivityIndicator size="small" color={palette.warning500} />
              ) : postponed ? (
                <>
                  <RotateCcw size={14} color={colors.warningText} />
                  <Text style={[styles.printButtonText, { color: colors.warningText }]}>
                    {t('billing.unpostponePay') || 'Batal Tunda'}
                  </Text>
                </>
              ) : (
                <>
                  <PauseCircle size={14} color={colors.warningText} />
                  <Text style={[styles.printButtonText, { color: colors.warningText }]}>
                    {t('billing.postponePay') || 'Tunda Bayar'}
                  </Text>
                </>
              )}
            </AnimatedPressable>

            <AnimatedPressable
              style={[
                styles.printButton,
                {
                  flex: 1,
                  backgroundColor: palette.brand600,
                  borderColor: palette.brand500,
                },
              ]}
              onPress={() =>
                navigation.navigate('PaymentForm', {
                  username: item.username,
                  amount: item.amount,
                  month: item.month,
                  year: item.year,
                  invoiceId: item.id,
                  invoiceStatus: item.status,
                })
              }
            >
              <Banknote size={15} color="#ffffff" />
              <Text style={[styles.printButtonText, { color: colors.textOnPrimary }]}>
                {t('billing.payBill') || 'Bayar'}
              </Text>
            </AnimatedPressable>
          </View>
        ) : null}
      </GlassCard>
    );
  };

  return (
    <CyberGlowBackground>
      <StatusBar
        barStyle={colors.statusBar}
        translucent
        backgroundColor="transparent"
      />
      <GradientHeader
        title={filterTab === 'completed' && !username ? (t('billing.paidBills') || 'Tagihan Lunas') : t('billing.paymentHistory')}
        subtitle={name || username || t('billing.allTransactions')}
        onBackPress={() => goBackSafe(navigation, { name: 'Home', params: { screen: 'DashboardTab' } })}
      />

      <View style={styles.filterHeader}>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          <NeonPill
            label={`Lunas (${paidCount})`}
            active={filterTab === 'completed'}
            onPress={() => setFilterTab('completed')}
            gradientColors={[palette.success500, palette.success600]}
          />
          <NeonPill
            label={`Belum Bayar (${pendingCount})`}
            active={filterTab === 'pending'}
            onPress={() => setFilterTab('pending')}
            gradientColors={[palette.danger500, palette.danger600]}
          />
          <NeonPill
            label={`Tunda Bayar (${postponedCount})`}
            active={filterTab === 'postponed'}
            onPress={() => setFilterTab('postponed')}
            gradientColors={[palette.warning500, palette.warning600]}
          />
          <NeonPill
            label={`Semua (${paidCount + pendingCount + postponedCount})`}
            active={filterTab === 'all'}
            onPress={() => setFilterTab('all')}
            gradientColors={[palette.brand500, palette.brand600]}
          />
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.gold} />
        </View>
      ) : (
        <FlatList
          data={filteredPayments}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderPaymentItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.gold}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <CreditCard size={48} color={isDark ? palette.brand600 : colors.textSecondary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {t('billing.noPaymentHistory')}
              </Text>
            </View>
          }
        />
      )}

      <PrinterSettingsModal
        visible={printerModalVisible}
        onClose={() => setPrinterModalVisible(false)}
      />
      {receiptHost}
      {/* Pencarian di bawah: naik mengikuti keyboard */}
      {!username && (
      <BottomSearchDock>
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.card,
              borderColor: isDark ? GOLD_BORDER : colors.border,
            },
          ]}
        >
          <Search size={18} color={colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder={t('billing.searchInvoicePlaceholder')}
            placeholderTextColor={palette.brand600}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </BottomSearchDock>
      )}
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  filterHeader: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 14,
    height: 46,
    borderWidth: 1,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    fontWeight: '600',
  },
  tabsRow: {
    paddingVertical: 4,
    gap: 8,
  },
  cardSpacing: {
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  iconContainer: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerText: {
    flex: 1,
    paddingRight: 8,
  },
  invoiceNumber: {
    fontSize: 14,
    fontWeight: '800',
  },
  dateText: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  value: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 1,
  },
  amountText: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 1,
  },
  notesBox: {
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    marginBottom: 10,
  },
  notesText: {
    fontSize: 12,
    fontWeight: '500',
  },
  printButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 6,
    borderWidth: 1,
    gap: 6,
  },
  unpaidActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  printButtonText: {
    fontSize: 12,
    fontWeight: '800',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 70,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
  },
});
