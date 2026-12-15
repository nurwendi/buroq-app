import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  ScrollView, 
  RefreshControl, 
  Dimensions,
  TextInput,
  Modal,
  ActivityIndicator,
  Platform,
  Image,
  StatusBar,
  KeyboardAvoidingView,
  Keyboard,
  Linking
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
  CreditCard, 
  Wifi, 
  Bell,
  Activity,
  ChevronRight,
  Settings,
  ShieldCheck,
  Signal,
  Thermometer,
  Zap,
  Phone,
  MessageSquare,
  HelpCircle,
  Clock,
  LayoutDashboard,
  LogOut,
  MapPin,
  User as UserIcon, Receipt } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import apiClient from '../../api/client';
import { billingService } from '../../services/billingService';
import { useLanguage } from '../../context/LanguageContext';
import { resolveUrl } from '../../utils/url';
import { COLORS } from '../../constants/theme';
import { useAlert } from '../../context/AlertContext';
import CyberGlowBackground from '../../components/CyberGlowBackground';
import CircularHeroMeter from '../../components/CircularHeroMeter';
import NeonPill from '../../components/NeonPill';
import GlassCard from '../../components/GlassCard';
import AnimatedPressable from '../../components/AnimatedPressable';

import { palette, alpha } from '../../theme/palette';
const { width } = Dimensions.get('window');

