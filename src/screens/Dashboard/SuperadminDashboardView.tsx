import StaggerIn from '../../components/StaggerIn';
import { loadScreenCache, saveScreenCache } from '../../utils/screenCache';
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
  Users,
  Shield,
  Activity,
  Settings,
  Megaphone,
  ChevronRight,
  LogOut,
  AlertCircle,
  UserPlus,
  Wifi,
  ClipboardCheck,
  HelpCircle,
  Map,
  Bell
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import DonutChart from '../../components/DonutChart';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useAlert } from '../../context/AlertContext';
import apiClient from '../../api/client';
import { syncWidgetStats } from '../../utils/widgetSync';
import StatCard from '../../components/StatCard';
import { resolveUrl } from '../../utils/url';
import CyberGlowBackground from '../../components/CyberGlowBackground';
import NeonPill from '../../components/NeonPill';
import GlassCard from '../../components/GlassCard';
import AnimatedPressable from '../../components/AnimatedPressable';

import { palette, alpha, GOLD_BORDER, GOLD_DIVIDER } from '../../theme/palette';
import { markAppReady } from '../../utils/appReady';
const ProgressMeter = ({ value, label, color }: { value: number, label: string, color: string }) => (
  <View style={styles.meterContainer}>
    <View style={styles.meterLabelRow}>
      <Text style={styles.meterLabel}>{label}</Text>
      <Text style={[styles.meterValue, { color }]}>{value}%</Text>
    </View>
    <View style={styles.meterTrack}>
      <View style={[styles.meterFill, { width: `${value}%`, backgroundColor: color }]} />
    </View>
  </View>
);

