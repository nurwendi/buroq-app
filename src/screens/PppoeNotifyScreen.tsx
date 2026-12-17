import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  RefreshControl,
  Animated,
  Easing,
} from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Wifi, WifiOff, Search, RefreshCw, AlertTriangle, ChevronRight, X } from 'lucide-react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import CyberGlowBackground from '../components/CyberGlowBackground';
import GradientHeader from '../components/GradientHeader';
import { CustomerListSkeleton } from '../components/SkeletonLoader';
import AnimatedPressable from '../components/AnimatedPressable';

import { palette, alpha } from '../theme/palette';
function extractUsernameFromNotify(item: any): string | null {
  const title = String(item?.title || '');
  const body = String(item?.body || '');
  const titleMatch = title.match(/(?:connected|disconnected)\s*:\s*([^\s\n]+)/i);
  if (titleMatch?.[1]) return titleMatch[1].trim();
  const bodyMatch = body.match(/user\s*:\s*([^\s\n]+)/i);
  if (bodyMatch?.[1]) return bodyMatch[1].trim();
  return null;
}

function AnimatedMonitorCard({ index, children }: { index: number; children: React.ReactNode }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: 1,
      delay: Math.min(index, 8) * 35,
      speed: 20,
      bounciness: 6,
      useNativeDriver: true,
    }).start();
  }, [anim, index]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 0],
  });

  return (
    <Animated.View style={{ opacity: anim, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
}

export default function PppoeNotifyScreen() {
  const { isDark, colors } = useTheme();
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'up' | 'down'>('all');
  const [search, setSearch] = useState('');
  const [activeHighlightId, setActiveHighlightId] = useState<string>('');
  const spinAnim = useRef(new Animated.Value(0)).current;

  const triggerSpin = useCallback(() => {
    spinAnim.setValue(0);
    Animated.timing(spinAnim, {
      toValue: 1,
      duration: 550,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [spinAnim]);

  const spinInterpolate = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const fetchHistory = useCallback(async () => {
    try {
      const owner = (user?.username || '').toLowerCase();
      const res = await apiClient.get(`/api/webhooks/ppp-notify?owner=${encodeURIComponent(owner)}&since=0`);
      const list = (res.data?.notifications || []).slice().reverse();
      setItems(list);
      return list;
    } catch {
      return [];
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.username]);

  useFocusEffect(
    useCallback(() => {
      fetchHistory();
    }, [fetchHistory])
  );

  useEffect(() => {
    const hId = route.params?.highlightId;
    const hTitle = route.params?.highlightTitle;
    const ts = route.params?.ts;
    if (!hId && !hTitle && !ts) return;

    setFilter('all');
    setSearch('');
    (async () => {
      const list = await fetchHistory();
      if (hId) {
        setActiveHighlightId(String(hId));
      } else if (hTitle && list.length > 0) {
        const matched = list.find((it: any) => it.title === hTitle) || list[0];
        if (matched?.id) setActiveHighlightId(String(matched.id));
      } else if (list[0]?.id) {
        setActiveHighlightId(String(list[0].id));
      }
    })();
  }, [route.params?.ts, route.params?.highlightId, route.params?.highlightTitle, fetchHistory]);

  const handleOpenUserDetail = async (username: string) => {
    try {
      const res = await apiClient.get('/api/customers?lite=true');
      const raw = res.data;
      const list = Array.isArray(raw) ? raw : Object.values(raw || {});
      const found = list.find(
        (c: any) => String(c?.username || '').toLowerCase() === username.toLowerCase()
      );
      if (found) {
        navigation.navigate('CustomerDetail', { customer: found });
        return;
      }
    } catch {
      // fallback to CustomerList
    }
    navigation.navigate('CustomerList');
  };

  const filtered = items.filter((item) => {
    const text = `${item.title || ''} ${item.body || ''}`.toLowerCase();
    const isDown = /disconnect|terputus|❌|🔴/i.test(item.title || '');
    if (filter === 'up' && isDown) return false;
    if (filter === 'down' && !isDown) return false;
    if (search.trim() && !text.includes(search.trim().toLowerCase())) return false;
    return true;
  });

  const renderItem = ({ item, index }: { item: any; index: number }) => {
    const isBatch = /bersamaan|⚠️/i.test(item.title || '');
    const isDown = !isBatch && /disconnect|terputus|❌|🔴/i.test(item.title || '');
    const accent = isBatch ? palette.warning500 : isDown ? palette.danger500 : palette.success500;
    const isHighlighted = activeHighlightId && String(item.id) === String(activeHighlightId);
    const extractedUser = !isBatch ? extractUsernameFromNotify(item) : null;

    return (
      <AnimatedMonitorCard index={index}>
      <AnimatedPressable
        scaleTo={extractedUser ? 0.97 : 1}
        disabled={!extractedUser}
        onPress={() => {
          if (extractedUser) handleOpenUserDetail(extractedUser);
        }}
        style={[
          styles.card,
          {
            backgroundColor: isHighlighted
              ? (isDark ? alpha(palette.brand500, 0.18) : palette.neutral100)
              : (isDark ? alpha(palette.neutral900, 0.72) : '#ffffff'),
            borderColor: isHighlighted
              ? palette.brand500
              : (isDark ? 'rgba(255,255,255,0.1)' : palette.neutral200),
            borderWidth: isHighlighted ? 1.5 : 1,
            borderLeftWidth: 4,
            borderLeftColor: accent,
          },
        ]}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.badge, { backgroundColor: `${accent}20` }]}>
            {isBatch ? (
              <AlertTriangle size={14} color={accent} />
            ) : isDown ? (
              <WifiOff size={14} color={accent} />
            ) : (
              <Wifi size={14} color={accent} />
            )}
            <Text style={[styles.badgeText, { color: accent }]}>
              {isBatch ? t('monitor.batchSummary') : isDown ? t('monitor.disconnected') : t('monitor.connected')}
            </Text>
          </View>
          <Text style={[styles.timeText, { color: isDark ? palette.brand400 : palette.brand600 }]}>
            {new Date(item.ts).toLocaleTimeString(language === 'en' ? 'en-US' : 'id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </Text>
        </View>
        <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
        {!!item.body && (
          <Text style={[styles.body, { color: isDark ? palette.neutral300 : palette.brand700 }]}>{item.body}</Text>
        )}
        {!!extractedUser && (
          <View style={[styles.userLinkRow, { borderTopColor: isDark ? 'rgba(201, 162, 74, 0.22)' : 'rgba(201, 162, 74, 0.22)' }]}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
              {t('monitor.viewCustomerDetail')} ({extractedUser})
            </Text>
            <ChevronRight size={14} color={colors.primary} />
          </View>
        )}
      </AnimatedPressable>
      </AnimatedMonitorCard>
    );
  };

  return (
    <CyberGlowBackground style={styles.container}>
      <GradientHeader
        title={t('monitor.title')}
        onBackPress={navigation.canGoBack() ? () => navigation.goBack() : undefined}
        rightElement={
          <AnimatedPressable
            onPress={() => {
              triggerSpin();
              fetchHistory();
            }}
            style={styles.refreshBtn}
          >
            <Animated.View style={{ transform: [{ rotate: spinInterpolate }] }}>
              <RefreshCw size={18} color={palette.brand500} />
            </Animated.View>
          </AnimatedPressable>
        }
      />

      <View style={styles.controls}>
          <View
            style={[
              styles.searchBar,
              {
                backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff',
                borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)',
              },
            ]}
          >
            <Search size={16} color={palette.brand500} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={t('monitor.searchPlaceholder')}
              placeholderTextColor={palette.neutral500}
              style={[styles.searchInput, { color: colors.text }]}
            />
            {search.length > 0 && (
              <AnimatedPressable onPress={() => setSearch('')} style={{ padding: 4 }}>
                <X size={15} color={palette.brand500} />
              </AnimatedPressable>
            )}
          </View>

          <View style={styles.filterRow}>
            {[
              { key: 'all', label: t('monitor.all'), color: palette.brand600 },
              { key: 'up', label: t('monitor.connected'), color: palette.success500 },
              { key: 'down', label: t('monitor.disconnected'), color: palette.danger500 },
            ].map((f) => {
              const active = filter === f.key;
              return (
                <TouchableOpacity
                  key={f.key}
                  onPress={() => setFilter(f.key as any)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? f.color : (isDark ? 'rgba(255,255,255,0.08)' : '#ffffff'),
                      borderColor: active ? f.color : (isDark ? 'rgba(201, 162, 74, 0.35)' : 'rgba(201, 162, 74, 0.35)'),
                    },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#fff' : colors.text }}>
                    {f.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {loading ? (
          <CustomerListSkeleton count={4} />
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchHistory(); }} />
            }
            ListEmptyComponent={
              <View style={styles.center}>
                <Text style={{ color: isDark ? palette.brand400 : palette.brand600, marginTop: 40 }}>
                  {t('monitor.empty')}
                </Text>
              </View>
            }
          />
        )}
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  refreshBtn: { padding: 8, borderRadius: 6, backgroundColor: alpha(palette.brand500, 0.12) },
  controls: { padding: 12, gap: 10 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    height: 42,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13 },
  filterRow: { flexDirection: 'row', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  list: { paddingHorizontal: 12, paddingBottom: 24, gap: 10 },
  card: { borderRadius: 6, padding: 14, borderWidth: 1 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  timeText: { fontSize: 12, fontWeight: '600' },
  title: { fontSize: 14, fontWeight: '700', marginBottom: 4 },
  body: { fontSize: 12, lineHeight: 18 },
  userLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
