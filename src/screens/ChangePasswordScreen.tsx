import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
} from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { Lock, ShieldCheck, Key } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import apiClient from '../api/client';
import GradientHeader from '../components/GradientHeader';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import CyberGlowBackground from '../components/CyberGlowBackground';

import { palette, alpha } from '../theme/palette';
import { useAlert } from '../context/AlertContext';
import { alertButtons } from '../utils/alertButtons';
export default function ChangePasswordScreen() {
  const { showAlert } = useAlert();
  const navigation = useNavigation<any>();
  const { t } = useLanguage();
  const { isDark, colors } = useTheme();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const handleChangePassword = async () => {
    if (!form.currentPassword || !form.newPassword || !form.confirmPassword) {
      showAlert({ title: t('common.error'), message: t('common.allFieldsRequired') || 'Semua field wajib diisi', type: 'error' });
      return;
    }

    if (form.newPassword !== form.confirmPassword) {
      showAlert({ title: t('common.error'), message: t('auth.passwordMismatch') || 'Konfirmasi password baru tidak cocok', type: 'error' });
      return;
    }

    if (form.newPassword.length < 6) {
      showAlert({ title: t('common.error'), message: t('auth.passwordTooShort') || 'Password baru minimal 6 karakter', type: 'error' });
      return;
    }

    setLoading(true);
    try {
      await apiClient.post('/api/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword
      });
      showAlert({ title: t('common.success') || 'Sukses', message: t('auth.passwordChanged') || 'Password berhasil diubah', type: 'warning', buttons: alertButtons([
        { text: 'OK', onPress: () => navigation.goBack() }
      ]) });
    } catch (e: any) {
      console.error('Change password failed:', e);
      showAlert({ title: t('common.error'), message: e.response?.data?.error || t('auth.changePasswordFailed') || 'Gagal mengubah password.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <CyberGlowBackground style={styles.container}>
      <StatusBar barStyle="light-content" />
      <GradientHeader 
        title={t('auth.changePassword') || 'Ganti Password'} 
        onBackPress={() => navigation.goBack()}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'android' ? 0 : 0}
      >
        <ScrollView 
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.infoCard, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : palette.neutral100, borderColor: isDark ? alpha(palette.brand500, 0.3) : palette.brand200 }]}>
            <View style={[styles.iconCircle, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
              <ShieldCheck size={24} color={palette.brand600} />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={[styles.infoTitle, { color: colors.text }]}>{t('auth.secureAccount') || 'Amankan Akun'}</Text>
              <Text style={[styles.infoText, { color: isDark ? palette.brand400 : palette.brand800 }]}>
                {t('auth.passwordInstructions') || 'Gunakan password yang kuat dan unik untuk menjaga keamanan akun Anda.'}
              </Text>
            </View>
          </View>

          <View style={[styles.formCard, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.text }]}>{t('auth.currentPassword') || 'Password Saat Ini'}</Text>
              <View style={[styles.inputWrapper, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : palette.neutral50, borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
                <Key size={20} color={palette.brand500} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  value={form.currentPassword}
                  onChangeText={(text) => setForm({ ...form, currentPassword: text })}
                  secureTextEntry
                  placeholder={t('auth.enterCurrentPassword') || 'Masukkan password lama'}
                  placeholderTextColor={palette.neutral500}
                />
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]} />

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.text }]}>{t('auth.newPassword') || 'Password Baru'}</Text>
              <View style={[styles.inputWrapper, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : palette.neutral50, borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
                <Lock size={20} color={palette.brand500} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  value={form.newPassword}
                  onChangeText={(text) => setForm({ ...form, newPassword: text })}
                  secureTextEntry
                  placeholder={t('auth.minCharacter') || 'Minimal 6 karakter'}
                  placeholderTextColor={palette.neutral500}
                />
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]} />

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.text }]}>{t('auth.confirmNewPassword') || 'Konfirmasi Password Baru'}</Text>
              <View style={[styles.inputWrapper, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : palette.neutral50, borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
                <Lock size={20} color={palette.brand500} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  value={form.confirmPassword}
                  onChangeText={(text) => setForm({ ...form, confirmPassword: text })}
                  secureTextEntry
                  placeholder={t('auth.repeatNewPassword') || 'Ulangi password baru'}
                  placeholderTextColor={palette.neutral500}
                />
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.saveButton, loading && { opacity: 0.7 }]}
            onPress={handleChangePassword}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <Text style={styles.saveButtonText}>{t('auth.changePasswordNow') || 'Ganti Password Sekarang'}</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  content: {
    padding: 24,
    paddingBottom: 40,
  },
  infoCard: {
    backgroundColor: palette.neutral100,
    padding: 20,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
    gap: 16,
    borderWidth: 1,
    borderColor: palette.brand100,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 6,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: palette.brand100,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: palette.brand800,
    marginBottom: 2,
  },
  infoText: {
    fontSize: 13,
    color: palette.brand600,
    fontWeight: '600',
    lineHeight: 18,
  },
  formCard: {
    backgroundColor: '#ffffff',
    borderRadius: 32,
    padding: 24,
    marginBottom: 32,
    borderWidth: 1.5,
    borderColor: 'rgba(201, 162, 74, 0.35)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.04,
        shadowRadius: 16,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  formGroup: {
    marginBottom: 0,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: palette.brand600,
    marginBottom: 12,
    marginLeft: 4,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.neutral50,
    borderRadius: 8,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(201, 162, 74, 0.35)',
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    height: 56,
    fontSize: 15,
    fontWeight: '700',
    color: palette.neutral900,
  },
  divider: {
    height: 1.5,
    backgroundColor: palette.neutral100,
    marginVertical: 24,
    marginHorizontal: -24,
  },
  saveButton: {
    backgroundColor: palette.brand600,
    height: 64,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: palette.brand600,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 8,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
