import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Switch,
  SafeAreaView,
  Platform,
} from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { 
  ArrowLeft, 
  CreditCard, 
  Lock, 
  Save, 
  ShieldCheck,
  Zap
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import CyberGlowBackground from '../components/CyberGlowBackground';
import apiClient from '../api/client';

import { palette, alpha } from '../theme/palette';
import { useAlert } from '../context/AlertContext';
export default function PaymentGatewaySettingsScreen() {
  const { showAlert } = useAlert();
  const { isDark, colors } = useTheme();
  const { t } = useLanguage();
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState({
    provider: 'midtrans',
    merchantId: '',
    clientKey: '',
    serverKey: '',
    isSandbox: true,
  });

  const fetchConfig = async () => {
    try {
      const response = await apiClient.get('/api/settings/payment-gateway');
      if (response.data && response.data.config) {
        setConfig(prev => ({
          ...prev,
          ...response.data.config
        }));
      }
    } catch (e) {
      console.error('Failed to fetch gateway config', e);
      showAlert({ title: t('common.error'), message: t('paymentGateway.fetchError'), type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiClient.post('/api/settings/payment-gateway', config);
      showAlert({ title: t('common.success'), message: t('paymentGateway.saveSuccess'), type: 'success' });
      fetchConfig();
    } catch (e) {
      console.error('Failed to save settings', e);
      showAlert({ title: t('common.error'), message: t('paymentGateway.saveError'), type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
        <ActivityIndicator size="large" color={palette.brand600} />
      </View>
    );
  }

  return (
    <CyberGlowBackground style={styles.container}>
      <View style={[styles.header, { backgroundColor: isDark ? alpha(palette.neutral900, 0.8) : '#ffffff', borderBottomColor: isDark ? 'rgba(201, 162, 74, 0.22)' : 'rgba(201, 162, 74, 0.22)' }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backButton, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : palette.neutral100 }]}>
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('paymentGateway.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.infoCard, isDark && { backgroundColor: alpha(palette.warning500, 0.14), borderColor: alpha(palette.warning500, 0.35) }]}>
          <View style={[styles.iconCircle, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#ffffff' }]}>
            <Zap size={24} color={palette.warning500} />
          </View>
          <View style={styles.infoTextContainer}>
            <Text style={[styles.infoTitle, isDark && { color: palette.warning300 }]}>{t('paymentGateway.autoIntegration')}</Text>
            <Text style={[styles.infoDesc, isDark && { color: palette.warning200 }]}>
              {t('paymentGateway.autoIntegrationDesc')}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('paymentGateway.providerMode')}</Text>
          <View style={[styles.card, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)', borderRadius: 8 }]}>
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>{t('paymentGateway.provider')}</Text>
              <View style={[styles.selectBox, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
                <Text style={[styles.selectText, { color: isDark ? palette.neutral50 : palette.neutral900 }]}>Midtrans (Official)</Text>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : palette.neutral100 }]} />

            <View style={styles.switchRow}>
              <View>
                <Text style={[styles.label, { color: colors.text }]}>{t('paymentGateway.sandboxMode')}</Text>
                <Text style={styles.subLabel}>{t('paymentGateway.sandboxDesc')}</Text>
              </View>
              <Switch 
                value={config.isSandbox}
                onValueChange={(val) => setConfig({...config, isSandbox: val})}
                trackColor={{ false: palette.neutral300, true: palette.brand600 }}
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('paymentGateway.apiCredentials')}</Text>
          <View style={[styles.card, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)', borderRadius: 8 }]}>
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Merchant ID</Text>
              <TextInput 
                style={[styles.input, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)', color: colors.text }]}
                value={config.merchantId}
                onChangeText={(text) => setConfig({...config, merchantId: text})}
                placeholder="G12345678"
                autoCapitalize="none"
              />
            </View>

            <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : palette.neutral100 }]} />

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Client Key</Text>
              <View style={[styles.inputWithIcon, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
                <Lock size={18} color={palette.brand500} style={styles.inputIcon} />
                <TextInput 
                  style={[styles.flexInput, { color: isDark ? palette.neutral50 : palette.neutral900 }]}
                  value={config.clientKey}
                  onChangeText={(text) => setConfig({...config, clientKey: text})}
                  placeholder="SB-Mid-client-..."
                  autoCapitalize="none"
                  secureTextEntry
                />
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : palette.neutral100 }]} />

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Server Key</Text>
              <View style={[styles.inputWithIcon, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)' }]}>
                <ShieldCheck size={18} color={palette.brand500} style={styles.inputIcon} />
                <TextInput 
                  style={[styles.flexInput, { color: isDark ? palette.neutral50 : palette.neutral900 }]}
                  value={config.serverKey}
                  onChangeText={(text) => setConfig({...config, serverKey: text})}
                  placeholder="SB-Mid-server-..."
                  autoCapitalize="none"
                  secureTextEntry
                />
              </View>
            </View>
          </View>
        </View>

        <Text style={styles.noteText}>
          {t('paymentGateway.note')}
        </Text>

        <TouchableOpacity 
          style={[styles.saveButton, saving && { opacity: 0.7 }]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Save size={20} color="#fff" />
              <Text style={styles.saveButtonText}>{t('paymentGateway.saveBtn')}</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: palette.neutral50,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(201, 162, 74, 0.22)',
    paddingTop: Platform.OS === 'android' ? 40 : 12,
  },
  backButton: {
    padding: 8,
    borderRadius: 6,
    backgroundColor: palette.neutral100,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: palette.neutral800,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: palette.neutral50,
    padding: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: palette.warning100,
    marginBottom: 24,
    gap: 16,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 6,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: palette.warning500,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: palette.warning800,
    marginBottom: 4,
  },
  infoDesc: {
    fontSize: 13,
    color: palette.warning700,
    lineHeight: 18,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: palette.brand600,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
    marginLeft: 4,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(201, 162, 74, 0.35)',
    overflow: 'hidden',
  },
  inputGroup: {
    padding: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: palette.brand700,
    marginBottom: 8,
  },
  subLabel: {
    fontSize: 12,
    color: palette.brand600,
    marginTop: -4,
  },
  selectBox: {
    height: 48,
    backgroundColor: palette.neutral50,
    borderRadius: 6,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(201, 162, 74, 0.35)',
  },
  selectText: {
    fontSize: 14,
    color: palette.neutral800,
    fontWeight: '600',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  divider: {
    height: 1,
    backgroundColor: palette.neutral100,
    marginHorizontal: 16,
  },
  input: {
    height: 48,
    backgroundColor: palette.neutral50,
    borderRadius: 6,
    paddingHorizontal: 16,
    fontSize: 14,
    color: palette.neutral800,
    borderWidth: 1,
    borderColor: 'rgba(201, 162, 74, 0.35)',
    fontWeight: '600',
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    backgroundColor: palette.neutral50,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(201, 162, 74, 0.35)',
  },
  inputIcon: {
    marginLeft: 12,
  },
  flexInput: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 12,
    fontSize: 14,
    color: palette.neutral800,
    fontWeight: '600',
  },
  noteText: {
    fontSize: 12,
    color: palette.brand600,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 32,
    paddingHorizontal: 10,
  },
  saveButton: {
    backgroundColor: palette.brand600,
    height: 56,
    borderRadius: 6,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    shadowColor: palette.brand600,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 8,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  }
});