export default function CustomerDashboardView() {
  const { user, logout } = useAuth();
  const { isDark, colors } = useTheme();
  const { t } = useLanguage();
  const { showAlert } = useAlert();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [device, setDevice] = useState<any>(null);
  const [loadingDevice, setLoadingDevice] = useState(false);
  const [latestNotifs, setLatestNotifs] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [wifiModalVisible, setWifiModalVisible] = useState(false);
  const [ssid, setSsid] = useState('');
  const [password, setPassword] = useState('');
  const [updatingWifi, setUpdatingWifi] = useState(false);

  const fetchStats = async () => {
    setError(null);
    try {
      const response = await apiClient.get('/api/customer/stats');
      setStats(response.data);
      if (response.data?.device) {
        setDevice(response.data.device);
        setSsid(response.data.device.ssid && response.data.device.ssid !== '-' ? response.data.device.ssid : '');
      } else {
        fetchDevice();
      }
    } catch (e: any) {
      console.error('Failed to fetch customer stats', e);
      if (e.response?.status === 401) {
        logout();
      } else {
        setError(e.response?.data?.error || t('common.error') || 'Gagal memuat data dashboard.');
      }
    }
  };

  const fetchLatestNotifications = async () => {
    try {
      const res = await apiClient.get('/api/notifications?limit=3');
      if (Array.isArray(res.data)) {
        setLatestNotifs(res.data);
      }
    } catch (e) {
      console.log('Failed to fetch notifications');
    }
  };

  const fetchDevice = async () => {
    try {
      setLoadingDevice(true);
      const res = await apiClient.get('/api/genieacs/devices');
      const dev = Array.isArray(res.data) ? res.data[0] : res.data?.device;
      if (dev) {
        setDevice(dev);
        if (dev.ssid && dev.ssid !== '-') {
          setSsid(dev.ssid);
        }
      }
    } catch (e) {
      console.log('Failed to fetch Buroq ACS device info');
    } finally {
      setLoadingDevice(false);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchLatestNotifications();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchStats(), fetchLatestNotifications()]);
    setRefreshing(false);
  };

  const handleUpdateWifi = async () => {
    if (password && password.length < 8) {
      showAlert({ title: 'Error', message: t('dashboard.wifiMin8'), type: 'error' });
      return;
    }

    setUpdatingWifi(true);
    try {
      await apiClient.post('/api/genieacs/wifi', {
        deviceId: device._id || device.id,
        ssid: ssid,
        password: password
      });
      showAlert({ title: t('common.success'), message: t('dashboard.wifiUpdateSuccess'), type: 'success' });
      setWifiModalVisible(false);
      setPassword('');
      fetchDevice();
    } catch (e: any) {
      showAlert({ title: t('common.error'), message: e.response?.data?.error || t('dashboard.wifiUpdateError'), type: 'error' });
    } finally {
      setUpdatingWifi(false);
    }
  };

  const handlePayNow = async () => {
    const invoiceNumber = stats?.billing?.firstPendingInvoiceNumber || stats?.billing?.invoice;
    const amount = stats?.billing?.amount;
    if (!invoiceNumber || !amount) {
      showAlert({
        title: t('dashboard.payNow'),
        message: t('dashboard.payNowInstructions') || 'Silakan hubungi admin atau gunakan fitur pembayaran otomatis (jika tersedia).',
        type: 'info'
      });
      return;
    }

    try {
      const res = await billingService.initiateGatewayPayment(invoiceNumber, Number(amount));
      if (res?.redirect_url) {
        await Linking.openURL(res.redirect_url);
      } else {
        showAlert({
          title: t('dashboard.payNow'),
          message: t('dashboard.payNowInstructions') || 'Silakan hubungi admin atau gunakan fitur pembayaran otomatis (jika tersedia).',
          type: 'info'
        });
      }
    } catch (e: any) {
      showAlert({
        title: t('dashboard.payNow'),
        message: e?.response?.data?.error || t('dashboard.payNowInstructions') || 'Silakan hubungi admin atau gunakan fitur pembayaran otomatis (jika tersedia).',
        type: 'error'
      });
    }
  };

  const getMonthName = (month: number) => {
    if (month === undefined || month === null) return '';
    const months = [
      t('billing.january') || 'Jan', t('billing.february') || 'Feb', t('billing.march') || 'Mar', 
      t('billing.april') || 'Apr', t('billing.may') || 'Mei', t('billing.june') || 'Jun', 
      t('billing.july') || 'Jul', t('billing.august') || 'Agu', t('billing.september') || 'Sep', 
      t('billing.october') || 'Okt', t('billing.november') || 'Nov', t('billing.december') || 'Des'
    ];
    return months[month] || '';
  };

  const formatBytes = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (error && !stats) {
    return (
      <CyberGlowBackground>
        <View style={styles.loadingContainer}>
          <GlassCard style={styles.errorCard}>
            <HelpCircle size={48} color={palette.danger500} />
            <Text style={[styles.errorTitle, { color: colors.text }]}>{t('common.error') || 'Terjadi Kesalahan'}</Text>
            <Text style={[styles.errorMessage, { color: colors.textSecondary }]}>{error}</Text>
            <AnimatedPressable style={styles.retryButton} onPress={fetchStats}>
              <Text style={styles.retryText}>{t('common.retry') || 'Coba Lagi'}</Text>
            </AnimatedPressable>
            <AnimatedPressable style={styles.logoutTextButton} onPress={logout}>
              <Text style={styles.logoutSmallText}>{t('common.logout') || 'Keluar'}</Text>
            </AnimatedPressable>
          </GlassCard>
        </View>
      </CyberGlowBackground>
    );
  }

  if (!stats) {
    return (
      <CyberGlowBackground>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={palette.brand500} />
          <Text style={{ marginTop: 14, color: isDark ? palette.neutral300 : palette.brand600, fontWeight: '700' }}>
            {t('common.loading') || 'Memuat...'}
          </Text>
        </View>
      </CyberGlowBackground>
    );
  }

  const isOnline = !!stats?.session?.active;
  const isUnpaid = stats?.billing?.status === 'unpaid';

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
            <UserIcon size={18} color={isDark ? palette.neutral200 : colors.text} />
          )}
        </AnimatedPressable>

        <View style={styles.navTitleBox}>
          <Text style={[styles.navSubtitle, { color: isDark ? palette.brand600 : colors.primary }]}>
            {t('dashboard.welcome') || 'SELAMAT DATANG'}
          </Text>
          <Text style={[styles.navTitle, { color: colors.text }]} numberOfLines={1}>
            {stats?.name || user?.fullName || user?.username}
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
          <Bell size={18} color={isDark ? palette.neutral200 : colors.text} />
        </AnimatedPressable>
      </View>

      <ScrollView
        style={styles.fullScrollView}
        contentContainerStyle={{ paddingBottom: 60 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.brand500} />}
        showsVerticalScrollIndicator={false}
      >
        {/* CENTERPIECE: Circular Hero Connection Meter */}
        <CircularHeroMeter
          status={isOnline ? 'online' : 'offline'}
          planName={stats?.profileName || 'Paket Internet'}
          ipAddress={stats?.session?.ip || (isOnline ? 'IP: 10.x.x.x' : 'Disconnected')}
          uptime={stats?.session?.uptime}
          onPress={() => onRefresh()}
        />

        {/* Quick Action Pills Carousel */}
        <View style={styles.pillsContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsScroll}>
            {isUnpaid ? (
              <NeonPill
                label={t('dashboard.payNow') || 'Bayar Tagihan'}
                active={true}
                icon={CreditCard}
                onPress={handlePayNow}
                gradientColors={[palette.danger500, palette.danger600]}
              />
            ) : (
              <NeonPill
                label={t('dashboard.billingPaidBadge')}
                active={true}
                icon={ShieldCheck}
                onPress={() => navigation.navigate('PaymentHistory', { username: user?.username, name: stats?.name })}
                gradientColors={[palette.success500, palette.success600]}
              />
            )}
            <NeonPill
              label={t('dashboard.wifiName') || 'Ganti WiFi'}
              icon={Wifi}
              onPress={() => setWifiModalVisible(true)}
            />
            <NeonPill
              label="Ringkasan Tagihan"
              icon={Receipt}
              onPress={() => navigation.navigate('BillingSummary', { username: user?.username, name: stats?.name, allowPay: true })}
            />
            <NeonPill
              label={t('sidebar.history') || 'Riwayat Bayar'}
              icon={Clock}
              onPress={() => navigation.navigate('PaymentHistory', { username: user?.username, name: stats?.name })}
            />
            <NeonPill
              label={t('dashboard.supportTicket')}
              icon={HelpCircle}
              onPress={() => navigation.navigate('Ticket')}
            />
            <NeonPill
              label="WhatsApp CS"
              icon={MessageSquare}
              onPress={() => Linking.openURL('https://wa.me/628123456789')}
            />
          </ScrollView>
        </View>

        <View style={styles.bodyContent}>
          {/* Billing Card */}
          <GlassCard
            interactive
            onPress={() => navigation.navigate('PaymentHistory', { username: user?.username, name: stats?.name })}
            borderGlowColor={isUnpaid ? alpha(palette.danger500, 0.45) : alpha(palette.success500, 0.35)}
            style={styles.cardSpacing}
          >
            <View style={styles.billingHeader}>
              <View style={styles.billingTitleRow}>
                <View style={[styles.pillIcon, { backgroundColor: isUnpaid ? alpha(palette.danger500, 0.15) : alpha(palette.success500, 0.15) }]}>
                  <CreditCard size={18} color={isUnpaid ? palette.danger500 : palette.success500} />
                </View>
                <View>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>{t('dashboard.billingStatus')}</Text>
                  <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
                    Invoice: {stats?.billing?.invoice || '-'}
                  </Text>
                </View>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: isUnpaid ? alpha(palette.danger500, 0.15) : alpha(palette.success500, 0.15) }]}>
                <Text style={[styles.statusBadgeText, { color: isUnpaid ? palette.danger500 : palette.success500 }]}>
                  {isUnpaid ? t('dashboard.unpaid') : t('dashboard.paid')}
                </Text>
              </View>
            </View>

            <View style={[styles.billingBodyInner, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.03)' }]}>
              <View style={{ flex: 1 }}>
                <View style={styles.periodRow}>
                  <Clock size={13} color={isDark ? palette.brand400 : palette.brand600} />
                  <Text style={[styles.periodText, { color: colors.textSecondary }]}>
                    {t('users.period') || 'Periode'}: {getMonthName(stats?.billing?.month)} {stats?.billing?.year || ''}
                  </Text>
                </View>
                {isUnpaid && (
                  <Text style={styles.billingAmount}>
                    Rp {(stats?.billing?.amount || 0).toLocaleString('id-ID')}
                  </Text>
                )}
              </View>

              {isUnpaid ? (
                <AnimatedPressable onPress={handlePayNow} style={styles.payNowNeonButton}>
                  <LinearGradient
                    colors={[palette.danger500, palette.danger600]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.payNowGradient}
                  >
                    <Text style={styles.payNowText}>{t('dashboard.payNow') || 'Bayar'}</Text>
                  </LinearGradient>
                </AnimatedPressable>
              ) : (
                <ChevronRight size={20} color={isDark ? palette.brand400 : palette.brand600} />
              )}
            </View>
          </GlassCard>

          {/* Customer Profile & Quota Info */}
          <GlassCard style={styles.cardSpacing}>
            <View style={styles.cardHeaderRow}>
              <LayoutDashboard size={18} color={isDark ? palette.brand600 : colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {t('users.customerInfo') || 'INFORMASI PELANGGAN'}
              </Text>
            </View>

            <View style={styles.infoGrid}>
              <View style={styles.infoRow}>
                <View style={[styles.infoIconBox, { backgroundColor: alpha(palette.brand500, 0.15) }]}>
                  <UserIcon size={16} color={palette.brand500} />
                </View>
                <View style={styles.infoTextContainer}>
                  <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('users.id') || 'ID Pelanggan'}</Text>
                  <Text style={[styles.infoValue, { color: colors.text }]}>{stats?.customerId || user?.username || '-'}</Text>
                </View>
              </View>

              <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border }]} />

              <View style={styles.infoRow}>
                <View style={[styles.infoIconBox, { backgroundColor: alpha(palette.brand600, 0.15) }]}>
                  <Zap size={16} color={palette.brand600} />
                </View>
                <View style={styles.infoTextContainer}>
                  <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('users.servicePackage') || 'Paket Layanan'}</Text>
                  <Text style={[styles.infoValue, { color: colors.text }]}>
                    {stats?.profileName || '-'} 
                    <Text style={{ color: isDark ? palette.neutral300 : palette.brand600, fontSize: 13, fontWeight: '600' }}>
                      {' '}(Rp {(stats?.profilePrice || 0).toLocaleString('id-ID')})
                    </Text>
                  </Text>
                </View>
              </View>

              <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border }]} />

              <View style={styles.infoRow}>
                <View style={[styles.infoIconBox, { backgroundColor: alpha(palette.success500, 0.15) }]}>
                  <Activity size={16} color={palette.success500} />
                </View>
                <View style={styles.infoTextContainer}>
                  <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('users.usageThisMonth') || 'Pemakaian Bulan Ini'}</Text>
                  <Text style={[styles.infoValue, { color: colors.text }]}>
                    {formatBytes((stats?.usage?.download || 0) + (stats?.usage?.upload || 0))}
                  </Text>
                </View>
              </View>

              <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border }]} />

              <View style={styles.infoRow}>
                <View style={[styles.infoIconBox, { backgroundColor: alpha(palette.danger500, 0.15) }]}>
                  <MapPin size={16} color={palette.danger500} />
                </View>
                <View style={styles.infoTextContainer}>
                  <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('users.address') || 'Alamat'}</Text>
                  <Text style={[styles.infoValue, { color: colors.text }]} numberOfLines={2}>
                    {stats?.address || '-'}
                  </Text>
                </View>
              </View>
            </View>
          </GlassCard>

          {/* Router / ONT Settings */}
          <GlassCard style={styles.cardSpacing}>
            <View style={styles.cardHeaderRow}>
              <Wifi size={18} color={isDark ? palette.accent500 : colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>{t('dashboard.routerSettings')}</Text>
            </View>

            {loadingDevice ? (
              <View style={{ paddingVertical: 18, alignItems: 'center' }}>
                <ActivityIndicator color={palette.brand500} size="small" />
                <Text style={{ marginTop: 8, fontSize: 13, color: colors.textSecondary }}>
                  {t('dashboard.searchingRouter') || 'Mencari router...'}
                </Text>
              </View>
            ) : device ? (
              <>
                <View style={styles.deviceRow}>
                  <View style={[styles.deviceIconCircle, { backgroundColor: alpha(palette.accent500, 0.15) }]}>
                    <Wifi size={22} color={palette.accent500} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>{t('dashboard.wifiName')}</Text>
                    <Text style={[styles.deviceName, { color: colors.text }]}>{ssid || '-'}</Text>
                    {(device.model || device.serial) && (
                      <Text style={[styles.deviceSub, { color: colors.textSecondary }]}>
                        {device.manufacturer && device.manufacturer !== '-' ? `${device.manufacturer} ` : ''}{device.model || 'ONT'} • SN: {device.serial || device._id || '-'}
                      </Text>
                    )}
                  </View>
                  <AnimatedPressable
                    style={[
                      styles.circleButton,
                      {
                        backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0,0,0,0.05)',
                        borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : colors.border,
                      }
                    ]}
                    onPress={() => setWifiModalVisible(true)}
                  >
                    <Settings size={18} color={isDark ? palette.neutral200 : colors.text} />
                  </AnimatedPressable>
                </View>

                {((device.rx_power && device.rx_power !== '-') || (device.temp && device.temp !== '-')) && (
                  <View style={styles.metricRow}>
                    {device.rx_power && device.rx_power !== '-' && (
                      <View style={[styles.metricBox, { backgroundColor: isDark ? alpha(palette.success500, 0.12) : palette.success100, borderColor: palette.success500 }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Signal size={12} color={palette.success500} />
                          <Text style={{ fontSize: 12, color: isDark ? palette.success400 : palette.success800, fontWeight: '700' }}>{t('genieacs.signal')}</Text>
                        </View>
                        <Text style={{ fontSize: 14, fontWeight: '800', color: isDark ? '#ffffff' : palette.success800, marginTop: 2 }}>{device.rx_power} dBm</Text>
                      </View>
                    )}
                    {device.temp && device.temp !== '-' && (
                      <View style={[styles.metricBox, { backgroundColor: isDark ? alpha(palette.warning500, 0.12) : palette.warning100, borderColor: palette.warning500 }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Thermometer size={12} color={palette.warning500} />
                          <Text style={{ fontSize: 12, color: isDark ? palette.warning400 : palette.warning800, fontWeight: '700' }}>{t('genieacs.temp')}</Text>
                        </View>
                        <Text style={{ fontSize: 14, fontWeight: '800', color: isDark ? '#ffffff' : palette.warning800, marginTop: 2 }}>{device.temp}°C</Text>
                      </View>
                    )}
                  </View>
                )}

                <View style={styles.deviceFooter}>
                  <ShieldCheck size={15} color={palette.success500} />
                  <Text style={[styles.securityText, { color: isDark ? palette.success400 : palette.success600 }]}>
                    {t('dashboard.securityWpa2')}
                  </Text>
                </View>
              </>
            ) : (
              <View style={{ paddingVertical: 16, alignItems: 'center' }}>
                <Wifi size={28} color={isDark ? palette.brand600 : palette.brand600} style={{ marginBottom: 6, opacity: 0.6 }} />
                <Text style={{ fontSize: 13, color: colors.textSecondary, fontWeight: '600' }}>
                  {t('dashboard.routerNotFound') || 'Router tidak terdeteksi'}
                </Text>
              </View>
            )}
          </GlassCard>

          {/* Latest Notifications Section */}
          <GlassCard style={styles.cardSpacing}>
            <View style={styles.sectionHeaderBetween}>
              <View style={styles.cardHeaderRow}>
                <Bell size={18} color={isDark ? palette.brand500 : colors.primary} />
                <Text style={[styles.cardTitle, { color: colors.text }]}>
                  {t('notifications.title') || 'NOTIFIKASI TERBARU'}
                </Text>
              </View>
              <AnimatedPressable onPress={() => navigation.navigate('Notification')}>
                <Text style={{ fontSize: 12, color: isDark ? palette.brand500 : colors.primary, fontWeight: '800' }}>
                  {t('dashboard.seeAll') || 'Lihat Semua'}
                </Text>
              </AnimatedPressable>
            </View>

            {latestNotifs.length > 0 ? (
              latestNotifs.map((n) => (
                <AnimatedPressable
                  key={n.id}
                  style={[
                    styles.notifItem,
                    {
                      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.03)',
                      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border,
                    }
                  ]}
                  onPress={() => navigation.navigate('Notification')}
                >
                  <View style={[styles.notifDot, !n.isRead && styles.notifDotActive]} />
                  <Text style={[styles.notifTitle, { color: colors.text }]} numberOfLines={1}>
                    {n.notification?.title || t('notifications.system')}
                  </Text>
                  <ChevronRight size={16} color={isDark ? palette.brand400 : palette.brand600} />
                </AnimatedPressable>
              ))
            ) : (
              <View style={styles.emptyNotifBox}>
                <Clock size={18} color={isDark ? palette.brand600 : palette.brand600} />
                <Text style={[styles.emptyNotifText, { color: colors.textSecondary }]}>
                  {t('notifications.noNotifications') || 'Belum ada notifikasi terbaru.'}
                </Text>
              </View>
            )}
          </GlassCard>

          {/* Support Actions */}
          <View style={styles.supportGrid}>
            <AnimatedPressable
              style={styles.supportCol}
              onPress={() => Linking.openURL('tel:08123456789')}
            >
              <GlassCard style={styles.supportCardCenter}>
                <View style={[styles.supportIconCircle, { backgroundColor: alpha(palette.brand500, 0.15) }]}>
                  <Phone size={22} color={palette.brand500} />
                </View>
                <Text style={[styles.supportTitle, { color: colors.text }]}>{t('dashboard.csPhone')}</Text>
              </GlassCard>
            </AnimatedPressable>

            <AnimatedPressable
              style={styles.supportCol}
              onPress={() => navigation.navigate('Ticket')}
            >
              <GlassCard style={styles.supportCardCenter}>
                <View style={[styles.supportIconCircle, { backgroundColor: alpha(palette.brand500, 0.15) }]}>
                  <HelpCircle size={22} color={palette.brand500} />
                </View>
                <Text style={[styles.supportTitle, { color: colors.text }]}>{t('dashboard.csTicket')}</Text>
              </GlassCard>
            </AnimatedPressable>

            <AnimatedPressable
              style={styles.supportCol}
              onPress={() => Linking.openURL('https://wa.me/628123456789')}
            >
              <GlassCard style={styles.supportCardCenter}>
                <View style={[styles.supportIconCircle, { backgroundColor: alpha(palette.success500, 0.15) }]}>
                  <MessageSquare size={22} color={palette.success500} />
                </View>
                <Text style={[styles.supportTitle, { color: colors.text }]}>{t('dashboard.whatsapp')}</Text>
              </GlassCard>
            </AnimatedPressable>
          </View>

          {/* Logout Section */}
          <GlassCard
            interactive
            onPress={() => logout()}
            borderGlowColor={alpha(palette.danger500, 0.3)}
            style={{ marginTop: 14 }}
          >
            <View style={styles.logoutRow}>
              <View style={[styles.supportIconCircle, { backgroundColor: alpha(palette.danger500, 0.15), marginBottom: 0 }]}>
                <LogOut size={20} color={palette.danger500} />
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: palette.danger500 }}>
                  {t('common.logout') || 'Keluar'}
                </Text>
                <Text style={{ fontSize: 12, color: isDark ? palette.danger400 : palette.danger600, fontWeight: '500' }}>
                  {t('dashboard.endSessionNow')}
                </Text>
              </View>
              <ChevronRight size={18} color={palette.danger500} />
            </View>
          </GlassCard>
        </View>
      </ScrollView>

      {/* WiFi Edit Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={wifiModalVisible}
        onRequestClose={() => setWifiModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <AnimatedPressable style={{ flex: 1 }} onPress={() => { Keyboard.dismiss(); setWifiModalVisible(false); }} />
          <View style={[styles.modalContent, { backgroundColor: isDark ? palette.neutral950 : colors.card, borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>{t('genieacs.editWifiTitle')}</Text>
              <AnimatedPressable onPress={() => { Keyboard.dismiss(); setWifiModalVisible(false); }}>
                <Text style={{ fontSize: 14, color: isDark ? palette.neutral300 : palette.brand600, fontWeight: '700' }}>{t('common.cancel')}</Text>
              </AnimatedPressable>
            </View>

            <ScrollView contentContainerStyle={{ gap: 16 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View>
                <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>{t('dashboard.wifiName')}</Text>
                <TextInput 
                  style={[styles.modalInput, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.surface, borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : colors.border, color: colors.text }]}
                  value={ssid}
                  onChangeText={setSsid}
                  placeholder={t('dashboard.wifiPlaceholder')}
                  placeholderTextColor={isDark ? palette.brand600 : palette.brand600}
                />
              </View>

              <View>
                <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>{t('genieacs.newPassword')}</Text>
                <TextInput 
                  style={[styles.modalInput, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.surface, borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : colors.border, color: colors.text }]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder={t('dashboard.wifiPassPlaceholder')}
                  placeholderTextColor={isDark ? palette.brand600 : palette.brand600}
                  secureTextEntry
                />
                <Text style={{ fontSize: 12, color: isDark ? palette.brand400 : palette.brand600, marginTop: 4 }}>{t('dashboard.wifiMin8')}</Text>
              </View>

              <View style={[styles.warningBox, { backgroundColor: isDark ? alpha(palette.warning500, 0.12) : palette.neutral50, borderColor: palette.warning500 }]}>
                <Zap size={16} color={palette.warning500} style={{ marginRight: 8, marginTop: 2 }} />
                <Text style={{ flex: 1, fontSize: 12, color: isDark ? palette.warning400 : palette.warning700, lineHeight: 18 }}>
                  {t('dashboard.wifiWarning')}
                </Text>
              </View>

              <AnimatedPressable 
                onPress={handleUpdateWifi}
                disabled={updatingWifi}
                style={{ marginTop: 8 }}
              >
                <LinearGradient
                  colors={[palette.brand500, palette.brand600]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.saveGradientBtn}
                >
                  {updatingWifi ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={{ color: '#ffffff', fontSize: 15, fontWeight: '800' }}>{t('common.save')}</Text>
                  )}
                </LinearGradient>
              </AnimatedPressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    marginBottom: 16,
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
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  sectionHeaderBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  cardSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 1,
  },
  billingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  billingTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pillIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  billingBodyInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 16,
  },
  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  periodText: {
    fontSize: 12,
    fontWeight: '600',
  },
  billingAmount: {
    fontSize: 18,
    fontWeight: '800',
    color: palette.danger500,
    marginTop: 4,
    letterSpacing: -0.4,
  },
  payNowNeonButton: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  payNowGradient: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 14,
  },
  payNowText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  infoGrid: {
    gap: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 1,
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  deviceIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deviceName: {
    fontSize: 15,
    fontWeight: '800',
  },
  deviceSub: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  metricRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  metricBox: {
    flex: 1,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  deviceFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  securityText: {
    fontSize: 12,
    fontWeight: '700',
  },
  notifItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
    marginBottom: 8,
  },
  notifDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: palette.brand600,
  },
  notifDotActive: {
    backgroundColor: palette.brand500,
  },
  notifTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  emptyNotifBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  emptyNotifText: {
    fontSize: 12,
    fontWeight: '500',
  },
  supportGrid: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  supportCol: {
    flex: 1,
  },
  supportCardCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
  },
  supportIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  supportTitle: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  errorCard: {
    alignItems: 'center',
    padding: 24,
    width: '100%',
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 14,
  },
  errorMessage: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: palette.brand500,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 20,
  },
  retryText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  logoutTextButton: {
    marginTop: 12,
  },
  logoutSmallText: {
    color: palette.danger500,
    fontSize: 13,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    padding: 22,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  modalLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  modalInput: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  warningBox: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 14,
    borderLeftWidth: 3,
  },
  saveGradientBtn: {
    paddingVertical: 14,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
