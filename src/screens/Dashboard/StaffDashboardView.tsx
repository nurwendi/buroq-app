import StaggerIn from '../../components/StaggerIn';
import { loadScreenCache, saveScreenCache } from '../../utils/screenCache';
import { roleLabel } from '../../utils/roleLabel';
import RevenueChartCard from '../../components/RevenueChartCard';
import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  ScrollView, 
  RefreshControl, 
  ActivityIndicator, 
  Image, 
  StatusBar 
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
  CreditCard, 
  Users, 
  UserPlus,  
  Settings, 
  ChevronRight, 
  LogOut, 
  ArrowUpRight, 
  HelpCircle,  
  Bell,
  Activity
} from 'lucide-react-native';
import FinancialWidget from '../../components/FinancialWidget';
import { useTheme } from '../../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import GettingStartedCard, { TECHNICIAN_STEPS } from '../../components/GettingStartedCard';
import { useAuth } from '../../context/AuthContext';
import apiClient from '../../api/client';
import { syncWidgetStats } from '../../utils/widgetSync';
import StatCard from '../../components/StatCard';
import { useLanguage } from '../../context/LanguageContext';
import { useAlert } from '../../context/AlertContext';
import { resolveUrl } from '../../utils/url';
import CyberGlowBackground from '../../components/CyberGlowBackground';
import GlassCard from '../../components/GlassCard';
import AnimatedPressable from '../../components/AnimatedPressable';

