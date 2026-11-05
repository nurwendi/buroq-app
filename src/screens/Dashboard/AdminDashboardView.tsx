import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  RefreshControl, 
  TouchableOpacity, 
  ScrollView, 
  StatusBar, 
  ActivityIndicator,
  Image,
  Platform
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
  Users, 
  UserPlus,
  ClipboardCheck,
  Megaphone,
  CreditCard,
  Clock,
  ChevronRight,
  Bell,
  Settings,
  LogOut,
  Shield,
  Activity,
  Wifi,
  ArrowUpRight,
  HelpCircle,
  Map,
  DollarSign
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import DonutChart from '../../components/DonutChart';
import FinancialWidget from '../../components/FinancialWidget';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import apiClient from '../../api/client';
import StatCard from '../../components/StatCard';
import { useLanguage } from '../../context/LanguageContext';
import { useAlert } from '../../context/AlertContext';
import { resolveUrl } from '../../utils/url';
import CyberGlowBackground from '../../components/CyberGlowBackground';
import NeonPill from '../../components/NeonPill';
import GlassCard from '../../components/GlassCard';
import AnimatedPressable from '../../components/AnimatedPressable';

export default function AdminDashboardView() {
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
    routersCount: 0,
    monthlyRevenue: 0,
    pppoeActive: 0,
    pppoeOffline: 0,
    routers: [] as any[],
    unpaidBillsCount: 0,
    adminCount: 0,
    pendingPayments: [] as any[],
    pendingCount: 0,
    pendingRegistrationsCount: 0,
    pendingPaymentsCount: 0,
    grossRevenue: 0,
    netRevenue: 0,
    staffCommission: 0,
    totalUnpaid: 0,
    recentTransactions: [] as any[]
  });
  const [loadingStats, setLoadingStats] = useState(true);

  const fetchStats = async () => {
    try {
      setLoadingStats(true);
      const [adminRes, dashRes, billRes, reportRes] = await Promise.allSettled([
        apiClient.get('/api/admin/stats'),
        apiClient.get('/api/dashboard/stats'),
        apiClient.get('/api/billing/stats'),
        apiClient.get('/api/reports/financial'),
      ]);

      const adminData  = adminRes.status  === 'fulfilled' ? adminRes.value.data  : {};
      const dashData   = dashRes.status   === 'fulfilled' ? dashRes.value.data   : {};
      const billingData = billRes.status  === 'fulfilled' ? billRes.value.data  : {};
      const reportData = reportRes.status === 'fulfilled' ? reportRes.value.data : {};

      const totalCustomers = adminData.totalCustomers ?? dashData.totalCustomers ?? 0;
      const pppoeActive  = adminData.pppoeActive  ?? dashData.pppoeActive  ?? 0;
      const pppoeOffline = adminData.pppoeOffline ?? dashData.pppoeOffline ?? Math.max(0, totalCustomers - pppoeActive);

      setStats({
        ...dashData,
        ...adminData,
        grossRevenue:    billingData.grossRevenue    ?? adminData.grossRevenue    ?? reportData?.summary?.totalRevenue      ?? 0,
        netRevenue:      billingData.netRevenue      ?? adminData.netRevenue      ?? reportData?.summary?.netIncome         ?? 0,
        staffCommission: billingData.staffCommission ?? adminData.staffCommission ?? reportData?.summary?.totalCommissions  ?? 0,
        totalUnpaid:     billingData.totalUnpaid     ?? adminData.totalUnpaid     ?? reportData?.summary?.totalUnpaid       ?? 0,
        recentTransactions: billingData.recentTransactions || adminData.recentTransactions || [],
        pendingRegistrationsCount: adminData.pendingRegistrationsCount ?? 0,
        pendingPaymentsCount:      adminData.pendingPaymentsCount      ?? billingData.pendingCount ?? 0,
        pendingCount:              adminData.pendingCount              ?? billingData.pendingCount ?? 0,
        totalCustomers,
        pppoeActive,
        pppoeOffline,
      });
    } catch (e: any) {
      console.error('Failed to fetch admin stats', e);
      showAlert({
        title: t('common.error') || 'Error',
        message: e.response?.data?.error || t('common.fetchError') || 'Failed to fetch dashboard statistics.',
        type: 'error'
      });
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
              {(user?.fullName || user?.username || 'A').charAt(0).toUpperCase()}
            </Text>
          )}
        </AnimatedPressable>

        <View style={styles.navTitleBox}>
          <Text style={[styles.navSubtitle, { color: isDark ? '#c026d3' : colors.primary }]}>
            ADMINISTRATOR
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
        {/* Filter Pills Row */}
        <View style={styles.pillsContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsScroll}>
            <NeonPill
              label={t('users.all') || 'Semua'}
              active={true}
              badge={stats.totalCustomers}
              onPress={() => navigation.navigate('CustomerList', { filter: 'all' })}
              gradientColors={['#d946ef', '#7c3aed']}
            />
            <NeonPill
              label={t('dashboard.pppoeActive') || 'Online'}
              badge={stats.pppoeActive}
              onPress={() => navigation.navigate('CustomerList', { filter: 'online' })}
            />
            <NeonPill
              label={t('dashboard.pppoeOffline') || 'Offline'}
              badge={stats.pppoeOffline}
              onPress={() => navigation.navigate('CustomerList', { filter: 'offline' })}
            />
            {(stats.pendingRegistrationsCount > 0) && (
              <NeonPill
                label={t('sidebar.approvals') || 'Persetujuan'}
                badge={stats.pendingRegistrationsCount}
                onPress={() => navigation.navigate('PendingRegistrations')}
              />
            )}
            <NeonPill
              label={t('financial.unpaid') || 'Tagihan'}
              badge={stats.totalUnpaid > 0 ? '!' : 0}
              onPress={() => navigation.navigate('UnpaidBills')}
            />
          </ScrollView>
        </View>

        <View style={styles.bodyContent}>
          {/* CENTERPIECE: Donut Chart Hero in Cyber-Aurora Glow Frame */}
          <GlassCard
            interactive
            onPress={() => navigation.navigate('CustomerList', { filter: 'all' })}
            borderGlowColor={isDark ? 'rgba(217, 70, 239, 0.35)' : undefined}
            style={styles.chartCardWrapper}
          >
            {/* Ambient Halo behind the chart */}
            <View style={styles.chartGlowAura} pointerEvents="none">
              <LinearGradient
                colors={['rgba(217, 70, 239, 0.22)', 'rgba(6, 182, 212, 0.15)', 'transparent']}
                style={StyleSheet.absoluteFill}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              />
            </View>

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
              commissionLabel={t('financial.agentCommission') || 'Komisi Agen'}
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
                      title={t('dashboard.pendingApproval') || 'Persetujuan User'}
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
                      title={t('dashboard.pendingPayments') || 'Tagihan Pending'}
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

          {/* Router Status Card */}
          {(stats?.routers || []).length > 0 && (
            <View style={styles.cardSpacing}>
              <View style={styles.sectionHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Activity size={18} color={isDark ? '#06b6d4' : colors.primary} />
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('routers.title') || 'STATUS ROUTER'}</Text>
                </View>
              </View>
              {(stats.routers || []).map((router: any) => {
                const isOnline = router.status === 'online';
                const cpuLoad  = router.cpuLoad || 0;
                const memPct   = router.memoryTotal > 0
                  ? Math.round((router.memoryUsed / router.memoryTotal) * 100)
                  : 0;
                const formatMB = (b: number) => b > 0 ? (b / (1024 * 1024)).toFixed(0) + ' MB' : '0 MB';

                return (
                  <GlassCard key={router.id} style={{ marginBottom: 10 }}>
                    <View style={styles.routerInternalHeader}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <View style={[styles.statusDotSmall, { backgroundColor: isOnline ? '#10b981' : '#ef4444' }]} />
                        <Text style={[styles.routerNameText, { color: colors.text }]}>{router.name || 'Router'}</Text>
                        {isOnline && router.identity && (
                          <Text style={[styles.routerIdBadge, { color: isDark ? '#93c5fd' : '#2563eb' }]}>
                            🆔 {router.identity}
                          </Text>
                        )}
                      </View>
                      <View style={[styles.onlinePillBadge, { backgroundColor: isOnline ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)' }]}>
                        <Text style={{ fontSize: 10, fontWeight: '800', color: isOnline ? '#10b981' : '#ef4444' }}>
                          {isOnline ? 'Online' : 'Offline'}
                        </Text>
                      </View>
                    </View>

                    {isOnline && (
                      <View style={{ gap: 8, marginTop: 4 }}>
                        <View>
                          <View style={styles.barLabelRow}>
                            <Text style={[styles.barLabel, { color: colors.textSecondary }]}>CPU Load</Text>
                            <Text style={[styles.barValue, { color: cpuLoad > 80 ? '#ef4444' : (isDark ? '#38bdf8' : colors.primary) }]}>{cpuLoad}%</Text>
                          </View>
                          <View style={[styles.barTrack, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0' }]}>
                            <View style={[styles.barFill, { width: `${cpuLoad}%`, backgroundColor: cpuLoad > 80 ? '#ef4444' : '#06b6d4' }]} />
                          </View>
                        </View>
                        <View>
                          <View style={styles.barLabelRow}>
                            <Text style={[styles.barLabel, { color: colors.textSecondary }]}>RAM ({formatMB(router.memoryUsed)})</Text>
                            <Text style={[styles.barValue, { color: '#a78bfa' }]}>{memPct}%</Text>
                          </View>
                          <View style={[styles.barTrack, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0' }]}>
                            <View style={[styles.barFill, { width: `${memPct}%`, backgroundColor: '#8b5cf6' }]} />
                          </View>
                        </View>
                      </View>
                    )}
                  </GlassCard>
                );
              })}
            </View>
          )}

          {/* Main Menu Grid with AnimatedPressable */}
          <View style={styles.cardSpacing}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('dashboard.mainMenu')}</Text>
            </View>
            <View style={styles.menuGrid}>
              <AnimatedPressable style={styles.gridItem} onPress={() => navigation.navigate('CustomerForm', { mode: 'add' })}>
                <LinearGradient colors={['#34d399', '#10b981']} style={styles.gridIconBox}>
                  <UserPlus size={24} color="#ffffff" />
                </LinearGradient>
                <Text style={[styles.gridLabel, { color: colors.text }]} numberOfLines={2}>{t('common.add')}</Text>
              </AnimatedPressable>

              <AnimatedPressable style={styles.gridItem} onPress={() => navigation.navigate('CustomerList')}>
                <LinearGradient colors={['#818cf8', '#6366f1']} style={styles.gridIconBox}>
                  <Users size={24} color="#ffffff" />
                </LinearGradient>
                <Text style={[styles.gridLabel, { color: colors.text }]} numberOfLines={2}>{t('sidebar.users')}</Text>
              </AnimatedPressable>

              <AnimatedPressable style={styles.gridItem} onPress={() => navigation.navigate('MapScreen')}>
                <LinearGradient colors={['#38bdf8', '#0284c7']} style={styles.gridIconBox}>
                  <Map size={24} color="#ffffff" />
                </LinearGradient>
                <Text style={[styles.gridLabel, { color: colors.text }]} numberOfLines={2}>{t('dashboard.customerMap') || 'Peta'}</Text>
              </AnimatedPressable>

              <AnimatedPressable style={styles.gridItem} onPress={() => navigation.navigate('PendingRegistrations')}>
                <LinearGradient colors={['#fbbf24', '#f59e0b']} style={styles.gridIconBox}>
                  <ClipboardCheck size={24} color="#ffffff" />
                </LinearGradient>
                <Text style={[styles.gridLabel, { color: colors.text }]} numberOfLines={2}>{t('sidebar.approvals') || 'Persetujuan'}</Text>
              </AnimatedPressable>

              <AnimatedPressable style={styles.gridItem} onPress={() => navigation.navigate('BillingTab')}>
                <LinearGradient colors={['#fb923c', '#ea580c']} style={styles.gridIconBox}>
                  <CreditCard size={24} color="#ffffff" />
                </LinearGradient>
                <Text style={[styles.gridLabel, { color: colors.text }]} numberOfLines={2}>{t('sidebar.billing')}</Text>
              </AnimatedPressable>

              <AnimatedPressable style={styles.gridItem} onPress={() => navigation.navigate('Broadcast')}>
                <LinearGradient colors={['#f43f5e', '#e11d48']} style={styles.gridIconBox}>
                  <Megaphone size={24} color="#ffffff" />
                </LinearGradient>
                <Text style={[styles.gridLabel, { color: colors.text }]} numberOfLines={2}>{t('sidebar.broadcast')}</Text>
              </AnimatedPressable>

              <AnimatedPressable style={styles.gridItem} onPress={() => navigation.navigate('SystemUsers')}>
                <LinearGradient colors={['#22d3ee', '#0891b2']} style={styles.gridIconBox}>
                  <Shield size={24} color="#ffffff" />
                </LinearGradient>
                <Text style={[styles.gridLabel, { color: colors.text }]} numberOfLines={2}>{t('appSettings.systemUsers')}</Text>
              </AnimatedPressable>

              <AnimatedPressable style={styles.gridItem} onPress={() => navigation.navigate('Ticket')}>
                <LinearGradient colors={['#e879f9', '#c026d3']} style={styles.gridIconBox}>
                  <HelpCircle size={24} color="#ffffff" />
                </LinearGradient>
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
          <View style={{ gap: 10, marginTop: 6 }}>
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
                  <Text style={[styles.menuListSubtitle, { color: colors.textSecondary }]}>{t('dashboard.systemAppConfig')}</Text>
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
    fontSize: 10,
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
  chartGlowAura: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 24,
    opacity: 0.6,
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
  routerInternalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusDotSmall: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  routerNameText: {
    fontSize: 14,
    fontWeight: '800',
  },
  routerIdBadge: {
    fontSize: 10,
    fontWeight: '700',
  },
  onlinePillBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  barLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  barLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  barValue: {
    fontSize: 11,
    fontWeight: '800',
  },
  barTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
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
