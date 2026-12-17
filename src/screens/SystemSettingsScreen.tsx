import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  Switch,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { 
  Save, 
  Building, 
  Calendar, 
  Mail, 
  Info
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import apiClient from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../context/AlertContext';
import GradientHeader from '../components/GradientHeader';
import { resolveUrl } from '../utils/url';
import { COLORS } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import CyberGlowBackground from '../components/CyberGlowBackground';

import { palette, alpha } from '../theme/palette';
const InputField = ({ label, value, onChangeText, placeholder, keyboardType = 'default', secureTextEntry = false, multiline = false }: any) => {
  const { isDark, colors } = useTheme();
  return (
    <View style={styles.inputGroup}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : COLORS.slate[50], borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)', color: colors.text },
          multiline && styles.textArea
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        multiline={multiline}
        placeholderTextColor={isDark ? palette.brand600 : COLORS.slate[400]}
      />
    </View>
  );
};

export default function SystemSettingsScreen() {
  const { isDark, colors } = useTheme();
  const navigation = useNavigation();
  const { t } = useLanguage();
  const { user } = useAuth();
  const { showAlert } = useAlert();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    companyName: '',
    companyAddress: '',
    companyContact: '',
    invoiceFooter: '',
    autoDropDate: 10,
    email: {
      host: '',
      port: '',
      user: '',
      password: '',
      secure: false
    }
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await apiClient.get('/api/billing/settings');
      setSettings(response.data);
    } catch (error) {
      console.error('Failed to fetch settings:', error);
      showAlert({ title: t('common.error'), message: t('systemSettings.fetchError'), type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiClient.post('/api/billing/settings', settings);
      showAlert({ title: t('common.success'), message: t('systemSettings.saveSuccess'), type: 'success' });
    } catch (error) {
      console.error('Failed to save settings:', error);
      showAlert({ title: t('common.error'), message: t('systemSettings.saveError'), type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <CyberGlowBackground style={[styles.loadingContainer, { backgroundColor: 'transparent' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </CyberGlowBackground>
    );
  }

  return (
    <CyberGlowBackground style={[styles.container, { backgroundColor: 'transparent' }]}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <GradientHeader 
        title={t('systemSettings.title')}
        subtitle={user?.fullName || user?.username}
        role={user?.role?.toUpperCase()}
        userAvatar={resolveUrl(user?.avatar)}
        onBackPress={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity 
            style={[styles.headerSaveBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : COLORS.primaryLight, borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : palette.brand100 }]} 
            onPress={handleSave} 
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color={isDark ? '#ffffff' : COLORS.primary} />
            ) : (
              <Save size={22} color={isDark ? '#ffffff' : COLORS.primary} />
            )}
          </TouchableOpacity>
        }
      />

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Company Info Section - Only for Superadmin */}
          {user?.role === 'superadmin' && (
            <>
              <View style={styles.sectionHeader}>
                <View style={[styles.sectionIcon, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : COLORS.slate[50], borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
                  <Building size={18} color={colors.primary} />
                </View>
                <Text style={[styles.sectionTitle, { color: isDark ? palette.brand400 : COLORS.primaryDark }]}>{t('systemSettings.companyInfo')}</Text>
              </View>

              <View style={[styles.formCard, { backgroundColor: isDark ? alpha(palette.neutral900, 0.78) : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
                <InputField 
                  label={t('systemSettings.companyName')}
                  value={settings.companyName}
                  onChangeText={(text: string) => setSettings({ ...settings, companyName: text })}
                  placeholder={t('systemSettings.companyNamePlaceholder') || "Contoh: Buroq Net"}
                />

                <InputField 
                  label={t('systemSettings.companyContact')}
                  value={settings.companyContact}
                  onChangeText={(text: string) => setSettings({ ...settings, companyContact: text })}
                  placeholder="billing@net.id"
                  keyboardType="email-address"
                />

                <InputField 
                  label={t('systemSettings.companyAddress')}
                  value={settings.companyAddress}
                  onChangeText={(text: string) => setSettings({ ...settings, companyAddress: text })}
                  placeholder={t('systemSettings.addressPlaceholder') || "Alamat lengkap perusahan..."}
                  multiline
                />
              </View>
            </>
          )}

          {/* Billing Automation Section */}
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIcon, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : COLORS.slate[50], borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
              <Calendar size={18} color={colors.primary} />
            </View>
            <Text style={[styles.sectionTitle, { color: isDark ? palette.brand400 : COLORS.primaryDark }]}>{t('systemSettings.billingAutomation')}</Text>
          </View>

          <View style={[styles.formCard, { backgroundColor: isDark ? alpha(palette.neutral900, 0.78) : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
            <InputField 
              label={t('systemSettings.autoDropDate')}
              value={settings.autoDropDate ? String(settings.autoDropDate) : ''}
              onChangeText={(text: string) => setSettings({ ...settings, autoDropDate: parseInt(text) || 10 })}
              placeholder="10"
              keyboardType="numeric"
            />
            <Text style={[styles.helperText, { color: colors.textSecondary }]}>{t('systemSettings.autoDropDateHelp')}</Text>

            <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : COLORS.slate[100] }]} />

            <InputField 
              label={t('systemSettings.invoiceFooter')}
              value={settings.invoiceFooter}
              onChangeText={(text: string) => setSettings({ ...settings, invoiceFooter: text })}
              placeholder={t('systemSettings.invoiceFooterPlaceholder') || "Terima kasih atas kepercayaannya..."}
              multiline
            />
          </View>

          {/* SMTP Configuration Section */}
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIcon, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : COLORS.slate[50], borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
              <Mail size={18} color={colors.primary} />
            </View>
            <Text style={[styles.sectionTitle, { color: isDark ? palette.brand400 : COLORS.primaryDark }]}>{t('systemSettings.smtpConfig')}</Text>
          </View>

          <View style={[styles.formCard, { backgroundColor: isDark ? alpha(palette.neutral900, 0.78) : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
            <InputField 
              label={t('systemSettings.smtpHost')}
              value={settings.email?.host}
              onChangeText={(text: string) => setSettings({ ...settings, email: { ...settings.email, host: text } })}
              placeholder="smtp.gmail.com"
            />

            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <InputField 
                  label={t('systemSettings.smtpPort')}
                  value={settings.email?.port ? String(settings.email.port) : ''}
                  onChangeText={(text: string) => setSettings({ ...settings, email: { ...settings.email, port: text } })}
                  placeholder="587"
                  keyboardType="numeric"
                />
              </View>
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>{t('systemSettings.smtpSecure')}</Text>
                <View style={styles.switchWrapper}>
                  <Switch
                    value={settings.email?.secure}
                    onValueChange={(val) => setSettings({ ...settings, email: { ...settings.email, secure: val } })}
                    trackColor={{ false: isDark ? palette.brand900 : COLORS.slate[200], true: colors.primary + '80' }}
                    thumbColor={settings.email?.secure ? colors.primary : (isDark ? palette.brand400 : COLORS.slate[50])}
                  />
                </View>
              </View>
            </View>

            <InputField 
              label={t('systemSettings.smtpUser')}
              value={settings.email?.user}
              onChangeText={(text: string) => setSettings({ ...settings, email: { ...settings.email, user: text } })}
              placeholder="email@gmail.com"
            />

            <InputField 
              label={t('systemSettings.smtpPass')}
              value={settings.email?.password}
              onChangeText={(text: string) => setSettings({ ...settings, email: { ...settings.email, password: text } })}
              placeholder={settings.email?.password === '******' ? t('systemSettings.smtpPassSaved') : t('systemSettings.smtpPassPlaceholder')}
              secureTextEntry
            />
          </View>

          <TouchableOpacity 
            style={[styles.saveBtnFull, saving && { opacity: 0.7 }]} 
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.saveBtnText}>{t('systemSettings.saveAll') || 'SIMPAN SEMUA PENGATURAN'}</Text>
            )}
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  headerSaveBtn: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: palette.brand100,
  },
  scrollContent: {
    padding: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 8,
  },
  sectionIcon: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: COLORS.slate[50],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    borderWidth: 1,
    borderColor: 'rgba(201, 162, 74, 0.35)',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primaryDark,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  formCard: {
    backgroundColor: COLORS.white,
    borderRadius: 32,
    padding: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(201, 162, 74, 0.35)',
    marginBottom: 32,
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
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.slate[400],
    marginBottom: 10,
    marginLeft: 4,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  input: {
    backgroundColor: COLORS.slate[50],
    borderRadius: 8,
    paddingHorizontal: 16,
    height: 56,
    fontSize: 15,
    color: COLORS.slate[900],
    fontWeight: '700',
    borderWidth: 1.5,
    borderColor: 'rgba(201, 162, 74, 0.35)',
  },
  textArea: {
    height: 100,
    paddingTop: 16,
    textAlignVertical: 'top',
  },
  helperText: {
    fontSize: 12,
    color: COLORS.slate[400],
    fontStyle: 'italic',
    marginTop: -10,
    marginBottom: 20,
    marginLeft: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  switchWrapper: {
    height: 56,
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingLeft: 8,
  },
  divider: {
    height: 1.5,
    backgroundColor: COLORS.slate[100],
    marginVertical: 12,
    marginBottom: 24,
    marginHorizontal: -24,
  },
  saveBtnFull: {
    backgroundColor: COLORS.primary,
    height: 64,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 8,
  },
  saveBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
