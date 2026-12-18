import React from 'react';
import { View, Text, StyleSheet, Linking, Share } from 'react-native';
import { Smartphone, Download, Share2 } from 'lucide-react-native';
import TouchableOpacity from './TouchableScale';
import apiClient from '../api/client';
import { useTheme } from '../context/ThemeContext';
import { palette, alpha, GOLD_BORDER } from '../theme/palette';

/** Banner "Aplikasi Android Buroq" (sama dengan dashboard web): unduh / bagikan APK Manager & Portal pelanggan. */
export default function AppDownloadBanner() {
  const { isDark, colors } = useTheme();
  const base = String(apiClient.defaults.baseURL || '').replace(/\/+$/, '');
  const apps = [
    { label: 'Manager APK', file: 'billing-app.apk', desc: 'Untuk admin & teknisi' },
    { label: 'Portal Pelanggan APK', file: 'portal-app.apk', desc: 'Untuk pelanggan' },
  ];
  return (
    <View style={[s.card, { backgroundColor: isDark ? alpha(palette.brand500, 0.1) : palette.brand50, borderColor: GOLD_BORDER }]}>
      <View style={s.head}>
        <View style={[s.icon, { backgroundColor: palette.brand600 }]}>
          <Smartphone size={20} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.title, { color: colors.text }]}>Aplikasi Android Buroq</Text>
          <Text style={[s.desc, { color: colors.textSecondary }]}>Unduh APK terbaru untuk pengelola (Manager) maupun pelanggan (Portal).</Text>
        </View>
      </View>
      {apps.map((a) => {
        const url = `${base}/${a.file}`;
        return (
          <View key={a.file} style={[s.row, { borderTopColor: GOLD_BORDER }]}>
            <View style={{ flex: 1 }}>
              <Text style={[s.appName, { color: colors.text }]}>{a.label}</Text>
              <Text style={[s.desc, { color: colors.textSecondary }]}>{a.desc}</Text>
            </View>
            <TouchableOpacity onPress={() => Share.share({ message: `Unduh ${a.label}: ${url}` }).catch(() => {})} style={[s.btn, { borderColor: GOLD_BORDER }]}>
              <Share2 size={15} color={colors.gold} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => Linking.openURL(url).catch(() => {})} style={[s.btn, { backgroundColor: palette.brand600, borderColor: palette.brand600 }]}>
              <Download size={15} color="#fff" />
            </TouchableOpacity>
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 8, padding: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 },
  icon: { width: 40, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 14, fontWeight: '800' },
  desc: { fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10, marginTop: 10 },
  appName: { fontSize: 13, fontWeight: '700' },
  btn: { width: 38, height: 38, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
