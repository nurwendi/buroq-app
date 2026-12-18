import { useSafeAreaInsets } from 'react-native-safe-area-context';
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, Platform, Linking, ActivityIndicator } from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { ArrowLeft, Heart, Sparkles, Download, CheckCircle2, Users, Receipt, MessageCircle } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import CyberGlowBackground from '../components/CyberGlowBackground';
import apiClient from '../api/client';
import { getAppVersion, getDeviceLabel } from '../utils/appInfo';
import { palette, alpha, GOLD_BORDER, GOLD_DIVIDER, TEXT_ON_PRIMARY } from '../theme/palette';

const APP = {
  id: 'manager',
  name: 'Buroq Manager',
  descKey: 'about.managerDesc',
  features: [
    { icon: Users, color: palette.brand600, title: 'about.mgrFeat1Title', desc: 'about.mgrFeat1Desc' },
    { icon: Receipt, color: palette.success600, title: 'about.mgrFeat2Title', desc: 'about.mgrFeat2Desc' },
    { icon: MessageCircle, color: palette.warning600, title: 'about.mgrFeat3Title', desc: 'about.mgrFeat3Desc' },
  ],
};

type ServerInfo = { version: string; versionCode: number; downloadUrl?: string; releaseNotes?: string; notes?: string[] };

