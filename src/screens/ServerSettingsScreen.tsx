import { useSafeAreaInsets } from 'react-native-safe-area-context';
import React, { useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TextInput,
  ActivityIndicator,
  Alert,
  ScrollView,
  Platform,
} from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { ArrowLeft, Globe, Save, RefreshCw } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import CyberGlowBackground from '../components/CyberGlowBackground';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { updateApiBaseUrl } from '../api/client';
import { useAlert } from '../context/AlertContext';
import { CONFIG } from '../api/config';

import { palette, alpha, GOLD_BORDER, GOLD_DIVIDER, TEXT_ON_PRIMARY } from '../theme/palette';
export default function ServerSettingsScreen() {
  const insets = useSafeAreaInsets(); // jarak aman dari status bar Android
  const { isDark, colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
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
      <View style={[styles.center, { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: GOLD_BORDER }]}>
        <ActivityIndicator size="large" color={colors.gold} />
      </View>
    );
  }

  return (
    <CyberGlowBackground style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }, { backgroundColor: isDark ? alpha(palette.neutral900, 0.8) : '#ffffff', borderBottomColor: GOLD_DIVIDER }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backButton, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : palette.neutral100 }]}>
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }, { color: colors.text }]}>{t('serverSettings.title')}</Text>
        <TouchableOpacity onPress={handleReset} style={styles.resetButton}>
          <RefreshCw size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.infoCard, isDark && { backgroundColor: alpha(palette.brand600, 0.14), borderColor: alpha(palette.brand500, 0.35) }]}>
          <View style={[styles.iconCircle, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#ffffff' }]}>
            <Globe size={24} color={colors.gold} />
          </View>
          <Text style={[styles.infoText, { color: colors.gold }, isDark && { color: colors.gold }]}>
            {t('serverSettings.info')}
          </Text>
        </View>

        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: colors.gold }, { color: colors.text }]}>{t('serverSettings.baseUrlLabel')}</Text>
          <TextInput
            style={[styles.input, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
            value={baseUrl}
            onChangeText={setBaseUrl}
            placeholder="https://api.example.com"
            placeholderTextColor={palette.neutral500}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Text style={[styles.hint, { color: colors.gold }, { color: colors.gold }]}>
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

const createStyles = (colors: any) => StyleSheet.create({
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
    borderBottomColor: GOLD_DIVIDER,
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
    color: colors.text,
  },
  resetButton: {
    padding: 8,
  },
  content: {
    padding: 24,
  },
  infoCard: {
    backgroundColor: palette.neutral100,
    padding: 16,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
    gap: 16,
    borderWidth: 1,
    borderColor: palette.brand100,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 6,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: colors.gold,
    lineHeight: 18,
  },
  formGroup: {
    marginBottom: 32,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.gold,
    marginBottom: 8,
    marginLeft: 4,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    borderRadius: 6,
    paddingHorizontal: 16,
    height: 56,
    fontSize: 15,
    color: colors.text,
    fontWeight: '500',
  },
  hint: {
    fontSize: 12,
    color: colors.gold,
    marginTop: 8,
    marginLeft: 4,
    lineHeight: 16,
  },
  saveButton: {
    backgroundColor: palette.brand600,
    height: 56,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: palette.brand600,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  saveButtonText: {
    color: TEXT_ON_PRIMARY,
    fontSize: 16,
    fontWeight: '700',
  },
});
