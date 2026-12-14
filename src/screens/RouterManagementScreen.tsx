import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Server, ArrowLeft, RefreshCw, Cpu, Clock, Wifi, WifiOff } from 'lucide-react-native';
import apiClient from '../api/client';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import CyberGlowBackground from '../components/CyberGlowBackground';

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
    const accent = isOnline ? '#10b981' : '#ef4444';

    return (
      <View
        style={[
          styles.card,
          {
            backgroundColor: isDark ? 'rgba(16, 20, 38, 0.72)' : '#ffffff',
            borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0',
          },
        ]}
      >
        <View style={styles.cardTop}>
          <View style={[styles.iconBox, { backgroundColor: `${accent}20` }]}>
            <Server size={22} color={accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: colors.text }]}>{item.name || t('routers.mikrotikRouter')}</Text>
            <Text style={[styles.host, { color: isDark ? '#94a3b8' : '#64748b' }]}>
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
          <View style={[styles.metaRow, { borderTopColor: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9' }]}>
            <View style={styles.metaItem}>
              <Cpu size={14} color="#3b82f6" />
              <Text style={[styles.metaText, { color: isDark ? '#cbd5e1' : '#475569' }]}>
                CPU: {item.cpuLoad ?? item.cpu ?? '-'}%
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Clock size={14} color="#8b5cf6" />
              <Text style={[styles.metaText, { color: isDark ? '#cbd5e1' : '#475569' }]}>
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
        <View style={[styles.header, { borderBottomColor: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0' }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <ArrowLeft size={22} color={isDark ? '#ffffff' : '#0f172a'} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>{t('routers.managementTitle')}</Text>
          <TouchableOpacity onPress={fetchRouters} style={styles.refreshBtn}>
            <RefreshCw size={18} color="#3b82f6" />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#3b82f6" />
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
                <Text style={{ color: isDark ? '#94a3b8' : '#64748b', marginTop: 40 }}>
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
  refreshBtn: { padding: 8, borderRadius: 10, backgroundColor: 'rgba(59,130,246,0.12)' },
  list: { padding: 14, gap: 12 },
  card: { borderRadius: 16, padding: 14, borderWidth: 1 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, fontWeight: '700' },
  host: { fontSize: 12, marginTop: 2 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, paddingTop: 10, borderTopWidth: 1 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 12, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