export default function AboutScreen() {
  const insets = useSafeAreaInsets(); // jarak aman dari status bar Android
  const navigation = useNavigation<any>();
  const { isDark, colors } = useTheme();
  const { t } = useLanguage();
  const app = getAppVersion();
  const [server, setServer] = useState<ServerInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get<ServerInfo>(`/api/app-version?appId=${APP.id}`)
      .then((r) => setServer(r.data))
      .catch(() => setServer(null))
      .finally(() => setLoading(false));
  }, []);

  const card = { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: GOLD_BORDER };
  const muted = colors.textSecondary;
  const hasUpdate = !!server && server.versionCode > app.buildNumber;
  const notes: string[] = server?.notes?.length
    ? server.notes
    : (server?.releaseNotes || '').split(/(?<=\.)\s+|,\s(?=[a-z])/).map((s) => s.trim()).filter(Boolean);
  const serverHost = String(apiClient.defaults.baseURL || '').replace(/^https?:\/\//, '').replace(/\/$/, '') || '-';

  return (
    <CyberGlowBackground style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }, card]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={[styles.backButton, card]} accessibilityLabel="Kembali">
          <ArrowLeft size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('about.title')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={[styles.logoBox, card]}>
            <Image source={require('../../assets/icon.png')} style={styles.logo} resizeMode="contain" />
          </View>
          <Text style={[styles.appName, { color: colors.text }]}>{APP.name}</Text>
          <View style={[styles.versionChip, { backgroundColor: alpha(palette.brand500, isDark ? 0.2 : 0.1) }]}>
            <Text style={[styles.versionText, { color: colors.gold }]}>{app.label}</Text>
          </View>
          {!loading && server && (
            hasUpdate ? (
              <TouchableOpacity
                style={[styles.updateBtn, { backgroundColor: palette.brand600 }]}
                onPress={() => server.downloadUrl && Linking.openURL(server.downloadUrl)}
                activeOpacity={0.85}
              >
                <Download size={16} color="#fff" />
                <Text style={styles.updateBtnText}>{t('about.updateNow')} v{server.version}</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.upToDate}>
                <CheckCircle2 size={15} color={palette.success600} />
                <Text style={[styles.upToDateText, { color: palette.success600 }]}>{t('about.upToDate')}</Text>
              </View>
            )
          )}
        </View>

        <Text style={[styles.sectionTitle, { color: muted }]}>{t('about.missionTitle')}</Text>
        <View style={[styles.card, card]}>
          <Text style={[styles.body, { color: colors.text }]}>{t(APP.descKey)}</Text>
        </View>

        <View style={styles.features}>
          {APP.features.map((f) => {
            const Icon = f.icon;
            return (
              <View key={f.title} style={[styles.featureItem, card]}>
                <View style={[styles.featureIcon, { backgroundColor: alpha(f.color, isDark ? 0.22 : 0.12) }]}>
                  <Icon size={20} color={f.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.featureTitle, { color: colors.text }]}>{t(f.title)}</Text>
                  <Text style={[styles.featureDesc, { color: muted }]}>{t(f.desc)}</Text>
                </View>
              </View>
            );
          })}
        </View>

        <Text style={[styles.sectionTitle, { color: muted }]}>
          {hasUpdate ? `${t('about.updateAvailable')} — v${server?.version}` : `${t('about.whatsNewTitle')} — v${app.version}`}
        </Text>
        <View style={[styles.card, card]}>
          {loading ? (
            <ActivityIndicator color={colors.gold} />
          ) : notes.length ? (
            notes.map((n, i) => (
              <View key={i} style={styles.noteRow}>
                <Sparkles size={14} color={colors.gold} style={{ marginTop: 3 }} />
                <Text style={[styles.noteText, { color: colors.text }]}>{n.replace(/\.$/, '')}</Text>
              </View>
            ))
          ) : (
            <Text style={[styles.body, { color: muted }]}>{t('about.noNotes')}</Text>
          )}
        </View>

        <Text style={[styles.sectionTitle, { color: muted }]}>{t('about.infoTitle')}</Text>
        <View style={[styles.card, card, { paddingVertical: 4 }]}>
          {[
            [t('about.version'), app.label],
            [t('about.server'), serverHost],
            [t('about.device'), getDeviceLabel()],
            [t('about.developer'), 'PT. Buroq Sarana Informatika'],
          ].map(([k, v], i, arr) => (
            <View key={k} style={[styles.infoRow, i < arr.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: GOLD_DIVIDER }]}>
              <Text style={[styles.infoKey, { color: muted }]}>{k}</Text>
              <Text style={[styles.infoVal, { color: colors.text }]} numberOfLines={1}>{v}</Text>
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <View style={styles.madeWith}>
            <Text style={[styles.madeWithText, { color: muted }]}>{t('about.madeWith')}</Text>
            <Heart size={13} color={palette.danger500} fill={palette.danger500} />
            <Text style={[styles.madeWithText, { color: muted }]}>{t('about.inIndonesia')}</Text>
          </View>
          <Text style={[styles.copyright, { color: muted }]}>© {new Date().getFullYear()} PT. Buroq Sarana Informatika</Text>
        </View>
      </ScrollView>
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1,
    paddingTop: Platform.OS === 'android' ? 40 : 12,
  },
  backButton: { padding: 8, borderRadius: 6, borderWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  content: { padding: 20, paddingBottom: 40 },
  hero: { alignItems: 'center', marginTop: 12, marginBottom: 28 },
  logoBox: { width: 92, height: 92, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  logo: { width: 64, height: 64 },
  appName: { fontSize: 22, fontWeight: '800' },
  versionChip: { marginTop: 8, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
  versionText: { fontSize: 13, fontWeight: '700' },
  updateBtn: { marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 6 },
  updateBtnText: { color: TEXT_ON_PRIMARY, fontWeight: '700', fontSize: 14 },
  upToDate: { marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 6 },
  upToDateText: { fontSize: 13, fontWeight: '600' },
  sectionTitle: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 8, marginTop: 4 },
  card: { borderWidth: 1, borderRadius: 8, padding: 16, marginBottom: 20 },
  body: { fontSize: 14, lineHeight: 21 },
  features: { gap: 10, marginBottom: 20 },
  featureItem: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderRadius: 8, padding: 14 },
  featureIcon: { width: 42, height: 42, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  featureTitle: { fontSize: 15, fontWeight: '700' },
  featureDesc: { fontSize: 13, lineHeight: 18, marginTop: 2 },
  noteRow: { flexDirection: 'row', gap: 10, paddingVertical: 5 },
  noteText: { flex: 1, fontSize: 14, lineHeight: 20 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, gap: 12 },
  infoKey: { fontSize: 14 },
  infoVal: { fontSize: 14, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  footer: { alignItems: 'center', marginTop: 4 },
  madeWith: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 6 },
  madeWithText: { fontSize: 13 },
  copyright: { fontSize: 12 },
});
