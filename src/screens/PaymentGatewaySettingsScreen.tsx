import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  ActivityIndicator, 
  Switch,
  SafeAreaView,
  Platform,
  Alert
} from 'react-native';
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

export default function PaymentGatewaySettingsScreen() {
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
      Alert.alert(t('common.error'), t('paymentGateway.fetchError'));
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
      Alert.alert(t('common.success'), t('paymentGateway.saveSuccess'));
      fetchConfig();
    } catch (e) {
      console.error('Failed to save settings', e);
      Alert.alert(t('common.error'), t('paymentGateway.saveError'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: isDark ? 'rgba(16, 20, 38, 0.72)' : '#ffffff', borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0' }]}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <CyberGlowBackground style={styles.container}>
      <View style={[styles.header, { backgroundColor: isDark ? 'rgba(16, 20, 38, 0.8)' : '#ffffff', borderBottomColor: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9' }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backButton, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9' }]}>
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('paymentGateway.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.infoCard, isDark && { backgroundColor: 'rgba(245, 158, 11, 0.14)', borderColor: 'rgba(245, 158, 11, 0.35)' }]}>
          <View style={[styles.iconCircle, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#ffffff' }]}>
            <Zap size={24} color="#f59e0b" />
          </View>
          <View style={styles.infoTextContainer}>
            <Text style={[styles.infoTitle, isDark && { color: '#fcd34d' }]}>{t('paymentGateway.autoIntegration')}</Text>
            <Text style={[styles.infoDesc, isDark && { color: '#fde68a' }]}>
              {t('paymentGateway.autoIntegrationDesc')}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('paymentGateway.providerMode')}</Text>
          <View style={[styles.card, { backgroundColor: isDark ? 'rgba(16, 20, 38, 0.72)' : '#ffffff', borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : '#f1f5f9', borderRadius: 22 }]}>
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>{t('paymentGateway.provider')}</Text>
              <View style={[styles.selectBox, { backgroundColor: isDark ? 'rgba(16, 20, 38, 0.72)' : '#ffffff', borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0' }]}>
                <Text style={[styles.selectText, { color: isDark ? '#f8fafc' : '#0f172a' }]}>Midtrans (Official)</Text>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9' }]} />

            <View style={styles.switchRow}>
              <View>
                <Text style={[styles.label, { color: colors.text }]}>{t('paymentGateway.sandboxMode')}</Text>
                <Text style={styles.subLabel}>{t('paymentGateway.sandboxDesc')}</Text>
              </View>
              <Switch 
                value={config.isSandbox}
                onValueChange={(val) => setConfig({...config, isSandbox: val})}
                trackColor={{ false: '#cbd5e1', true: '#2563eb' }}
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('paymentGateway.apiCredentials')}</Text>
          <View style={[styles.card, { backgroundColor: isDark ? 'rgba(16, 20, 38, 0.72)' : '#ffffff', borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : '#f1f5f9', borderRadius: 22 }]}>
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Merchant ID</Text>
              <TextInput 
                style={[styles.input, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#f8fafc', borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : '#e2e8f0', color: colors.text }]}
                value={config.merchantId}
                onChangeText={(text) => setConfig({...config, merchantId: text})}
                placeholder="G12345678"
                autoCapitalize="none"
              />
            </View>

            <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9' }]} />

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Client Key</Text>
              <View style={[styles.inputWithIcon, { backgroundColor: isDark ? 'rgba(16, 20, 38, 0.72)' : '#ffffff', borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0' }]}>
                <Lock size={18} color="#94a3b8" style={styles.inputIcon} />
                <TextInput 
                  style={[styles.flexInput, { color: isDark ? '#f8fafc' : '#0f172a' }]}
                  value={config.clientKey}
                  onChangeText={(text) => setConfig({...config, clientKey: text})}
                  placeholder="SB-Mid-client-..."
                  autoCapitalize="none"
                  secureTextEntry
                />
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9' }]} />

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Server Key</Text>
              <View style={[styles.inputWithIcon, { backgroundColor: isDark ? 'rgba(16, 20, 38, 0.72)' : '#ffffff', borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0' }]}>
                <ShieldCheck size={18} color="#94a3b8" style={styles.inputIcon} />
                <TextInput 
                  style={[styles.flexInput, { color: isDark ? '#f8fafc' : '#0f172a' }]}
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
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingTop: Platform.OS === 'android' ? 40 : 12,
  },
  backButton: {
    padding: 8,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: '#fffbeb',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fef3c7',
    marginBottom: 24,
    gap: 16,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#f59e0b',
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
    color: '#92400e',
    marginBottom: 4,
  },
  infoDesc: {
    fontSize: 13,
    color: '#b45309',
    lineHeight: 18,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
    marginLeft: 4,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    overflow: 'hidden',
  },
  inputGroup: {
    padding: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 8,
  },
  subLabel: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: -4,
  },
  selectBox: {
    height: 48,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  selectText: {
    fontSize: 14,
    color: '#1e293b',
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
    backgroundColor: '#f1f5f9',
    marginHorizontal: 16,
  },
  input: {
    height: 48,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 14,
    color: '#1e293b',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    fontWeight: '600',
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  inputIcon: {
    marginLeft: 12,
  },
  flexInput: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#1e293b',
    fontWeight: '600',
  },
  noteText: {
    fontSize: 12,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 32,
    paddingHorizontal: 10,
  },
  saveButton: {
    backgroundColor: '#2563eb',
    height: 56,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  }
});
