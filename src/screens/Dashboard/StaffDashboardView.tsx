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
  ClipboardCheck, 
  Settings, 
  ChevronRight, 
  LogOut, 
  ArrowUpRight, 
  HelpCircle, 
  Map, 
  Bell 
} from 'lucide-react-native';
import DonutChart from '../../components/DonutChart';
import FinancialWidget from '../../components/FinancialWidget';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import apiClient from '../../api/client';
import StatCard from '../../components/StatCard';
import { useLanguage } from '../../context/LanguageContext';
import { useAlert } from '../../context/AlertContext';
import { resolveUrl } from '../../utils/url';
import CyberGlowBackground from '../../components/CyberGlowBackground';
import NeonPill from '../../components/NeonPill';
import GlassCard from '../../components/GlassCard';
import AnimatedPressable from '../../components/AnimatedPressable';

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

  const fetchStats = async () => {
    try {
      setLoadingStats(true);
      const [dashRes, billRes] = await Promise.allSettled([
        apiClient.get('/api/dashboard/stats'),
        apiClient.get('/api/billing/stats'),
      ]);

      const dashData   = dashRes.status === 'fulfilled' ? dashRes.value.data : {};
      const billingData = billRes.status === 'fulfilled' ? billRes.value.data : {};

      const totalCustomers = dashData.totalCustomers ?? 0;
      const pppoeActive  = dashData.pppoeActive  ?? 0;
      const pppoeOffline = dashData.pppoeOffline ?? Math.max(0, totalCustomers - pppoeActive);

      setStats({
        ...dashData,
        grossRevenue:    billingData.grossRevenue    ?? dashData.grossRevenue    ?? 0,
        netRevenue:      billingData.netRevenue      ?? dashData.netRevenue      ?? 0,
        staffCommission: billingData.staffCommission ?? dashData.staffCommission ?? 0,
        totalUnpaid:     billingData.totalUnpaid     ?? dashData.totalUnpaid     ?? 0,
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
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />

      {/* Cyber-Aurora Top Navbar */}
      <View style={[styles.topNavBar, { paddingTop: insets.top + 8 }]}>
        <AnimatedPressable
          style={[
            styles.circleButton,
            {
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0,0,0,0.05)',
              borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : colors.border,
            }
          ]}
          onPress={() => navigation.navigate('Profile')}
        >
          {user?.avatar ? (
            <Image source={{ uri: resolveUrl(user.avatar) }} style={styles.avatarMini} />
          ) : (
            <Text style={{ fontSize: 16, fontWeight: '900', color: isDark ? '#ffffff' : colors.text }}>
              {(user?.fullName || user?.username || 'S').charAt(0).toUpperCase()}
            </Text>
          )}
        </AnimatedPressable>

        <View style={styles.navTitleBox}>
          <Text style={[styles.navSubtitle, { color: isDark ? '#c026d3' : colors.primary }]}>
            STAFF / TEKNISI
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
              borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : colors.border,
            }
          ]}
          onPress={() => navigation.navigate('Notification')}
        >
          <Bell size={18} color={isDark ? '#e2e8f0' : colors.text} />
        </AnimatedPressable>
      </View>

      <ScrollView 
        style={styles.fullScrollView}
        contentContainerStyle={{ paddingBottom: 60 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#d946ef" />}
        showsVerticalScrollIndicator={false}
      >
        {/* Pills row */}
        <View style={styles.pillsContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsScroll}>
            <NeonPill
              label="Pelanggan"
              active={true}
              badge={stats.totalCustomers}
              onPress={() => navigation.navigate('CustomerList', { filter: 'all' })}
              gradientColors={['#d946ef', '#7c3aed']}
            />
            <NeonPill
              label="Online"
              badge={stats.pppoeActive}
              onPress={() => navigation.navigate('CustomerList', { filter: 'online' })}
            />
            <NeonPill
              label="Offline"
              badge={stats.pppoeOffline}
              onPress={() => navigation.navigate('CustomerList', { filter: 'offline' })}
            />
            <NeonPill
              label="Peta Pelanggan"
              icon={Map}
              onPress={() => navigation.navigate('MapScreen')}
            />
          </ScrollView>
        </View>

        <View style={styles.bodyContent}>
          {/* Customer Status Donut Chart */}
          <GlassCard
            interactive
            onPress={() => navigation.navigate('CustomerList', { filter: 'all' })}
            borderGlowColor={isDark ? 'rgba(217, 70, 239, 0.35)' : undefined}
            style={styles.chartCardWrapper}
          >
            <View style={styles.chartHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Users size={18} color={isDark ? '#d946ef' : colors.primary} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('dashboard.customerStatus')}</Text>
              </View>
              <Text style={{ fontSize: 12, color: isDark ? '#d946ef' : colors.primary, fontWeight: '800' }}>
                {t('dashboard.seeAll') || 'Detail'}
              </Text>
            </View>

            <View style={{ alignItems: 'center', marginVertical: 8 }}>
              <DonutChart
                size={160}
                strokeWidth={24}
                centerValue={stats?.totalCustomers || 0}
                centerLabel={t('users.all') || 'Semua'}
                darkBackground={isDark}
                segments={[
                  { value: stats?.pppoeActive  || 0, color: '#34d399', label: t('dashboard.pppoeActive')  || 'Online' },
                  { value: stats?.pppoeOffline || 0, color: '#f87171', label: t('dashboard.pppoeOffline') || 'Offline' },
                ]}
              />
            </View>
          </GlassCard>

          {/* Financial Widget & Pending Stats */}
          <View style={styles.cardSpacing}>
            <FinancialWidget
              grossRevenue={stats?.grossRevenue || 0}
              commission={stats?.staffCommission || 0}
              netRevenue={stats?.netRevenue || 0}
              totalUnpaid={stats?.totalUnpaid || 0}
              commissionLabel={t('financial.myCommission') || 'Komisi Saya'}
              title={t('financial.thisMonth') || 'Keuangan Bulan Ini'}
              grossLabel={t('financial.grossRevenue') || 'Total Pendapatan'}
              netLabel={t('financial.netRevenue') || 'Net Income'}
              unpaidLabel={t('financial.unpaid') || 'Belum Bayar'}
            />

            {((stats?.pendingRegistrationsCount || 0) > 0 || (stats?.pendingPaymentsCount || 0) > 0) && (
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                {(stats?.pendingRegistrationsCount || 0) > 0 && (
                  <View style={{ flex: 1 }}>
                    <StatCard
                      title={t('dashboard.pendingApproval') || 'Persetujuan'}
                      value={stats?.pendingRegistrationsCount || 0}
                      icon={UserPlus}
                      color="#f59e0b"
                      subtitle={t('dashboard.awaitingValidation') || 'Menunggu Validasi'}
                      onPress={() => navigation.navigate('PendingRegistrations')}
                    />
                  </View>
                )}
                {(stats?.pendingPaymentsCount || 0) > 0 && (
                  <View style={{ flex: 1 }}>
                    <StatCard
                      title={t('dashboard.pendingPayments') || 'Tagihan'}
                      value={stats?.pendingPaymentsCount || 0}
                      icon={CreditCard}
                      color="#3b82f6"
                      subtitle={t('dashboard.invoicesWaiting') || 'Menunggu Bayar'}
                      onPress={() => navigation.navigate('UnpaidBills')}
                    />
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Main Menu Grid with AnimatedPressable */}
          <View style={styles.cardSpacing}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('dashboard.mainMenu')}</Text>
            </View>
            <View style={styles.menuGrid}>
              <AnimatedPressable style={styles.gridItem} onPress={() => navigation.navigate('CustomerForm', { mode: 'add' })}>
                <View style={[styles.gridIconBox, { backgroundColor: '#10b981' }]}>
                  <UserPlus size={24} color="#ffffff" />
                </View>
                <Text style={[styles.gridLabel, { color: colors.text }]} numberOfLines={2}>{t('users.addUser')}</Text>
              </AnimatedPressable>

              <AnimatedPressable style={styles.gridItem} onPress={() => navigation.navigate('CustomerList')}>
                <View style={[styles.gridIconBox, { backgroundColor: '#6366f1' }]}>
                  <Users size={24} color="#ffffff" />
                </View>
                <Text style={[styles.gridLabel, { color: colors.text }]} numberOfLines={2}>{t('sidebar.users') || 'Pelanggan'}</Text>
              </AnimatedPressable>

              <AnimatedPressable style={styles.gridItem} onPress={() => navigation.navigate('MapScreen')}>
                <View style={[styles.gridIconBox, { backgroundColor: '#0284c7' }]}>
                  <Map size={24} color="#ffffff" />
                </View>
                <Text style={[styles.gridLabel, { color: colors.text }]} numberOfLines={2}>{t('dashboard.customerMap') || 'Peta'}</Text>
              </AnimatedPressable>

              <AnimatedPressable style={styles.gridItem} onPress={() => navigation.navigate('PendingRegistrations')}>
                <View style={[styles.gridIconBox, { backgroundColor: '#f59e0b' }]}>
                  <ClipboardCheck size={24} color="#ffffff" />
                </View>
                <Text style={[styles.gridLabel, { color: colors.text }]} numberOfLines={2}>{t('sidebar.approvals') || 'Persetujuan'}</Text>
              </AnimatedPressable>

              <AnimatedPressable style={styles.gridItem} onPress={() => navigation.navigate('BillingTab')}>
                <View style={[styles.gridIconBox, { backgroundColor: '#ea580c' }]}>
                  <CreditCard size={24} color="#ffffff" />
                </View>
                <Text style={[styles.gridLabel, { color: colors.text }]} numberOfLines={2}>{t('sidebar.billing')}</Text>
              </AnimatedPressable>

              <AnimatedPressable style={styles.gridItem} onPress={() => navigation.navigate('Ticket')}>
                <View style={[styles.gridIconBox, { backgroundColor: '#db2777' }]}>
                  <HelpCircle size={24} color="#ffffff" />
                </View>
                <Text style={[styles.gridLabel, { color: colors.text }]} numberOfLines={2}>Tiket</Text>
              </AnimatedPressable>
            </View>
          </View>

          {/* Recent Invoices */}
          <GlassCard style={styles.cardSpacing}>
            <View style={styles.sectionHeaderBetween}>
              <View>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('dashboard.recentInvoices') || 'Invoice Terbaru'}</Text>
                <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>{t('dashboard.latestPaid') || 'Transaksi terbayar terakhir'}</Text>
              </View>
              <AnimatedPressable onPress={() => navigation.navigate('FinancialReport')}>
                <Text style={{ fontSize: 12, color: isDark ? '#d946ef' : colors.primary, fontWeight: '800' }}>
                  {t('dashboard.seeAll') || 'Semua'}
                </Text>
              </AnimatedPressable>
            </View>

            {(stats?.recentTransactions || []).length > 0 ? (
              stats.recentTransactions.slice(0, 5).map((item: any) => (
                <View key={item.id} style={[styles.transactionItem, { borderBottomColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }]}>
                  <View style={[styles.txAvatarCircle, { backgroundColor: isDark ? 'rgba(217, 70, 239, 0.18)' : '#eff6ff' }]}>
                    <Text style={[styles.txAvatarText, { color: isDark ? '#d946ef' : colors.primary }]}>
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
                      <ArrowUpRight size={11} color="#10b981" />
                      <Text style={[styles.txMethodText, { color: isDark ? '#34d399' : '#059669' }]}>{(item.method || 'CASH').toUpperCase()}</Text>
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.transactionAmount, { color: isDark ? '#34d399' : '#059669', backgroundColor: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5' }]}>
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
                  <Settings size={20} color={isDark ? '#e2e8f0' : colors.text} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[styles.menuListTitle, { color: colors.text }]}>{t('sidebar.settings')}</Text>
                  <Text style={[styles.menuListSubtitle, { color: colors.textSecondary }]}>{t('dashboard.accountSettingsPrefs')}</Text>
                </View>
                <ChevronRight size={18} color={isDark ? '#94a3b8' : '#64748b'} />
              </View>
            </GlassCard>

            <GlassCard
              interactive
              borderGlowColor="rgba(239, 68, 68, 0.3)"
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
                <View style={[styles.menuListIconWrapper, { backgroundColor: 'rgba(239, 68, 68, 0.15)' }]}>
                  <LogOut size={20} color="#ef4444" />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[styles.menuListTitle, { color: '#ef4444' }]}>{t('common.logout') || 'Keluar'}</Text>
                  <Text style={[styles.menuListSubtitle, { color: isDark ? '#f87171' : '#dc2626' }]}>{t('dashboard.endSessionNow')}</Text>
                </View>
                <ChevronRight size={18} color="#ef4444" />
              </View>
            </GlassCard>
          </View>
        </View>
      </ScrollView>

      {loadingStats && !refreshing && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#d946ef" />
          <Text style={[styles.loadingText, { color: isDark ? '#e2e8f0' : colors.text }]}>{t('common.loading')}</Text>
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
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  navTitle: {
    fontSize: 17,
    fontWeight: '900',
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
    fontSize: 11,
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
    shadowColor: '#c026d3',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  gridLabel: {
    fontSize: 11,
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
    fontSize: 10,
    marginTop: 1,
  },
  txMethodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  txMethodText: {
    fontSize: 9,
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
    fontSize: 11,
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
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(7, 8, 20, 0.75)',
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
