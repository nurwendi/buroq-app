import React, { useEffect, useState } from 'react';
import { getWidgetTheme, setWidgetTheme, isWidgetSupported, WidgetThemeMode } from '../utils/widgetSync';
import { View, Text, StyleSheet, ScrollView, Platform, Modal } from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme, ThemeMode } from '../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { useAlert } from '../context/AlertContext';
import PrinterSettingsModal from '../components/PrinterSettingsModal';
import apiClient from '../api/client';
import { ActivityIndicator, Image } from 'react-native';
import { 
  Languages, 
  User, 
  Shield, 
  Settings as SettingsIcon, 
  Info, 
  Printer, 
  Cog, 
  Server, 
  CreditCard, 
  Database, 
  LogOut, 
  ChevronRight,
  Moon,
  Sun,
  Smartphone,
  Check,
  LayoutGrid,
  Droplets,
  X as CloseIcon
} from 'lucide-react-native';
import { resolveUrl } from '../utils/url';
import GradientHeader from '../components/GradientHeader';
import CyberGlowBackground from '../components/CyberGlowBackground';
import AnimatedPressable from '../components/AnimatedPressable';
import { StatusBar } from 'react-native';
import { COLORS } from '../constants/theme';

import { palette, alpha } from '../theme/palette';
import { getAppVersion } from '../utils/appInfo';
export default function SettingsScreen() {
  const { user, logout } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const { isDark, colors, themeMode, setThemeMode } = useTheme();
  const navigation = useNavigation<any>();
  const { showAlert } = useAlert();
  const [backingUp, setBackingUp] = useState(false);
  const [printerModalVisible, setPrinterModalVisible] = useState(false);
  const [themeModalVisible, setThemeModalVisible] = useState(false);
  const [langModalVisible, setLangModalVisible] = useState(false);
  const [widgetModalVisible, setWidgetModalVisible] = useState(false);
  const [widgetTheme, setWidgetThemeState] = useState<WidgetThemeMode>('system');
  const widgetSupported = isWidgetSupported();
  useEffect(() => { if (widgetSupported) getWidgetTheme().then(setWidgetThemeState); }, [widgetSupported]);
  const WIDGET_THEMES: { mode: WidgetThemeMode; label: string; desc: string; icon: any; color: string }[] = [
    { mode: 'system', label: 'Ikuti sistem', desc: 'Terang atau gelap mengikuti pengaturan HP', icon: Smartphone, color: palette.accent500 },
    { mode: 'light', label: 'Terang', desc: 'Latar putih, teks gelap', icon: Sun, color: palette.warning500 },
    { mode: 'dark', label: 'Gelap', desc: 'Latar gelap, teks terang', icon: Moon, color: palette.brand600 },
    { mode: 'transparent', label: 'Transparan', desc: 'Menyatu dengan wallpaper', icon: Droplets, color: palette.brand600 },
  ];

  const handleBackup = async () => {
    showAlert({
      title: t('appSettings.backupTitle') || 'Database Backup',
      message: t('appSettings.backupConfirm') || 'Cadangkan database sekarang?',
      type: 'info',
      confirmText: t('appSettings.backupConfirmBtn') || 'Cadangkan',
      onConfirm: async () => {
        setBackingUp(true);
        try {
          await apiClient.post('/api/backup', {});
          showAlert({ title: t('common.success') || 'Berhasil', message: t('appSettings.backupSuccess') || 'Backup database berhasil', type: 'success' });
        } catch (error) {
          console.error('Backup failed:', error);
          showAlert({ title: t('common.error') || 'Gagal', message: t('appSettings.backupError') || 'Gagal backup database', type: 'error' });
        } finally {
          setBackingUp(false);
        }
      }
    });
  };

  const getThemeLabel = (mode: ThemeMode) => {
    switch (mode) {
      case 'dark':
        return t('appSettings.themeDark') || 'Mode Gelap (Cyber Aurora)';
      case 'light':
        return t('appSettings.themeLight') || 'Mode Terang (Light)';
      case 'system':
      default:
        return t('appSettings.themeSystem') || 'Ikuti Sistem';
    }
  };

  const getThemeIcon = (mode: ThemeMode) => {
    switch (mode) {
      case 'dark':
        return <Moon size={20} color={palette.brand500} />;
      case 'light':
        return <Sun size={20} color={palette.warning500} />;
      case 'system':
      default:
        return <Smartphone size={20} color={palette.accent500} />;
    }
  };

  return (
    <CyberGlowBackground style={styles.safeArea}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <GradientHeader 
        title={t('sidebar.settings') || 'Pengaturan'}
        subtitle={user?.fullName || user?.username}
        role={user?.role?.toUpperCase()}
        userAvatar={resolveUrl(user?.avatar)}
        onBackPress={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile Card */}
        <View style={[
          styles.profileCard, 
          { 
            backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : colors.card,
            borderColor: isDark ? alpha(palette.brand500, 0.3) : colors.border
          }
        ]}>
          <View style={[styles.avatar, { borderColor: isDark ? palette.brand500 : colors.primary }]}>
            {user?.avatar ? (
              <Image 
                source={{ uri: resolveUrl(user.avatar) }} 
                style={styles.avatarImage} 
              />
            ) : (
              <Text style={styles.avatarText}>{user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}</Text>
            )}
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{user?.fullName || user?.username}</Text>
            <View style={[
              styles.roleBadge, 
              { 
                backgroundColor: isDark ? alpha(palette.brand500, 0.16) : alpha(palette.brand600, 0.12),
                borderColor: isDark ? alpha(palette.brand500, 0.35) : alpha(palette.brand600, 0.25)
              }
            ]}>
              <Text style={[styles.roleText, { color: isDark ? palette.brand300 : COLORS.primary }]}>
                {user?.role?.toUpperCase() || (t('sidebar.users') || 'USER').toUpperCase()}
              </Text>
            </View>
          </View>
        </View>

        {/* Setting Groups: Account & Security */}
        <Text style={[styles.sectionTitle, { color: isDark ? palette.brand400 : COLORS.slate[400] }]}>
          {t('appSettings.accountSecurity') || 'Akun & Keamanan'}
        </Text>
        <View style={[
          styles.settingGroup, 
          { 
            backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : colors.card,
            borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : colors.border
          }
        ]}>
          <TouchableOpacity 
            style={styles.settingItem}
            onPress={() => navigation.navigate('Profile')}
            activeOpacity={0.7}
          >
            <View style={[styles.settingIcon, { backgroundColor: isDark ? alpha(palette.brand600, 0.15) : COLORS.primary + '10' }]}>
              <User size={20} color={isDark ? palette.brand400 : COLORS.primary} />
            </View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>{t('appSettings.editProfile') || 'Edit Profil'}</Text>
            <ChevronRight size={20} color={isDark ? palette.brand600 : COLORS.slate[300]} />
          </TouchableOpacity>
          
          <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border }]} />

          <TouchableOpacity 
            style={styles.settingItem}
            onPress={() => navigation.navigate('ChangePassword')}
            activeOpacity={0.7}
          >
            <View style={[styles.settingIcon, { backgroundColor: isDark ? alpha(palette.warning500, 0.15) : COLORS.warning + '10' }]}>
              <Shield size={20} color={isDark ? palette.warning400 : COLORS.warning} />
            </View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>{t('appSettings.changePassword') || 'Ubah Kata Sandi'}</Text>
            <ChevronRight size={20} color={isDark ? palette.brand600 : COLORS.slate[300]} />
          </TouchableOpacity>
        </View>

        {/* Setting Groups: Application */}
        <Text style={[styles.sectionTitle, { color: isDark ? palette.brand400 : COLORS.slate[400] }]}>
          {t('appSettings.application') || 'Aplikasi & Tampilan'}
        </Text>
        <View style={[
          styles.settingGroup, 
          { 
            backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : colors.card,
            borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : colors.border
          }
        ]}>
          {/* Theme Selector */}
          <TouchableOpacity 
            style={styles.settingItem}
            onPress={() => setThemeModalVisible(true)}
            activeOpacity={0.7}
          >
            <View style={[styles.settingIcon, { backgroundColor: isDark ? alpha(palette.brand500, 0.16) : palette.neutral100 }]}>
              {getThemeIcon(themeMode)}
            </View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>{t('appSettings.theme') || 'Tema Tampilan'}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={[styles.languageValue, { color: isDark ? palette.brand400 : COLORS.slate[400] }]}>
                {getThemeLabel(themeMode)}
              </Text>
              <ChevronRight size={20} color={isDark ? palette.brand600 : COLORS.slate[300]} />
            </View>
          </TouchableOpacity>

          <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border }]} />

          {widgetSupported && (
            <>
              {/* Widget Theme Selector */}
              <TouchableOpacity
                style={styles.settingItem}
                onPress={() => setWidgetModalVisible(true)}
                activeOpacity={0.7}
              >
                <View style={[styles.settingIcon, { backgroundColor: isDark ? alpha(palette.brand500, 0.16) : palette.neutral100 }]}>
                  <LayoutGrid size={20} color={isDark ? palette.brand400 : palette.brand600} />
                </View>
                <Text style={[styles.settingLabel, { color: colors.text }]}>Tampilan widget</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={[styles.languageValue, { color: isDark ? palette.brand400 : COLORS.slate[400] }]}>
                    {WIDGET_THEMES.find(w => w.mode === widgetTheme)?.label}
                  </Text>
                  <ChevronRight size={20} color={isDark ? palette.brand600 : COLORS.slate[300]} />
                </View>
              </TouchableOpacity>
              <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border }]} />
            </>
          )}

          {/* Language Selector */}
          <TouchableOpacity 
            style={styles.settingItem}
            onPress={() => setLangModalVisible(true)}
            activeOpacity={0.7}
          >
            <View style={[styles.settingIcon, { backgroundColor: isDark ? alpha(palette.brand500, 0.15) : palette.neutral100 }]}>
              <Languages size={20} color={palette.brand500} />
            </View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>{t('appSettings.language') || 'Bahasa'}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={[styles.languageValue, { color: isDark ? palette.brand400 : COLORS.slate[400] }]}>
                {language === 'id' ? 'Bahasa Indonesia' : 'English'}
              </Text>
              <ChevronRight size={20} color={isDark ? palette.brand600 : COLORS.slate[300]} />
            </View>
          </TouchableOpacity>

          {user?.role !== 'customer' && (
            <>
              <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border }]} />
              <TouchableOpacity 
                style={styles.settingItem}
                onPress={() => navigation.navigate('ServerSettings')}
                activeOpacity={0.7}
              >
                <View style={[styles.settingIcon, { backgroundColor: isDark ? alpha(palette.brand600, 0.15) : palette.neutral100 }]}>
                  <SettingsIcon size={20} color={palette.brand600} />
                </View>
                <Text style={[styles.settingLabel, { color: colors.text }]}>{t('appSettings.serverSettings') || 'Pengaturan Server'}</Text>
                <ChevronRight size={20} color={isDark ? palette.brand600 : COLORS.slate[300]} />
              </TouchableOpacity>
            </>
          )}

          <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border }]} />

          <TouchableOpacity 
            style={styles.settingItem}
            onPress={() => navigation.navigate('About')}
            activeOpacity={0.7}
          >
            <View style={[styles.settingIcon, { backgroundColor: isDark ? alpha(palette.success500, 0.15) : COLORS.success + '10' }]}>
              <Info size={20} color={palette.success500} />
            </View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>{t('appSettings.aboutApp') || 'Tentang Aplikasi'}</Text>
            <ChevronRight size={20} color={isDark ? palette.brand600 : COLORS.slate[300]} />
          </TouchableOpacity>
          
          {user?.role !== 'customer' && (
            <>
              <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border }]} />
              <TouchableOpacity 
                style={styles.settingItem}
                onPress={() => setPrinterModalVisible(true)}
                activeOpacity={0.7}
              >
                <View style={[styles.settingIcon, { backgroundColor: isDark ? alpha(palette.accent500, 0.15) : COLORS.success + '10' }]}>
                  <Printer size={20} color={palette.accent500} />
                </View>
                <Text style={[styles.settingLabel, { color: colors.text }]}>
                  {t('appSettings.printerSettings') || t('billing.printerSettings') || 'Printer Settings'}
                </Text>
                <ChevronRight size={20} color={isDark ? palette.brand600 : COLORS.slate[300]} />
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Setting Groups: System Infrastructure */}
        {(user?.role === 'superadmin' || user?.role === 'admin' || user?.role === 'manager') && (
          <>
            <Text style={[styles.sectionTitle, { color: isDark ? palette.brand400 : COLORS.slate[400] }]}>
              {t('appSettings.systemInfra') || 'Sistem & Infrastruktur'}
            </Text>
            <View style={[
              styles.settingGroup, 
              { 
                backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : colors.card,
                borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : colors.border
              }
            ]}>
              <TouchableOpacity 
                style={styles.settingItem}
                onPress={() => navigation.navigate('SystemSettings')}
                activeOpacity={0.7}
              >
                <View style={[styles.settingIcon, { backgroundColor: isDark ? alpha(palette.brand500, 0.15) : COLORS.primary + '10' }]}>
                  <Cog size={20} color={palette.brand500} />
                </View>
                <Text style={[styles.settingLabel, { color: colors.text }]}>{t('appSettings.systemSettings') || 'Pengaturan Sistem'}</Text>
                <ChevronRight size={20} color={isDark ? palette.brand600 : COLORS.slate[300]} />
              </TouchableOpacity>

              <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border }]} />

              <TouchableOpacity 
                style={styles.settingItem}
                onPress={() => navigation.navigate('SystemUsers')}
                activeOpacity={0.7}
              >
                <View style={[styles.settingIcon, { backgroundColor: isDark ? alpha(palette.success500, 0.15) : palette.neutral50 }]}>
                  <User size={20} color={palette.success500} />
                </View>
                <Text style={[styles.settingLabel, { color: colors.text }]}>{t('appSettings.systemUsers') || 'Manajemen User'}</Text>
                <ChevronRight size={20} color={isDark ? palette.brand600 : COLORS.slate[300]} />
              </TouchableOpacity>

              <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border }]} />

              <TouchableOpacity 
                style={styles.settingItem}
                onPress={() => navigation.navigate('NasManagement')}
                activeOpacity={0.7}
              >
                <View style={[styles.settingIcon, { backgroundColor: isDark ? alpha(palette.brand500, 0.15) : palette.neutral100 }]}>
                  <Server size={20} color={palette.brand500} />
                </View>
                <Text style={[styles.settingLabel, { color: colors.text }]}>{t('appSettings.nasManagement') || 'Manajemen Router NAS'}</Text>
                <ChevronRight size={20} color={isDark ? palette.brand600 : COLORS.slate[300]} />
              </TouchableOpacity>

              <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border }]} />

              <TouchableOpacity 
                style={styles.settingItem}
                onPress={() => navigation.navigate('PaymentGatewaySettings')}
                activeOpacity={0.7}
              >
                <View style={[styles.settingIcon, { backgroundColor: isDark ? alpha(palette.brand500, 0.15) : palette.neutral100 }]}>
                  <CreditCard size={20} color={palette.brand500} />
                </View>
                <Text style={[styles.settingLabel, { color: colors.text }]}>{t('appSettings.paymentGateway') || 'Payment Gateway'}</Text>
                <ChevronRight size={20} color={isDark ? palette.brand600 : COLORS.slate[300]} />
              </TouchableOpacity>

              {user?.role === 'superadmin' && (
                <>
                  <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border }]} />
                  <TouchableOpacity 
                    style={styles.settingItem}
                    onPress={handleBackup}
                    disabled={backingUp}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.settingIcon, { backgroundColor: isDark ? alpha(palette.success500, 0.15) : COLORS.success + '10' }]}>
                      {backingUp ? <ActivityIndicator size="small" color={palette.success500} /> : <Database size={20} color={palette.success500} />}
                    </View>
                    <Text style={[styles.settingLabel, { color: colors.text }]}>{t('appSettings.backupTitle') || 'Database Backup'}</Text>
                    <ChevronRight size={20} color={isDark ? palette.brand600 : COLORS.slate[300]} />
                  </TouchableOpacity>
                </>
              )}
            </View>
          </>
        )}

        <TouchableOpacity 
          style={[
            styles.logoutButton, 
            { 
              backgroundColor: isDark ? alpha(palette.danger500, 0.12) : palette.neutral100,
              borderColor: isDark ? alpha(palette.danger500, 0.35) : 'rgba(201, 162, 74, 0.35)'
            }
          ]} 
          onPress={logout}
          activeOpacity={0.8}
        >
          <LogOut size={20} color={palette.danger500} />
          <Text style={styles.logoutText}>{t('common.logout') || 'Keluar'}</Text>
        </TouchableOpacity>

        <Text style={[styles.versionText, { color: isDark ? palette.brand600 : COLORS.slate[400] }]}>
          {t('appSettings.version') || 'Versi'} {getAppVersion().label}
        </Text>

      </ScrollView>

      {/* Theme Selection Modal */}
      <Modal
        visible={themeModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setThemeModalVisible(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay} 
          activeOpacity={1} 
          onPress={() => setThemeModalVisible(false)}
        >
          <View style={[
            styles.modalContent, 
            { 
              backgroundColor: isDark ? palette.neutral900 : '#ffffff',
              borderColor: isDark ? alpha(palette.brand500, 0.3) : 'rgba(201, 162, 74, 0.35)'
            }
          ]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {t('appSettings.selectTheme') || 'Pilih Tema Tampilan'}
              </Text>
              <TouchableOpacity onPress={() => setThemeModalVisible(false)}>
                <CloseIcon size={20} color={isDark ? palette.brand400 : COLORS.slate[400]} />
              </TouchableOpacity>
            </View>

            {([
              { mode: 'dark' as ThemeMode, label: t('appSettings.themeDark'), desc: t('appSettings.themeDarkDesc'), icon: Moon, color: palette.brand600 },
              { mode: 'light' as ThemeMode, label: t('appSettings.themeLight'), desc: t('appSettings.themeLightDesc'), icon: Sun, color: palette.warning500 },
              { mode: 'system' as ThemeMode, label: t('appSettings.themeSystem'), desc: t('appSettings.themeSystemDesc'), icon: Smartphone, color: palette.accent500 }
            ]).map((item) => {
              const active = themeMode === item.mode;
              const IconComp = item.icon;
              return (
                <TouchableOpacity
                  key={item.mode}
                  style={[
                    styles.optionRow,
                    active && {
                      backgroundColor: isDark ? alpha(palette.brand500, 0.12) : alpha(palette.brand600, 0.08),
                      borderColor: isDark ? palette.brand500 : COLORS.primary
                    }
                  ]}
                  onPress={async () => {
                    await setThemeMode(item.mode);
                    setThemeModalVisible(false);
                  }}
                  activeOpacity={0.8}
                >
                  <View style={[styles.optionIconBox, { backgroundColor: item.color + '22' }]}>
                    <IconComp size={22} color={item.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionLabel, { color: colors.text }]}>{item.label}</Text>
                    <Text style={[styles.optionDesc, { color: isDark ? palette.brand400 : palette.brand600 }]}>{item.desc}</Text>
                  </View>
                  {active && (
                    <View style={[styles.checkCircle, { backgroundColor: item.color }]}>
                      <Check size={14} color="#ffffff" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Widget Theme Modal */}
      <Modal
        visible={widgetModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setWidgetModalVisible(false)}
      >
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setWidgetModalVisible(false)}>
          <View style={[styles.modalContent, { backgroundColor: isDark ? palette.neutral900 : '#ffffff', borderColor: isDark ? alpha(palette.brand500, 0.3) : 'rgba(201, 162, 74, 0.35)' }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Tampilan widget layar utama</Text>
              <TouchableOpacity onPress={() => setWidgetModalVisible(false)}>
                <CloseIcon size={20} color={isDark ? palette.brand400 : COLORS.slate[400]} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.optionDesc, { color: colors.textSecondary, marginBottom: 12 }]}>
              Belum ada widget? Tekan lama layar utama HP → Widget → pilih "Buroq Manager".
            </Text>
            {WIDGET_THEMES.map((item) => {
              const active = widgetTheme === item.mode;
              const IconComp = item.icon;
              return (
                <TouchableOpacity
                  key={item.mode}
                  style={[styles.optionRow, active && { backgroundColor: isDark ? alpha(palette.brand500, 0.12) : alpha(palette.brand600, 0.08), borderColor: isDark ? palette.brand500 : COLORS.primary }]}
                  onPress={() => {
                    setWidgetTheme(item.mode);
                    setWidgetThemeState(item.mode);
                    setWidgetModalVisible(false);
                  }}
                  activeOpacity={0.8}
                >
                  <View style={[styles.optionIconBox, { backgroundColor: item.color + '22' }]}>
                    <IconComp size={22} color={item.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionLabel, { color: colors.text }]}>{item.label}</Text>
                    <Text style={[styles.optionDesc, { color: isDark ? palette.brand400 : palette.brand600 }]}>{item.desc}</Text>
                  </View>
                  {active && (
                    <View style={[styles.checkCircle, { backgroundColor: item.color }]}>
                      <Check size={14} color="#ffffff" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Language Selection Modal */}
      <Modal
        visible={langModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLangModalVisible(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay} 
          activeOpacity={1} 
          onPress={() => setLangModalVisible(false)}
        >
          <View style={[
            styles.modalContent, 
            { 
              backgroundColor: isDark ? palette.neutral900 : '#ffffff',
              borderColor: isDark ? alpha(palette.brand500, 0.3) : 'rgba(201, 162, 74, 0.35)'
            }
          ]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {t('appSettings.selectLanguage') || 'Pilih Bahasa'}
              </Text>
              <TouchableOpacity onPress={() => setLangModalVisible(false)}>
                <CloseIcon size={20} color={isDark ? palette.brand400 : COLORS.slate[400]} />
              </TouchableOpacity>
            </View>

            {([
              { code: 'id' as const, label: 'Bahasa Indonesia', flag: '🇮🇩', desc: t('appSettings.langIdDesc') },
              { code: 'en' as const, label: 'English', flag: '🇬🇧', desc: t('appSettings.langEnDesc') }
            ]).map((item) => {
              const active = language === item.code;
              return (
                <TouchableOpacity
                  key={item.code}
                  style={[
                    styles.optionRow,
                    active && {
                      backgroundColor: isDark ? alpha(palette.brand500, 0.12) : alpha(palette.brand600, 0.08),
                      borderColor: isDark ? palette.brand500 : COLORS.primary
                    }
                  ]}
                  onPress={async () => {
                    await setLanguage(item.code);
                    setLangModalVisible(false);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={{ fontSize: 24, marginRight: 14 }}>{item.flag}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionLabel, { color: colors.text }]}>{item.label}</Text>
                    <Text style={[styles.optionDesc, { color: isDark ? palette.brand400 : palette.brand600 }]}>{item.desc}</Text>
                  </View>
                  {active && (
                    <View style={[styles.checkCircle, { backgroundColor: palette.brand500 }]}>
                      <Check size={14} color="#ffffff" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>

      <PrinterSettingsModal 
        visible={printerModalVisible} 
        onClose={() => setPrinterModalVisible(false)} 
      />
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    padding: 18,
    paddingBottom: 48,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 8,
    marginBottom: 26,
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: palette.brand500,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.2,
        shadowRadius: 14,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    overflow: 'hidden',
    borderWidth: 2,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#ffffff',
  },
  profileInfo: {
    flex: 1,
  },
  name: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  roleText: {
    fontSize: 12.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    marginBottom: 10,
    marginLeft: 8,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  settingGroup: {
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 8,
    marginBottom: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  settingLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
  },
  languageValue: {
    fontSize: 13,
    fontWeight: '600',
    marginRight: 6,
  },
  divider: {
    height: 1,
    marginHorizontal: 12,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 8,
    gap: 10,
  },
  logoutText: {
    color: palette.danger500,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  versionText: {
    textAlign: 'center',
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 24,
    marginBottom: 20,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 26,
    padding: 22,
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.18,
        shadowRadius: 20,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
    marginBottom: 10,
  },
  optionIconBox: {
    width: 42,
    height: 42,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  optionLabel: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  optionDesc: {
    fontSize: 12,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
});