import { palette, alpha, GOLD_BORDER, GOLD_DIVIDER } from '../../theme/palette';
import { markAppReady } from '../../utils/appReady';
import { CustomerStatusCard, UnpaidAndApprovalRow, QuickMenu, PhoneReminder } from '../../components/DashboardBlocks';
export default function StaffDashboardView() {
  const { user, logout } = useAuth();
  const { isDark, colors } = useTheme();
  const { t, language } = useLanguage();
  const { showAlert } = useAlert();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalCustomers: 0,
    activeCustomers: 0,
    monthlyRevenue: 0,
    pppoeActive: 0,
    pppoeOffline: 0,
    grossRevenue: 0,
    netRevenue: 0,
    staffCommission: 0,
    totalUnpaid: 0,
    pendingPaymentsCount: 0,
    pendingRegistrationsCount: 0,
    recentTransactions: [] as any[]
  });
  const [loadingStats, setLoadingStats] = useState(true);
  // Tutup skeleton pembuka begitu data halaman pertama selesai dimuat
  useEffect(() => { if (!loadingStats) markAppReady(); }, [loadingStats]);

  // Buka seketika: tampilkan data terakhir yang tersimpan, lalu perbarui dari server di belakang
  const hasCacheRef = React.useRef(false);
  useEffect(() => {
    loadScreenCache('staff-dash', user?.id).then((cached: any) => {
      if (cached && !hasCacheRef.current) {
        hasCacheRef.current = true;
        setStats((prev: any) => ({ ...prev, ...cached }));
        setLoadingStats(false);
      }
    });
  }, []);
  useEffect(() => {
    if (!loadingStats) saveScreenCache('staff-dash', user?.id, stats);
  }, [stats, loadingStats]);

  const fetchStats = async () => {
    try {
      if (!hasCacheRef.current) setLoadingStats(true); // ada data tersimpan: perbarui tanpa layar tunggu
      const [dashRes, billRes] = await Promise.allSettled([
        apiClient.get('/api/dashboard/stats'),
        apiClient.get('/api/billing/stats'),
      ]);

      const dashData   = dashRes.status === 'fulfilled' ? dashRes.value.data : {};
      const billingData = billRes.status === 'fulfilled' ? billRes.value.data : {};

      const totalCustomers = dashData.totalCustomers ?? 0;
      const pppoeActive  = dashData.pppoeActive  ?? 0;
      const pppoeOffline = dashData.pppoeOffline ?? Math.max(0, totalCustomers - pppoeActive);
      syncWidgetStats(totalCustomers, pppoeActive, pppoeOffline);

      setStats({
        ...dashData,
        grossRevenue:    billingData.grossRevenue    ?? dashData.grossRevenue    ?? 0,
        netRevenue:      billingData.netRevenue      ?? dashData.netRevenue      ?? 0,
        staffCommission: billingData.staffCommission ?? dashData.staffCommission ?? 0,
        totalUnpaid:     billingData.totalUnpaid     ?? dashData.totalUnpaid     ?? 0,
        revenueChart: billingData.monthlyRevenue || [],
        recentTransactions: billingData.recentTransactions || dashData.recentTransactions || [],
        pendingRegistrationsCount: dashData.pendingRegistrationsCount ?? 0,
        pendingPaymentsCount:      billingData.pendingCount ?? dashData.pendingPaymentsCount ?? 0,
        totalCustomers,
        pppoeActive,
        pppoeOffline,
      });
    } catch (e: any) {
      console.error('Failed to fetch staff stats', e);
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchStats();
    setRefreshing(false);
  };

  return (
    <CyberGlowBackground>
      <StatusBar barStyle={colors.statusBar} translucent backgroundColor="transparent" />

      {/* Cyber-Aurora Top Navbar */}
      <View style={[styles.topNavBar, { paddingTop: insets.top + 8 }]}>
        <AnimatedPressable
          style={[
            styles.circleButton,
            {
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0,0,0,0.05)',
              borderColor: isDark ? GOLD_BORDER : colors.border,
            }
          ]}
          onPress={() => navigation.navigate('Profile')}
        >
          {user?.avatar ? (
            <Image source={{ uri: resolveUrl(user.avatar) }} style={styles.avatarMini} />
          ) : (
            <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>
              {(user?.fullName || user?.username || 'S').charAt(0).toUpperCase()}
            </Text>
          )}
        </AnimatedPressable>

        <View style={styles.navTitleBox}>
          <Text style={[styles.navSubtitle, { color: colors.gold }]}>
            {roleLabel(user?.role, true) || 'TEKNISI'}{(user as any)?.staffNumber ? ` · ID ${(user as any).staffNumber}` : ''}
          </Text>
          <Text style={[styles.navTitle, { color: colors.text }]} numberOfLines={1}>
            {user?.fullName || user?.username}
          </Text>
        </View>

        <AnimatedPressable
          style={[
            styles.circleButton,
            {
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0,0,0,0.05)',
              borderColor: isDark ? GOLD_BORDER : colors.border,
            }
          ]}
          onPress={() => navigation.navigate('Notification')}
        >
          <Bell size={18} color={colors.text} />
        </AnimatedPressable>
      </View>

      <ScrollView 
        style={styles.fullScrollView}
        contentContainerStyle={{ paddingBottom: 60 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.gold} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Panduan singkat untuk teknisi (manager/editor tidak perlu) */}
        {['technician'].includes(String(user?.role)) && (
          <View style={{ paddingHorizontal: 20 }}>
            <GettingStartedCard steps={TECHNICIAN_STEPS} storageKey="buroq.gettingStarted.technician" title="Panduan teknisi" />
          </View>
        )}

        <StaggerIn style={styles.bodyContent}>
          {/* Nomor HP sendiri belum diisi (hanya bila server sudah mengirim field phone) */}
          {user && 'phone' in (user as any) && !String((user as any).phone || '').trim() && (
            <View style={styles.cardSpacing}><PhoneReminder self /></View>
          )}

          {/* 1. Status pelanggan */}
          <View style={styles.cardSpacing}>
            <CustomerStatusCard total={stats?.totalCustomers || 0} online={stats?.pppoeActive || 0} offline={stats?.pppoeOffline || 0} />
          </View>

          {/* Financial Widget & Pending Stats */}
          <View style={styles.cardSpacing}>
            <FinancialWidget
              showUnpaid={false}
              grossRevenue={stats?.grossRevenue || 0}
              commission={stats?.staffCommission || 0}
              netRevenue={stats?.netRevenue || 0}
              totalUnpaid={stats?.totalUnpaid || 0}
              commissionLabel={t('financial.myCommission') || 'Fee Saya'}
              title={t('financial.thisMonth') || 'Keuangan Bulan Ini'}
              grossLabel={t('financial.grossRevenue') || 'Total Pendapatan'}
              netLabel={t('financial.netRevenue') || 'Net Income'}
              unpaidLabel={t('financial.unpaid') || 'Belum Bayar'}
            />

          </View>

          {/* 3. Tagihan belum dibayar + persetujuan */}
          <View style={styles.cardSpacing}>
            <UnpaidAndApprovalRow totalUnpaid={stats?.totalUnpaid || 0} count={(stats as any)?.unpaidBillsCount || 0} collected={stats?.grossRevenue || 0} pendingApprovals={stats?.pendingRegistrationsCount || 0} />
          </View>

          {/* 4. Menu ikon (tanpa judul) */}
          <View style={styles.cardSpacing}>
            <QuickMenu role={String(user?.role || '').toLowerCase()} pendingRegistrations={stats?.pendingRegistrationsCount || 0} />
          </View>
          {/* Grafik pendapatan bulanan */}
          <View style={styles.cardSpacing}>
            <RevenueChartCard data={(stats as any).revenueChart || []} />
          </View>

