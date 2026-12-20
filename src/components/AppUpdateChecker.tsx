import React, { useMemo, useEffect, useState } from 'react';
import Modal from './SafeModal';
import { View, Text, StyleSheet, Linking, ActivityIndicator, Platform } from 'react-native';
import TouchableOpacity from './TouchableScale';
import * as Application from 'expo-application';
import { Download, Sparkles, X } from 'lucide-react-native';
import apiClient from '../api/client';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

import { palette, GOLD_BORDER, TEXT_ON_PRIMARY } from '../theme/palette';
interface UpdateInfo {
  appId: string;
  appName: string;
  version: string;
  versionCode: number;
  downloadUrl: string;
  fileName: string;
  releaseNotes: string;
  forceUpdate?: boolean;
}

export const AppUpdateChecker: React.FC<{ appId?: string }> = ({ appId = 'manager' }) => {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { t } = useLanguage();
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    // Hanya periksa pembaruan di platform Android
    if (Platform.OS !== 'android') return;

    let isMounted = true;

    const checkForUpdate = async () => {
      try {
        const currentVersionCode = parseInt(
          String(Application.nativeBuildVersion || '1'),
          10
        );

        const res = await apiClient.get<UpdateInfo>(`/api/app-version?appId=${appId}`);
        if (!isMounted || !res.data) return;

        const serverInfo = res.data;
        if (serverInfo.versionCode > currentVersionCode) {
          setUpdateInfo(serverInfo);
          setModalVisible(true);
        }
      } catch (err) {
        // Abaikan jika offline / server belum siap
      }
    };

    // Cek sesaat setelah app terbuka
    const timer = setTimeout(checkForUpdate, 2000);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [appId]);

  const handleDownloadAndInstall = async () => {
    if (!updateInfo?.downloadUrl) return;
    try {
      setDownloading(true);
      await Linking.openURL(updateInfo.downloadUrl);
    } catch (e) {
      console.warn('Gagal membuka URL update:', e);
    } finally {
      setDownloading(false);
      if (!updateInfo?.forceUpdate) {
        setModalVisible(false);
      }
    }
  };

  if (!modalVisible || !updateInfo) return null;

  return (
    <Modal
      transparent
      animationType="fade"
      visible={modalVisible}
      onRequestClose={() => {
        if (!updateInfo.forceUpdate) setModalVisible(false);
      }}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
          {/* Header Icon */}
          <View style={[styles.iconCircle, { backgroundColor: colors.subtle }]}>
            <Sparkles size={32} color={colors.gold} />
          </View>

          {/* Close button jika bukan force update */}
          {!updateInfo.forceUpdate && (
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => setModalVisible(false)}
            >
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}

          <Text style={[styles.title, { color: colors.text }, { color: colors.text }]}>{t('updater.title')}</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }, { color: colors.textSecondary }]}>
            {t('updater.subtitlePrefix')}<Text style={[styles.boldVersion, { color: colors.gold }, { color: colors.gold }]}>v{updateInfo.version}</Text>{t('updater.subtitleMid')}{updateInfo.appName}.
          </Text>

          {/* Release Notes */}
          <View style={[styles.notesBox, { backgroundColor: colors.subtle, borderColor: colors.border }]}>
            <Text style={[styles.notesLabel, { color: colors.textSecondary }, { color: colors.text }]}>{t('updater.whatsNew')}</Text>
            <Text style={[styles.notesText, { color: colors.textSecondary }, { color: colors.textSecondary }]}>{updateInfo.releaseNotes}</Text>
          </View>

          {/* Action Button */}
          <TouchableOpacity
            style={styles.updateButton}
            onPress={handleDownloadAndInstall}
            disabled={downloading}
          >
            {downloading ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <>
                <Download size={20} color="#ffffff" style={{ marginRight: 8 }} />
                <Text style={styles.updateButtonText}>{t('updater.installNow')}</Text>
              </>
            )}
          </TouchableOpacity>

          {!updateInfo.forceUpdate && (
            <TouchableOpacity
              style={styles.laterButton}
              onPress={() => setModalVisible(false)}
            >
              <Text style={[styles.laterButtonText, { color: colors.textMuted }, { color: colors.textSecondary }]}>{t('updater.later')}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
};

const createStyles = (colors: any) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 28,
    padding: 24,
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
    position: 'relative',
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 8,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: palette.neutral100,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 6,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 18,
  },
  boldVersion: {
    fontWeight: '700',
    color: colors.gold,
  },
  notesBox: {
    backgroundColor: palette.neutral50,
    borderRadius: 8,
    padding: 14,
    width: '100%',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
  },
  notesLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 4,
  },
  notesText: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  updateButton: {
    flexDirection: 'row',
    backgroundColor: palette.brand700,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 8,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: palette.brand700,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 4,
  },
  updateButtonText: {
    color: TEXT_ON_PRIMARY,
    fontSize: 15,
    fontWeight: '700',
  },
  laterButton: {
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  laterButtonText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
});
