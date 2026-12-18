import BottomSearchDock from '../components/BottomSearchDock';
import { goBackSafe } from '../utils/goBackSafe';
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  StatusBar,
  ScrollView,
} from 'react-native';
import { Search, CreditCard, Clock, Banknote, FileText, PauseCircle, RotateCcw } from 'lucide-react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import apiClient from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useAlert } from '../context/AlertContext';
import GradientHeader from '../components/GradientHeader';
import CyberGlowBackground from '../components/CyberGlowBackground';
import GlassCard from '../components/GlassCard';
import AnimatedPressable from '../components/AnimatedPressable';
import NeonPill from '../components/NeonPill';
import { palette, alpha, GOLD_BORDER, GOLD_DIVIDER } from '../theme/palette';

type TabKey = 'all' | 'pending' | 'postponed';

export default function UnpaidBillsScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { t } = useLanguage();
  const { colors, isDark } = useTheme();
  const { showAlert } = useAlert();

  const initialTab: TabKey =
    route.params?.initialTab === 'postponed'
      ? 'postponed'
      : route.params?.initialTab === 'pending'
      ? 'pending'
      : 'all';

  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);
  const [bills, setBills] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (route.params?.initialTab) {
      setActiveTab(route.params.initialTab);
    }
  }, [route.params?.initialTab]);

  const fetchUnpaidBills = useCallback(async () => {
    try {
      const response = await apiClient.get('/api/billing/payments?status=pending,postponed');
      setBills(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Failed to fetch unpaid bills', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchUnpaidBills();
    }, [fetchUnpaidBills])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchUnpaidBills();
  };

  const handleTogglePostpone = (item: any) => {
    const isPostponed = item.status === 'postponed';
    const nextStatus = isPostponed ? 'pending' : 'postponed';
    const title = isPostponed
      ? (t('billing.unpostponePay') || 'Batalkan Tunda Bayar')
      : (t('billing.postponePay') || 'Tunda Bayar');
    const message = isPostponed
      ? `Kembalikan tagihan ${item.customerName || item.username} (${item.invoiceNumber}) ke status Belum Bayar?`
      : (t('billing.postponeConfirm') || `Tunda pembayaran tagihan ${item.customerName || item.username} (${item.invoiceNumber}) agar tidak terisolir otomatis?`);

    showAlert({
      title,
      message,
      type: 'warning',
      confirmText: isPostponed ? 'Ya, Batalkan Tunda' : 'Ya, Tunda Bayar',
      onConfirm: async () => {
        try {
          setProcessingId(item.id);
          await apiClient.put(`/api/billing/payments/${item.id}`, { status: nextStatus });
          setBills((prev) =>
            prev.map((b) => (b.id === item.id ? { ...b, status: nextStatus } : b))
          );
          showAlert({
            title: t('common.success'),
            message: isPostponed
              ? (t('billing.unpostponeSuccess') || 'Status tunda bayar berhasil dibatalkan.')
              : (t('billing.postponeSuccess') || 'Tagihan berhasil ditunda.'),
            type: 'success',
          });
        } catch (err: any) {
          showAlert({
            title: t('common.error'),
            message: err?.response?.data?.error || t('billing.postponeError') || 'Gagal memperbarui status tagihan.',
            type: 'error',
          });
        } finally {
          setProcessingId(null);
        }
      },
    });
  };

  const q = searchQuery.trim().toLowerCase();
  const searchedBills = bills.filter(
    (bill) =>
      (bill.username || '').toLowerCase().includes(q) ||
      (bill.customerName || '').toLowerCase().includes(q) ||
      (bill.invoiceNumber || '').toLowerCase().includes(q)
  );

  const pendingCount = searchedBills.filter((b) => b.status !== 'postponed').length;
  const postponedCount = searchedBills.filter((b) => b.status === 'postponed').length;

  const filteredBills = searchedBills.filter((b) => {
    if (activeTab === 'pending') return b.status !== 'postponed';
    if (activeTab === 'postponed') return b.status === 'postponed';
    return true;
  });

  const getMonthName = (month: number) => {
    const months = [
      t('billing.january') || 'Jan',
      t('billing.february') || 'Feb',
      t('billing.march') || 'Mar',
      t('billing.april') || 'Apr',
      t('billing.may') || 'Mei',
      t('billing.june') || 'Jun',
      t('billing.july') || 'Jul',
      t('billing.august') || 'Agu',
      t('billing.september') || 'Sep',
      t('billing.october') || 'Okt',
      t('billing.november') || 'Nov',
      t('billing.december') || 'Des',
    ];
    return months[month] || '';
  };

  const renderItem = ({ item }: { item: any }) => {
    const isPostponed = item.status === 'postponed';
    const accentColor = isPostponed ? palette.warning500 : palette.danger500;
    const isBusy = processingId === item.id;

    return (
      <GlassCard
        borderGlowColor={isDark ? alpha(accentColor, 0.35) : undefined}
        style={styles.cardSpacing}
      >
        <View style={styles.cardInner}>
          <View
            style={[
              styles.billIcon,
              {
                backgroundColor: isDark
                  ? alpha(accentColor, 0.18)
                  : isPostponed
                  ? palette.warning100
                  : palette.danger100,
              },
            ]}
          >
            {isPostponed ? (
              <PauseCircle size={22} color={accentColor} />
            ) : (
              <Banknote size={22} color={accentColor} />
            )}
          </View>
          <View style={styles.billInfo}>
            <View style={styles.billHeader}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={[styles.username, { color: colors.text }]} numberOfLines={1}>
                  {item.customerName || item.username}
                </Text>
                {item.customerName && item.customerName !== item.username ? (
                  <Text style={[styles.subUsername, { color: colors.textSecondary }]} numberOfLines={1}>
                    {item.username}
                  </Text>
                ) : null}
              </View>
              <Text style={[styles.amount, { color: accentColor }]}>
                Rp {Number(item.amount || 0).toLocaleString('id-ID')}
              </Text>
            </View>

            <View style={styles.invoiceRow}>
              <Text style={[styles.invoiceLabel, { color: colors.textSecondary }]}>
                {t('billing.invoice')}:{' '}
              </Text>
              <Text style={[styles.invoice, { color: colors.textSecondary }]} numberOfLines={1}>
                {item.invoiceNumber}
              </Text>
            </View>

            <View style={styles.periodRow}>
              <View
                style={[
                  styles.periodBadge,
                  {
                    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.slate[100],
                    borderColor: isDark ? GOLD_BORDER : colors.border,
                  },
                ]}
              >
                <Clock size={11} color={colors.textSecondary} />
                <Text style={[styles.periodText, { color: colors.textSecondary }]}>
                  {getMonthName(item.month)} {item.year}
                </Text>
              </View>

              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: isDark
                      ? alpha(accentColor, 0.18)
                      : isPostponed
                      ? palette.warning100
                      : palette.danger100,
                  },
                ]}
              >
                <Text style={[styles.statusBadgeText, { color: accentColor }]}>
                  {isPostponed ? (t('billing.postponed') || 'TUNDA BAYAR').toUpperCase() : (t('dashboard.unpaid') || 'BELUM BAYAR').toUpperCase()}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View
          style={[
            styles.actionsRow,
            { borderTopColor: isDark ? GOLD_DIVIDER : colors.border },
          ]}
        >
          <AnimatedPressable
            onPress={() => handleTogglePostpone(item)}
            disabled={isBusy}
            style={[
              styles.actionBtn,
              {
                backgroundColor: isDark
                  ? alpha(palette.warning500, 0.16)
                  : palette.warning100,
                borderColor: alpha(palette.warning500, 0.4),
              },
            ]}
          >
            {isBusy ? (
              <ActivityIndicator size="small" color={palette.warning500} />
            ) : isPostponed ? (
              <>
                <RotateCcw size={14} color={colors.warningText} />
                <Text style={[styles.actionBtnText, { color: colors.warningText }]}>
                  {t('billing.unpostponePay') || 'Batal Tunda'}
                </Text>
              </>
            ) : (
              <>
                <PauseCircle size={14} color={colors.warningText} />
                <Text style={[styles.actionBtnText, { color: colors.warningText }]}>
                  {t('billing.postponePay') || 'Tunda Bayar'}
                </Text>
              </>
            )}
          </AnimatedPressable>

          <AnimatedPressable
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
            style={[
              styles.actionBtn,
              {
                backgroundColor: palette.brand600,
                borderColor: palette.brand500,
              },
            ]}
          >
            <Banknote size={14} color="#ffffff" />
            <Text style={[styles.actionBtnText, { color: colors.textOnPrimary }]}>
              {t('billing.payBill') || 'Bayar'}
            </Text>
          </AnimatedPressable>
        </View>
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
        title={activeTab === 'postponed' ? (t('billing.postponedBills') || 'Tunda Bayar') : t('billing.unpaidBills')}
        onBackPress={() => goBackSafe(navigation, { name: 'Home', params: { screen: 'DashboardTab' } })}
        rightElement={
          <AnimatedPressable
            onPress={() =>
              navigation.navigate('PaymentHistory', {
                name: t('billing.paidBills'),
                initialFilter: 'completed',
              })
            }
            style={[
              styles.historyCircleBtn,
              {
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0,0,0,0.05)',
                borderColor: isDark ? GOLD_BORDER : colors.border,
              },
            ]}
          >
            <FileText size={18} color={colors.text} />
          </AnimatedPressable>
        }
      />

      <View style={styles.searchSection}>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          <NeonPill
            label={`${t('users.all') || 'Semua'} (${searchedBills.length})`}
            active={activeTab === 'all'}
            onPress={() => setActiveTab('all')}
            gradientColors={[palette.brand500, palette.brand600]}
          />
          <NeonPill
            label={`${t('dashboard.unpaid') || 'Belum Bayar'} (${pendingCount})`}
            active={activeTab === 'pending'}
            onPress={() => setActiveTab('pending')}
            gradientColors={[palette.danger500, palette.danger600]}
          />
          <NeonPill
            label={`${t('billing.postponePay') || 'Tunda Bayar'} (${postponedCount})`}
            active={activeTab === 'postponed'}
            onPress={() => setActiveTab('postponed')}
            gradientColors={[palette.warning500, palette.warning600]}
          />
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.gold} />
        </View>
      ) : (
        <FlatList
          data={filteredBills}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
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
            <View style={styles.emptyState}>
              <CreditCard size={48} color={isDark ? palette.brand600 : colors.textSecondary} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>{t('billing.noBills')}</Text>
              <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                {t('billing.noBillsDesc')}
              </Text>
            </View>
          }
        />
      )}
      {/* Pencarian di bawah: naik mengikuti keyboard */}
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
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  historyCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  searchSection: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 14,
    height: 48,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    fontWeight: '600',
  },
  tabsRow: {
    paddingTop: 10,
    paddingBottom: 4,
    gap: 8,
  },
  cardSpacing: {
    marginBottom: 12,
  },
  cardInner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  billIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  billInfo: {
    flex: 1,
  },
  billHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  username: {
    fontSize: 14,
    fontWeight: '800',
  },
  subUsername: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  amount: {
    fontSize: 14,
    fontWeight: '800',
  },
  invoiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  invoiceLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  invoice: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  periodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 0.5,
    gap: 4,
  },
  periodText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 6,
    borderWidth: 1,
    gap: 6,
  },
  actionBtnText: {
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
    flexGrow: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 70,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 14,
  },
  emptyDesc: {
    fontSize: 13,
    marginTop: 4,
    textAlign: 'center',
  },
});