export default function SuperadminDashboardView() {
  const { user, logout } = useAuth();
  const { isDark, colors } = useTheme();
  const { t } = useLanguage();
  const { showAlert } = useAlert();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [stats, setStats] = useState<any>({
    adminCount: 0,
    totalCustomers: 0,
    pppoeActive: 0,
    pppoeOffline: 0,
    cpuLoad: 0,
    memoryUsed: 0,
    memoryTotal: 0,
    serverCpuLoad: 0,
    serverMemoryUsed: 0,
    serverMemoryTotal: 0,
    routers: []
  });
  const [ownerStats, setOwnerStats] = useState<any[]>([]);
  const [systemInfo, setSystemInfo] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  // Tutup skeleton pembuka begitu data halaman pertama selesai dimuat
  useEffect(() => { if (!loading) markAppReady(); }, [loading]);

  // Buka seketika: tampilkan data terakhir yang tersimpan, lalu perbarui dari server di belakang
  const hasCacheRef = React.useRef(false);
  useEffect(() => {
    loadScreenCache('super-dash', user?.id).then((cached: any) => {
      if (cached && !hasCacheRef.current) {
        hasCacheRef.current = true;
        setStats((prev: any) => ({ ...prev, ...cached }));
        setLoading(false);
      }
    });
  }, []);
  useEffect(() => {
    if (!loading) saveScreenCache('super-dash', user?.id, stats);
  }, [stats, loading]);

  const fetchStats = async () => {
    try {
      const [dashboardRes, adminRes] = await Promise.all([
        apiClient.get('/api/dashboard/stats'),
        apiClient.get('/api/admin/stats').catch(() => ({ data: {} }))
      ]);
      const dashData  = dashboardRes.data || {};
      const adminData = adminRes.data     || {};

      setStats({
        ...dashData,
        grossRevenue:              adminData.grossRevenue              || 0,
        netRevenue:                adminData.netRevenue                || 0,
        totalUnpaid:               adminData.totalUnpaid               || 0,
        staffCommission:           adminData.staffCommission           || 0,
        pendingRegistrationsCount: adminData.pendingRegistrationsCount || 0,
        pendingPaymentsCount:      adminData.pendingPaymentsCount      || 0,
        pendingCount:              adminData.pendingCount              || 0,
        totalCustomers:            adminData.totalCustomers            || dashData.totalCustomers || 0,
        pppoeActive:               dashData.pppoeActive  || 0,
        pppoeOffline:              dashData.pppoeOffline || 0,
      });
      syncWidgetStats(
        adminData.totalCustomers || dashData.totalCustomers || 0,
        dashData.pppoeActive || 0,
        dashData.pppoeOffline || 0
      );

      apiClient.get('/api/admin/system-info')
        .then(res => setSystemInfo(res.data))
        .catch(() => {});

      apiClient.get('/api/admin/owner-stats')
        .then(res => {
          if (Array.isArray(res.data)) setOwnerStats(res.data);
        })
        .catch(() => {});
    } catch (e: any) {
      console.log('Error fetching superadmin stats');
    } finally {
      setLoading(false);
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

  const formatMemory = (bytes: number) => {
    if (!bytes) return '0 GB';
    return (bytes / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
  };

  const memUsagePercent = stats?.serverMemoryTotal > 0 
    ? Math.round((stats.serverMemoryUsed / stats.serverMemoryTotal) * 100) 
    : 0;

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
            SUPERADMINISTRATOR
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
        {/* Pills row */}
        <View style={styles.pillsContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsScroll}>
            <NeonPill
              label={t('dashboard.allCustomers')}
              active={true}
              badge={stats.totalCustomers}
              onPress={() => navigation.navigate('CustomerList', { filter: 'all' })}
              gradientColors={[palette.brand500, palette.brand600]}
            />
            <NeonPill
              label={t('users.online')}
              badge={stats.pppoeActive}
              onPress={() => navigation.navigate('CustomerList', { filter: 'online' })}
            />
            <NeonPill
              label={t('users.offline')}
              badge={stats.pppoeOffline}
              onPress={() => navigation.navigate('CustomerList', { filter: 'offline' })}
            />
            <NeonPill
              label={t('menu.customerMap')}
              icon={Map}
              onPress={() => navigation.navigate('MapScreen')}
            />
            <NeonPill
              label={t('menu.allUsers')}
              icon={Shield}
              onPress={() => navigation.navigate('AllUsers')}
            />
          </ScrollView>
        </View>

        <StaggerIn style={styles.bodyContent}>
          {/* Server Status Hero Card */}
          <GlassCard style={styles.cardSpacing}>
            <View style={styles.sectionHeaderBetween}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Activity size={18} color={isDark ? palette.accent500 : colors.primary} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('dashboard.serverStatus')}</Text>
              </View>
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.successText }}>
                {t('dashboard.running')}
              </Text>
            </View>

            <ProgressMeter 
              label={t('dashboard.cpuLoad')} 
              value={stats?.serverCpuLoad || 0} 
              color={(stats?.serverCpuLoad || 0) > 80 ? palette.danger500 : palette.accent500} 
            />
            
            <ProgressMeter 
              label={t('dashboard.ramUsage')} 
              value={memUsagePercent} 
              color={memUsagePercent > 80 ? palette.warning500 : palette.brand500} 
            />
            <Text style={[styles.memDetails, { color: colors.textSecondary }]}>
              {t('dashboard.used')}: {formatMemory(stats?.serverMemoryUsed || 0)} / {formatMemory(stats?.serverMemoryTotal || 0)}
            </Text>

            {systemInfo && (
              <View style={[styles.systemSpecs, { borderTopColor: isDark ? GOLD_DIVIDER : colors.border }]}>
                <View style={styles.specItem}>
                  <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('dashboard.platform')}</Text>
                  <Text style={[styles.specValue, { color: colors.text }]}>{systemInfo.platform}</Text>
                </View>
                <View style={styles.specItem}>
                  <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{t('dashboard.processor')}</Text>
                  <Text style={[styles.specValue, { color: colors.text }]} numberOfLines={1}>{systemInfo.cpu?.model}</Text>
                </View>
              </View>
            )}
          </GlassCard>

          {/* Customer Status Donut Chart with Cyber Aurora Frame */}
          <GlassCard
            interactive
            onPress={() => navigation.navigate('CustomerList', { filter: 'all' })}
            borderGlowColor={isDark ? alpha(palette.brand500, 0.35) : undefined}
            style={styles.chartCardWrapper}
          >
            <View style={styles.chartHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Users size={18} color={colors.gold} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('dashboard.customerStatus')}</Text>
              </View>
              <Text style={{ fontSize: 12, color: colors.gold, fontWeight: '800' }}>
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
                  { value: stats?.pppoeActive  || 0, color: palette.success400, label: t('dashboard.pppoeActive')  || 'Online' },
                  { value: stats?.pppoeOffline || 0, color: palette.danger400, label: t('dashboard.pppoeOffline') || 'Offline' },
                ]}
              />
            </View>
          </GlassCard>

          {/* Quick Stats Grid */}
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
            <View style={{ flex: 1 }}>
              <StatCard 
                title={t('dashboard.totalAdmin')} 
                value={stats?.adminCount || 0} 
                icon={Shield} 
                color={palette.accent500} 
              />
            </View>
            <View style={{ flex: 1 }}>
              <StatCard 
                title={t('dashboard.allCustomers') || 'Semua Pelanggan'} 
                value={stats?.totalCustomers || 0} 
                icon={Users} 
                color={colors.gold} 
                onPress={() => navigation.navigate('SuperadminCustomerList')}
              />
            </View>
          </View>

          {/* Main Menu List with AnimatedPressable */}
          <View style={styles.cardSpacing}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('dashboard.mainMenu')}</Text>
            </View>

            <View style={{ gap: 10 }}>
              <GlassCard
                interactive
                onPress={() => navigation.navigate('PppoeNotify')}
              >
                <View style={styles.listRow}>
                  <View style={[styles.menuListIconWrapper, { backgroundColor: alpha(palette.success500, 0.15) }]}>
                    <Activity size={20} color={palette.success500} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={[styles.menuListTitle, { color: colors.text }]}>{t('monitor.title')}</Text>
                    <Text style={[styles.menuListSubtitle, { color: colors.textSecondary }]}>{t('monitor.subtitle')}</Text>
                  </View>
                  <ChevronRight size={18} color={colors.gold} />
                </View>
              </GlassCard>

              <GlassCard
                interactive
                onPress={() => navigation.navigate('SuperadminCustomerList')}
              >
                <View style={styles.listRow}>
                  <View style={[styles.menuListIconWrapper, { backgroundColor: alpha(palette.brand500, 0.15) }]}>
                    <Users size={20} color={colors.gold} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={[styles.menuListTitle, { color: colors.text }]}>{t('sidebar.users') || 'Pelanggan'}</Text>
                    <Text style={[styles.menuListSubtitle, { color: colors.textSecondary }]}>{t('dashboard.viewManageCustomers')}</Text>
                  </View>
                  <ChevronRight size={18} color={colors.gold} />
                </View>
              </GlassCard>

              <GlassCard
                interactive
                onPress={() => navigation.navigate('MapScreen')}
              >
                <View style={styles.listRow}>
                  <View style={[styles.menuListIconWrapper, { backgroundColor: alpha(palette.accent500, 0.15) }]}>
                    <Map size={20} color={palette.accent500} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={[styles.menuListTitle, { color: colors.text }]}>{t('dashboard.customerMap') || 'Peta Pelanggan'}</Text>
                    <Text style={[styles.menuListSubtitle, { color: colors.textSecondary }]}>{t('dashboard.customerMapSubtitle')}</Text>
                  </View>
                  <ChevronRight size={18} color={colors.gold} />
                </View>
              </GlassCard>

              <GlassCard
                interactive
                onPress={() => navigation.navigate('AllUsers')}
              >
                <View style={styles.listRow}>
                  <View style={[styles.menuListIconWrapper, { backgroundColor: alpha(palette.success500, 0.15) }]}>
                    <Shield size={20} color={palette.success500} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={[styles.menuListTitle, { color: colors.text }]}>{t('sidebar.allUsers') || 'Semua Pengguna'}</Text>
                    <Text style={[styles.menuListSubtitle, { color: colors.textSecondary }]}>{t('dashboard.allSystemUsers')}</Text>
                  </View>
                  <ChevronRight size={18} color={colors.gold} />
                </View>
              </GlassCard>

              <GlassCard
                interactive
                onPress={() => navigation.navigate('Broadcast')}
              >
                <View style={styles.listRow}>
                  <View style={[styles.menuListIconWrapper, { backgroundColor: alpha(palette.brand500, 0.15) }]}>
                    <Megaphone size={20} color={colors.gold} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={[styles.menuListTitle, { color: colors.text }]}>{t('sidebar.broadcast') || 'Broadcast Pesan'}</Text>
                    <Text style={[styles.menuListSubtitle, { color: colors.textSecondary }]}>{t('dashboard.broadcastMassMessage')}</Text>
                  </View>
                  <ChevronRight size={18} color={colors.gold} />
                </View>
              </GlassCard>

              <GlassCard
                interactive
                onPress={() => navigation.navigate('PendingRegistrations')}
              >
                <View style={styles.listRow}>
                  <View style={[styles.menuListIconWrapper, { backgroundColor: alpha(palette.warning500, 0.15) }]}>
                    <ClipboardCheck size={20} color={palette.warning500} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={[styles.menuListTitle, { color: colors.text }]}>{t('sidebar.approvals') || 'Persetujuan User'}</Text>
                    <Text style={[styles.menuListSubtitle, { color: colors.textSecondary }]}>{t('dashboard.awaitingValidation')}</Text>
                  </View>
                  <ChevronRight size={18} color={colors.gold} />
                </View>
              </GlassCard>

              <GlassCard
                interactive
                onPress={() => navigation.navigate('Ticket')}
              >
                <View style={styles.listRow}>
                  <View style={[styles.menuListIconWrapper, { backgroundColor: alpha(palette.danger500, 0.15) }]}>
                    <HelpCircle size={20} color={palette.danger500} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={[styles.menuListTitle, { color: colors.text }]}>{t('tickets.title')}</Text>
                    <Text style={[styles.menuListSubtitle, { color: colors.textSecondary }]}>{t('tickets.subtitle')}</Text>
                  </View>
                  <ChevronRight size={18} color={colors.gold} />
                </View>
              </GlassCard>
            </View>
          </View>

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
                  <Text style={[styles.menuListSubtitle, { color: colors.textSecondary }]}>{t('dashboard.mainSystemConfig')}</Text>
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

      {loading && !refreshing && (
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
  meterContainer: {
    marginBottom: 12,
  },
  meterLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  meterLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  meterValue: {
    fontSize: 12,
    fontWeight: '800',
  },
  meterTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    borderRadius: 3,
  },
  memDetails: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'right',
    marginTop: 2,
  },
  systemSpecs: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 10,
    gap: 16,
  },
  specItem: {
    flex: 1,
  },
  specLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  specValue: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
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
