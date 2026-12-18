import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  Image,
  ScrollView,
  Alert,
  Platform,
  StatusBar,
} from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { User, Shield, LogOut, ChevronRight, Phone, Mail, MapPin, Camera } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../context/AuthContext';
import { useNavigation } from '@react-navigation/native';
import { useLanguage } from '../context/LanguageContext';
import { useAlert } from '../context/AlertContext';
import apiClient from '../api/client';
import GradientHeader from '../components/GradientHeader';
import { resolveUrl } from '../utils/url';
import { COLORS } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import CyberGlowBackground from '../components/CyberGlowBackground';

import { palette, alpha, GOLD_BORDER } from '../theme/palette';
import { getAppVersion } from '../utils/appInfo';
export default function ProfileScreen() {
  const { user, logout, updateUser } = useAuth();
  const [uploading, setUploading] = useState(false);

  // Ganti foto profil (admin, staf, teknisi, dll.)
  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showAlert({ title: 'Izin dibutuhkan', message: 'Izinkan akses galeri untuk mengganti foto profil.', type: 'warning' });
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (res.canceled || !res.assets?.length) return;
    const asset = res.assets[0];
    const ext = (asset.fileName?.split('.').pop() || asset.uri.split('.').pop() || 'jpg').toLowerCase();
    const name = `avatar.${['png', 'jpg', 'jpeg', 'webp'].includes(ext) ? ext : 'jpg'}`;
    const form = new FormData();
    form.append('file', { uri: asset.uri, name, type: asset.mimeType || 'image/jpeg' } as any);
    setUploading(true);
    try {
      const r = await apiClient.post('/api/profile/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      const url = r.data?.avatarUrl;
      if (url) {
        await updateUser({ avatar: url });
        showAlert({ title: 'Berhasil', message: 'Foto profil diperbarui.', type: 'success' });
      }
    } catch (e: any) {
      showAlert({ title: 'Gagal', message: e?.response?.data?.error || 'Foto gagal diunggah.', type: 'error' });
    } finally {
      setUploading(false);
    }
  };
  const { isDark, colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<any>();
  const { t } = useLanguage();
  const { showAlert } = useAlert();

  // Removed local resolveUrl function as it's now imported from '../utils/url'

  const handleLogout = () => {
    showAlert({
      title: t('profile.logoutConfirmTitle'),
      message: t('profile.logoutConfirmMsg'),
      type: 'warning',
      confirmText: t('profile.logoutBtn'),
      onConfirm: async () => {
        await logout();
      }
    });
  };

  return (
    <CyberGlowBackground style={[styles.safeArea, { backgroundColor: 'transparent' }]}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <GradientHeader 
        title={t('sidebar.profile')}
        subtitle={user?.fullName || user?.username}
        role={user?.role?.toUpperCase()}
        userAvatar={resolveUrl(user?.avatar)}
        onBackPress={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.header, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: GOLD_BORDER, borderRadius: 8, marginHorizontal: 16, marginTop: 12, borderWidth: 1 }]}>
          <TouchableOpacity onPress={pickPhoto} disabled={uploading} accessibilityLabel="Ganti foto profil" style={[styles.avatarWrapper, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: GOLD_BORDER }]}>
            {user?.photo || user?.avatar || user?.profilePicture ? (
              <Image 
                source={{ uri: resolveUrl(user?.photo || user?.avatar || user?.profilePicture) }} 
                style={styles.avatar} 
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <User size={48} color={COLORS.white} />
              </View>
            )}
            {uploading && (
              <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', borderRadius: 999 }]}>
                <ActivityIndicator color="#fff" />
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={pickPhoto} disabled={uploading} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 6, borderWidth: 1, borderColor: GOLD_BORDER }}>
            <Camera size={15} color={colors.gold} />
            <Text style={{ color: colors.gold, fontWeight: '700', fontSize: 13 }}>Ganti foto</Text>
          </TouchableOpacity>
          <Text style={[styles.name, { color: colors.text }, { color: colors.text }]}>{user?.fullName || user?.username}</Text>
          <View style={[styles.roleBadge, isDark && { backgroundColor: alpha(palette.brand500, 0.16), borderColor: alpha(palette.brand500, 0.35) }]}>
            <Shield size={14} color={colors.gold} />
            <Text style={[styles.roleText, { color: colors.gold }, { color: colors.gold }]}>{user?.role?.toUpperCase() || t('sidebar.users').toUpperCase()}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.gold }, { color: colors.gold }]}>{t('profile.accountInfo')}</Text>
          <View style={[styles.infoCard, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: GOLD_BORDER }]}>
            <View style={styles.infoRow}>
              <View style={[styles.infoIcon, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: GOLD_BORDER }]}>
                <User size={18} color={colors.gold} />
              </View>
              <View style={styles.infoText}>
                <Text style={[styles.infoLabel, { color: colors.gold }, { color: colors.gold }]}>{t('profile.username')}</Text>
                <Text style={[styles.infoValue, { color: colors.text }, { color: colors.text }]}>{user?.username || '-'}</Text>
              </View>
            </View>
            <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : palette.neutral50 }]} />
            <View style={styles.infoRow}>
              <View style={[styles.infoIcon, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: GOLD_BORDER }]}>
                <Phone size={18} color={colors.gold} />
              </View>
              <View style={styles.infoText}>
                <Text style={[styles.infoLabel, { color: colors.gold }, { color: colors.gold }]}>{t('profile.phoneNumber')}</Text>
                <Text style={[styles.infoValue, { color: colors.text }, { color: colors.text }]}>{user?.phone || '-'}</Text>
              </View>
            </View>
            <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : palette.neutral50 }]} />
            <View style={styles.infoRow}>
              <View style={[styles.infoIcon, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: GOLD_BORDER }]}>
                <Mail size={18} color={colors.gold} />
              </View>
              <View style={styles.infoText}>
                <Text style={[styles.infoLabel, { color: colors.gold }, { color: colors.gold }]}>{t('profile.email')}</Text>
                <Text style={[styles.infoValue, { color: colors.text }, { color: colors.text }]}>{user?.email || '-'}</Text>
              </View>
            </View>
          </View>
        </View>

        {user?.role !== 'customer' && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.gold }, { color: colors.gold }]}>{t('profile.settings')}</Text>
            <TouchableOpacity 
              style={[styles.menuItem, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: GOLD_BORDER }]}
              onPress={() => navigation.navigate('Settings')}
            >
              <View style={[styles.menuIcon, { backgroundColor: isDark ? alpha(palette.brand600, 0.18) : palette.neutral100 }]}>
                <User size={20} color={colors.gold} />
              </View>
              <Text style={[styles.menuLabel, { color: colors.text }, { color: colors.text }]}>{t('profile.editProfile')}</Text>
              <ChevronRight size={20} color={palette.neutral300} />
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity style={[styles.logoutBtn, { backgroundColor: isDark ? alpha(palette.danger500, 0.12) : palette.neutral100, borderColor: isDark ? alpha(palette.danger500, 0.35) : GOLD_BORDER }]} onPress={handleLogout}>
          <LogOut size={20} color={COLORS.error} />
          <Text style={styles.logoutText}>{t('common.logout')}</Text>
        </TouchableOpacity>

        <Text style={[styles.version, { color: colors.textMuted }, { color: colors.textSecondary }]}>{t('appSettings.version')} {getAppVersion().label}</Text>
      </ScrollView>
    </CyberGlowBackground>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    backgroundColor: '#ffffff',
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  avatarWrapper: {
    width: 120,
    height: 120,
    borderRadius: 40,
    backgroundColor: palette.neutral50,
    marginBottom: 24,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 6,
    borderColor: GOLD_BORDER,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 15,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  name: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -1,
    marginBottom: 10,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.neutral100,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    gap: 8,
    borderWidth: 1,
    borderColor: palette.brand100,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.gold,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  section: {
    marginTop: 20,
    paddingHorizontal: 24,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.gold,
    marginBottom: 16,
    marginLeft: 4,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  infoCard: {
    backgroundColor: '#ffffff',
    borderRadius: 6,
    padding: 24,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.03,
        shadowRadius: 12,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  infoIcon: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: palette.neutral50,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: GOLD_BORDER,
  },
  infoText: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: colors.gold,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  divider: {
    height: 1,
    backgroundColor: palette.neutral50,
    marginVertical: 16,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 6,
    padding: 20,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  menuIcon: {
    width: 48,
    height: 48,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  menuLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  logoutBtn: {
    marginHorizontal: 24,
    marginTop: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    paddingVertical: 18,
    borderRadius: 6,
    gap: 12,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    ...Platform.select({
      ios: {
        shadowColor: palette.danger500,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  logoutText: {
    color: COLORS.error,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  version: {
    textAlign: 'center',
    color: palette.neutral300,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 32,
    marginBottom: 40,
    textTransform: 'uppercase',
    letterSpacing: 1,
  }
});
