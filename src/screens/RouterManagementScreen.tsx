import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Server, ArrowLeft, RefreshCw, Cpu, Clock, Wifi, WifiOff } from 'lucide-react-native';
import apiClient from '../api/client';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import CyberGlowBackground from '../components/CyberGlowBackground';

import { palette, alpha } from '../theme/palette';
export default function RouterManagementScreen({ navigation }: any) {
  const { isDark, colors } = useTheme();
  const { t } = useLanguage();
  const [routers, setRouters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchRouters = async () => {
    try {
      const res = await apiClient.get('/api/settings');
      const conns = Array.isArray(res.data?.connections) ? res.data.connections : [];
      const enriched = await Promise.all(
        conns.map(async (conn: any) => {
          try {
            const st = await apiClient.get(`/api/routers/status?id=${encodeURIComponent(conn.id)}`);
            return { ...conn, online: Boolean(st.data?.success), ...st.data };
          } catch {
            return { ...conn, online: false };
          }
        })
      );
      setRouters(enriched);
    } catch (e) {
      setRouters([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRouters();
  }, []);

  const renderItem = ({ item }: { item: any }) => {
    const isOnline = Boolean(item.online || item.connected || item.status === 'online');
    const accent = isOnline ? palette.success500 : palette.danger500;

    return (
      <View
        style={[
          styles.card,
          {
            backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff',
            borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)',
          },
        ]}
      >
        <View style={styles.cardTop}>
          <View style={[styles.iconBox, { backgroundColor: `${accent}20` }]}>
            <Server size={22} color={accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: colors.text }]}>{item.name || t('routers.mikrotikRouter')}</Text>
            <Text style={[styles.host, { color: isDark ? palette.brand400 : palette.brand600 }]}>
              {item.host || item.ip || '-'}{item.port ? `:${item.port}` : ''}
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: `${accent}20` }]}>
            {isOnline ? <Wifi size={13} color={accent} /> : <WifiOff size={13} color={accent} />}
            <Text style={[styles.badgeText, { color: accent }]}>
              {isOnline ? t('users.online') : t('users.offline')}
            </Text>
          </View>
        </View>

        {isOnline && (
          <View style={[styles.metaRow, { borderTopColor: isDark ? 'rgba(201, 162, 74, 0.22)' : 'rgba(201, 162, 74, 0.22)' }]}>
            <View style={styles.metaItem}>
              <Cpu size={14} color={palette.brand500} />
              <Text style={[styles.metaText, { color: isDark ? palette.neutral300 : palette.brand700 }]}>
                CPU: {item.cpuLoad ?? item.cpu ?? '-'}%
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Clock size={14} color={palette.brand500} />
              <Text style={[styles.metaText, { color: isDark ? palette.neutral300 : palette.brand700 }]}>
                {item.uptime || '-'}
              </Text>
            </View>
          </View>
        )}
      </View>
    );
  };

  return (
    <CyberGlowBackground style={styles.container}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={[styles.header, { borderBottomColor: isDark ? 'rgba(201, 162, 74, 0.22)' : 'rgba(201, 162, 74, 0.22)' }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <ArrowLeft size={22} color={isDark ? '#ffffff' : palette.neutral900} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{t('routers.managementTitle')}</Text>
          <TouchableOpacity onPress={fetchRouters} style={styles.refreshBtn}>
            <RefreshCw size={18} color={palette.brand500} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={palette.brand500} />
          </View>
        ) : (
          <FlatList
            data={routers}
            keyExtractor={(item, idx) => String(item.id || item.name || idx)}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchRouters(); }} />
            }
            ListEmptyComponent={
              <View style={styles.center}>
                <Text style={{ color: isDark ? palette.brand400 : palette.brand600, marginTop: 40 }}>
                  {t('routers.empty')}
                </Text>
              </View>
            }
          />
        )}
      </SafeAreaView>
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4, marginRight: 10 },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: '800' },
  refreshBtn: { padding: 8, borderRadius: 6, backgroundColor: alpha(palette.brand500, 0.12) },
  list: { padding: 14, gap: 12 },
  card: { borderRadius: 8, padding: 14, borderWidth: 1 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 44, height: 44, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, fontWeight: '700' },
  host: { fontSize: 12, marginTop: 2 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, paddingTop: 10, borderTopWidth: 1 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 12, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
