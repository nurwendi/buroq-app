import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  Platform
} from 'react-native';
import { ArrowLeft, Globe, Save, RefreshCw } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import CyberGlowBackground from '../components/CyberGlowBackground';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { updateApiBaseUrl } from '../api/client';
import { useAlert } from '../context/AlertContext';
import { CONFIG } from '../api/config';

export default function ServerSettingsScreen() {
  const { isDark, colors } = useTheme();
  const { t } = useLanguage();
  const navigation = useNavigation<any>();
  const { showAlert } = useAlert();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [baseUrl, setBaseUrl] = useState('');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const savedUrl = await AsyncStorage.getItem(CONFIG.SERVER_URL_KEY);
      setBaseUrl(savedUrl || CONFIG.API_BASE_URL);
    } catch (e) {
      console.error('Failed to load server settings', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!baseUrl.trim()) {
      showAlert({ title: t('common.error'), message: t('serverSettings.emptyError'), type: 'error' });
      return;
    }

    if (!baseUrl.startsWith('http')) {
      showAlert({ title: t('common.error'), message: t('serverSettings.protocolError'), type: 'error' });
      return;
    }

    setSaving(true);
    try {
      // 1. Save to AsyncStorage
      await AsyncStorage.setItem(CONFIG.SERVER_URL_KEY, baseUrl.trim());
      
      // 2. Update global apiClient
      updateApiBaseUrl(baseUrl.trim());
      
      showAlert({ 
        title: t('common.success'), 
        message: t('serverSettings.saveSuccess'), 
        type: 'success',
        onConfirm: () => navigation.goBack() 
      });
    } catch (e) {
      console.error('Failed to save server settings', e);
      showAlert({ title: t('common.error'), message: t('common.saveError'), type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    showAlert({
      title: t('serverSettings.resetTitle'),
      message: t('serverSettings.resetConfirm'),
      type: 'warning',
      confirmText: t('serverSettings.resetYes'),
      onConfirm: () => setBaseUrl(CONFIG.API_BASE_URL)
    });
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
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('serverSettings.title')}</Text>
        <TouchableOpacity onPress={handleReset} style={styles.resetButton}>
          <RefreshCw size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.infoCard, isDark && { backgroundColor: 'rgba(37, 99, 235, 0.14)', borderColor: 'rgba(59, 130, 246, 0.35)' }]}>
          <View style={[styles.iconCircle, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#ffffff' }]}>
            <Globe size={24} color={isDark ? '#60a5fa' : '#2563eb'} />
          </View>
          <Text style={[styles.infoText, isDark && { color: '#bfdbfe' }]}>
            {t('serverSettings.info')}
          </Text>
        </View>

        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.text }]}>{t('serverSettings.baseUrlLabel')}</Text>
          <TextInput
            style={[styles.input, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#f8fafc', borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : '#e2e8f0', color: colors.text }]}
            value={baseUrl}
            onChangeText={setBaseUrl}
            placeholder="https://api.example.com"
            placeholderTextColor="#94a3b8"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Text style={styles.hint}>
            {t('serverSettings.hint')}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.saveButton, saving && { opacity: 0.7 }]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <>
              <Save size={20} color="#ffffff" style={{ marginRight: 8 }} />
              <Text style={styles.saveButtonText}>{t('serverSettings.saveBtn')}</Text>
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
  resetButton: {
    padding: 8,
  },
  content: {
    padding: 24,
  },
  infoCard: {
    backgroundColor: '#eff6ff',
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
    gap: 16,
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#1e40af',
    lineHeight: 18,
  },
  formGroup: {
    marginBottom: 32,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
    marginLeft: 4,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 56,
    fontSize: 15,
    color: '#1e293b',
    fontWeight: '500',
  },
  hint: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 8,
    marginLeft: 4,
    lineHeight: 16,
  },
  saveButton: {
    backgroundColor: '#2563eb',
    height: 56,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