{/* Recent Invoices */}
          <GlassCard style={styles.cardSpacing}>
            <View style={styles.sectionHeaderBetween}>
              <View>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('dashboard.recentInvoices') || 'Invoice Terbaru'}</Text>
                <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>{t('dashboard.latestPaid') || 'Transaksi terbayar terakhir'}</Text>
              </View>
              <AnimatedPressable onPress={() => navigation.navigate('FinancialReport')}>
                <Text style={{ fontSize: 12, color: colors.gold, fontWeight: '800' }}>
                  {t('dashboard.seeAll') || 'Semua'}
                </Text>
              </AnimatedPressable>
            </View>

            {(stats?.recentTransactions || []).length > 0 ? (
              stats.recentTransactions.slice(0, 5).map((item: any) => (
                <View key={item.id} style={[styles.transactionItem, { borderBottomColor: isDark ? GOLD_DIVIDER : 'rgba(0,0,0,0.04)' }]}>
                  <View style={[styles.txAvatarCircle, { backgroundColor: isDark ? alpha(palette.brand500, 0.18) : palette.neutral100 }]}>
                    <Text style={[styles.txAvatarText, { color: colors.gold }]}>
                      {item.customerName ? String(item.customerName).charAt(0).toUpperCase() : '?'}
                    </Text>
                  </View>
                  <View style={{ flex: 1, minWidth: 0, marginHorizontal: 10 }}>
                    <Text style={[styles.transactionCustomerName, { color: colors.text }]} numberOfLines={1}>{item.customerName}</Text>
                    {item.invoiceNumber && (
                      <Text style={[styles.txInvoiceNumber, { color: colors.textSecondary }]}>
                        {item.invoiceNumber}
                      </Text>
                    )}
                    <View style={styles.txMethodRow}>
                      <ArrowUpRight size={11} color={palette.success500} />
                      <Text style={[styles.txMethodText, { color: colors.successText }]}>{(item.method || 'CASH').toUpperCase()}</Text>
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.transactionAmount, { color: colors.successText, backgroundColor: isDark ? alpha(palette.success500, 0.15) : palette.neutral50 }]}>
                      Rp {(item.amount || 0).toLocaleString('id-ID')}
                    </Text>
                    <Text style={[styles.transactionDate, { color: colors.textSecondary }]}>
                      {new Date(item.date).toLocaleDateString(language === 'id' ? 'id-ID' : 'en-US', { day: 'numeric', month: 'short' })}
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <Text style={[styles.noData, { color: colors.textSecondary }]}>{t('dashboard.noRecentTransactions') || 'Belum ada transaksi'}</Text>
            )}
          </GlassCard>

          {/* Settings & Logout */}
          <View style={{ gap: 10, marginTop: 4 }}>
            <GlassCard
              interactive
              onPress={() => navigation.navigate('SettingsTab')}
            >
              <View style={styles.listRow}>
                <View style={[styles.menuListIconWrapper, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0,0,0,0.05)' }]}>
                  <Settings size={20} color={colors.text} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[styles.menuListTitle, { color: colors.text }]}>{t('sidebar.settings')}</Text>
                  <Text style={[styles.menuListSubtitle, { color: colors.textSecondary }]}>{t('dashboard.accountSettingsPrefs')}</Text>
                </View>
                <ChevronRight size={18} color={colors.gold} />
              </View>
            </GlassCard>

            <GlassCard
              interactive
              borderGlowColor={alpha(palette.danger500, 0.3)}
              onPress={() => {
                showAlert({
                  title: t('profile.logoutConfirmTitle'),
                  message: t('profile.logoutConfirmMsg'),
                  type: 'warning',
                  confirmText: t('profile.logoutBtn'),
                  onConfirm: () => logout()
                });
              }}
            >
              <View style={styles.listRow}>
                <View style={[styles.menuListIconWrapper, { backgroundColor: alpha(palette.danger500, 0.15) }]}>
                  <LogOut size={20} color={palette.danger500} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[styles.menuListTitle, { color: palette.danger500 }]}>{t('common.logout') || 'Keluar'}</Text>
                  <Text style={[styles.menuListSubtitle, { color: colors.dangerText }]}>{t('dashboard.endSessionNow')}</Text>
                </View>
                <ChevronRight size={18} color={palette.danger500} />
              </View>
            </GlassCard>
          </View>
        </StaggerIn>
      </ScrollView>

      {loadingStats && !refreshing && !hasCacheRef.current && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={colors.gold} />
          <Text style={[styles.loadingText, { color: colors.text }]}>{t('common.loading')}</Text>
        </View>
      )}
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  fullScrollView: {
    flex: 1,
  },
  topNavBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 10,
    zIndex: 10,
  },
  circleButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  avatarMini: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  navTitleBox: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 10,
  },
  navSubtitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  navTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  pillsContainer: {
    marginBottom: 14,
  },
  pillsScroll: {
    paddingHorizontal: 18,
    paddingVertical: 4,
    gap: 8,
  },
  bodyContent: {
    paddingHorizontal: 18,
  },
  cardSpacing: {
    marginBottom: 14,
  },
  chartCardWrapper: {
    marginBottom: 14,
    padding: 20,
    position: 'relative',
    overflow: 'hidden',
  },
  chartHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionHeader: {
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionHeaderBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridItem: {
    width: '22%',
    alignItems: 'center',
    gap: 6,
  },
  gridIconBox: {
    width: 58,
    height: 58,
    borderRadius: 29,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: palette.brand600,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 4,
  },
  gridLabel: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  txAvatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  txAvatarText: {
    fontSize: 15,
    fontWeight: '800',
  },
  transactionCustomerName: {
    fontSize: 13,
    fontWeight: '800',
  },
  txInvoiceNumber: {
    fontSize: 12,
    marginTop: 1,
  },
  txMethodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  txMethodText: {
    fontSize: 12,
    fontWeight: '800',
  },
  transactionAmount: {
    fontSize: 13,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  transactionDate: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 3,
  },
  noData: {
    padding: 24,
    textAlign: 'center',
    fontSize: 13,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuListIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuListTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  menuListSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: alpha(palette.neutral950, 0.75),
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  loadingText: {
    marginTop: 10,
    fontWeight: '700',
    fontSize: 13,
  },
});
