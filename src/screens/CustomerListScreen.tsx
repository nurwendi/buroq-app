import BottomSearchDock from '../components/BottomSearchDock';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Platform,
  ScrollView,
  StatusBar,
  InteractionManager,
  Animated,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Search, Users, Plus, X, RotateCcw, ArrowUpDown } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { customerService } from '../services/customerService';
import { pppoeService } from '../services/pppoeService';
import apiClient from '../api/client';
import { Customer } from '../api/models';
import CustomerItem from '../components/CustomerItem';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import GradientHeader from '../components/GradientHeader';
import CyberGlowBackground from '../components/CyberGlowBackground';
import NeonPill from '../components/NeonPill';
import AnimatedPressable from '../components/AnimatedPressable';
import { CustomerListSkeleton } from '../components/SkeletonLoader';

import { palette, alpha, GOLD_BORDER } from '../theme/palette';
const FILTER_TABS = ['all', 'online', 'offline', 'isolir', 'unpaid'] as const;
type FilterKey = (typeof FILTER_TABS)[number];
type SortKey = 'default' | 'name' | 'nominal';
const CUSTOMERS_CACHE_KEY = '@buroq_customers_cache_v1';

const TAB_GRADIENTS: Record<FilterKey, readonly [string, string]> = {
  all: [palette.brand500, palette.brand600],
  online: [palette.success500, palette.success600],
  offline: [palette.brand600, palette.brand700],
  isolir: [palette.danger500, palette.danger600],
  unpaid: [palette.warning500, palette.warning600],
};

const TAB_ACCENT_COLORS: Record<FilterKey, string> = {
  all: palette.brand500,
  online: palette.success500,
  offline: palette.brand600,
  isolir: palette.danger500,
  unpaid: palette.warning500,
};

function normalizeFilterParam(raw: any): FilterKey {
  if (raw === 'online' || raw === 'offline' || raw === 'isolir' || raw === 'unpaid' || raw === 'all') {
    return raw;
  }
  return 'all';
}

export default function CustomerListScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  // Tombol tambah tidak menumpuk tombol Back/Home Android (di tab, dock sudah memberi jarak)
  const fabBottomInset = React.useContext(BottomTabBarHeightContext) !== undefined ? 0 : insets.bottom;
  const { t } = useLanguage();
  const { colors, isDark } = useTheme();
  const { width: screenWidth } = useWindowDimensions();

  const initialTab = normalizeFilterParam(route?.params?.filter || route?.params?.initialFilter);
  const initialIndex = FILTER_TABS.indexOf(initialTab);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('default');
  const [filterType, setFilterType] = useState<FilterKey>(initialTab);
  const [visitedTabs, setVisitedTabs] = useState<Record<FilterKey, boolean>>(() => ({
    all: true,
    online: initialIndex >= 0,
    offline: initialIndex >= 1,
    isolir: initialIndex >= 2,
    unpaid: initialIndex >= 3,
  }));
  const [counts, setCounts] = useState({ all: 0, online: 0, offline: 0, isolir: 0, unpaid: 0 });

  const pagerRef = useRef<ScrollView | null>(null);
  const pillScrollRef = useRef<ScrollView | null>(null);
  const pillLayouts = useRef<Record<FilterKey, { x: number; width: number }>>({} as any);
  const scrollX = useRef(new Animated.Value(initialIndex * screenWidth)).current;
  const didInitialJump = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 150);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const scrollPillIntoView = useCallback(
    (tab: FilterKey) => {
      const layout = pillLayouts.current[tab];
      if (!layout || !pillScrollRef.current) return;
      const targetX = Math.max(0, layout.x - screenWidth / 2 + layout.width / 2);
      pillScrollRef.current.scrollTo({ x: targetX, animated: true });
    },
    [screenWidth]
  );

  const selectTab = useCallback(
    (tab: FilterKey, animated = true) => {
      const idx = FILTER_TABS.indexOf(tab);
      if (idx < 0) return;
      setFilterType(tab);
      setVisitedTabs((prev) => ({
        ...prev,
        [tab]: true,
        ...(FILTER_TABS[idx - 1] ? { [FILTER_TABS[idx - 1]]: true } : {}),
        ...(FILTER_TABS[idx + 1] ? { [FILTER_TABS[idx + 1]]: true } : {}),
      }));
      pagerRef.current?.scrollTo({ x: idx * screenWidth, animated });
      scrollPillIntoView(tab);
    },
    [screenWidth, scrollPillIntoView]
  );

  // Sync incoming navigation param changes (e.g. from Dashboard Online/Offline pills or deep link)
  useEffect(() => {
    const incoming = route?.params?.filter || route?.params?.initialFilter;
    if (!incoming) return;
    const target = normalizeFilterParam(incoming);
    selectTab(target, true);
  }, [route?.params?.filter, route?.params?.initialFilter, selectTab]);

  const fetchCustomers = useCallback(async () => {
    try {
      const activePromise = pppoeService.getActiveConnections().catch(() => []);
      const customersData = await customerService.getCustomers(true);
      const validList = (customersData || []).filter((c: any) => c && typeof c === 'object');

      let initAll = 0,
        initIsolir = 0;
      const initialData: Customer[] = validList.map((c: any) => {
        const isIsolir = !!(c.is_isolir || c.isIsolir);
        initAll++;
        if (isIsolir) initIsolir++;
        const pName = typeof c.profile === 'object' ? c.profile?.name || '-' : c.profile || '-';
        return {
          ...c,
          isOnline: false,
          isIsolir,
          profile: pName,
          profileName: pName,
          customer_id: c.customerId || c.customer_id || null,
          nominal: Number(c.unpaidAmount || 0) > 0 ? Number(c.unpaidAmount) : (Number(c.nominal || 0) > 0 ? Number(c.nominal) : null),
          unpaidCount: Number(c.unpaidCount || 0),
          _searchStr: `${c.name || ''} ${c.username || ''} ${c.customerId || ''} ${c.customer_id || ''} ${c.phone || ''}`.toLowerCase(),
        };
      });

      setCounts((prev) => ({
        all: initAll,
        online: prev.online,
        offline: Math.max(0, initAll - prev.online),
        isolir: initIsolir,
        unpaid: prev.unpaid,
      }));
      setCustomers(initialData);
      setLoading(false);

      const activeData = await activePromise;
      const activeMap = new Map(
        (activeData || []).map((conn: any) => [String(conn.name || '').toLowerCase(), conn])
      );

      let all = 0,
        online = 0,
        offline = 0,
        isolir = 0,
        unpaid = 0;
      const enrichedData: Customer[] = initialData.map((c: any) => {
        const active = c.username ? activeMap.get(String(c.username).toLowerCase()) : null;
        const isOnline = !!active;
        const isIsolir = !!c.isIsolir;
        const isUnpaid = Number(c.nominal || 0) > 0 || Number(c.unpaidCount || 0) > 0;

        all++;
        // Online/Offline = status koneksi (sama dengan dashboard & widget); Isolir = filter tambahan
        if (isIsolir) isolir++;
        if (isOnline) online++;
        else offline++;
        if (isUnpaid) unpaid++;

        const ipAddr = active?.address || active?.['remote-address'] || null;
        return {
          ...c,
          isOnline,
          ip: ipAddr,
          ipAddress: ipAddr,
          uptime: active?.uptime || null,
        };
      });

      setCounts({ all, online, offline, isolir, unpaid });
      // Total/Online/Offline mengikuti hitungan tunggal server (sama dengan dashboard, widget & web)
      apiClient
        .get('/api/dashboard/stats', { params: { only: 'status' } })
        .then(({ data }: any) => {
          if (data && typeof data.pppoeActive === 'number') {
            setCounts((prev) => ({ ...prev, all: data.totalCustomers ?? prev.all, online: data.pppoeActive, offline: data.pppoeOffline }));
          }
        })
        .catch(() => {});
      setCustomers(enrichedData);
      AsyncStorage.setItem(CUSTOMERS_CACHE_KEY, JSON.stringify(enrichedData)).catch(() => {});
    } catch (e) {
      console.error('Failed to fetch customers', e);
      try {
        const cached = await AsyncStorage.getItem(CUSTOMERS_CACHE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setCustomers(parsed);
          }
        }
      } catch {
        // ignore cache error
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const task = InteractionManager.runAfterInteractions(() => {
      fetchCustomers();
    });
    return () => task.cancel();
  }, [fetchCustomers]);

  // Daftar ditampilkan per halaman (50 pelanggan), sisanya dimuat saat di-scroll ke bawah
  const PAGE_SIZE = 50;
  const [pageLimit, setPageLimit] = useState(PAGE_SIZE);
  useEffect(() => { setPageLimit(PAGE_SIZE); }, [filterType, debouncedSearch, sortBy]);

  const listsByFilter = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    const all: Customer[] = [];
    const online: Customer[] = [];
    const offline: Customer[] = [];
    const isolir: Customer[] = [];
    const unpaid: Customer[] = [];

    for (let i = 0; i < customers.length; i++) {
      const c: any = customers[i];
      if (q !== '') {
        const matched = c._searchStr
          ? c._searchStr.includes(q)
          : (c.name && c.name.toLowerCase().includes(q)) ||
            (c.username && c.username.toLowerCase().includes(q));
        if (!matched) continue;
      }
      all.push(c);
      if (c.isIsolir) isolir.push(c);
      if (c.isOnline) online.push(c);
      else offline.push(c);
      if (Number(c.nominal || 0) > 0 || Number(c.unpaidCount || 0) > 0) {
        unpaid.push(c);
      }
    }

    if (sortBy === 'name') {
      const byName = (a: any, b: any) =>
        String(a?.name || a?.username || '').localeCompare(String(b?.name || b?.username || ''));
      all.sort(byName);
      online.sort(byName);
      offline.sort(byName);
      isolir.sort(byName);
      unpaid.sort(byName);
    } else if (sortBy === 'nominal') {
      const byNominal = (a: any, b: any) => Number(b?.nominal || 0) - Number(a?.nominal || 0);
      all.sort(byNominal);
      online.sort(byNominal);
      offline.sort(byNominal);
      isolir.sort(byNominal);
      unpaid.sort(byNominal);
    }

    return { all, online, offline, isolir, unpaid };
  }, [debouncedSearch, customers, sortBy]);

  const handlePagerMomentumEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = e.nativeEvent.contentOffset.x;
      const pageIndex = Math.max(
        0,
        Math.min(FILTER_TABS.length - 1, Math.round(offsetX / Math.max(1, screenWidth)))
      );
      const nextTab = FILTER_TABS[pageIndex];
      setFilterType((prev) => (prev === nextTab ? prev : nextTab));
      setVisitedTabs((prev) => ({
        ...prev,
        [nextTab]: true,
        ...(FILTER_TABS[pageIndex - 1] ? { [FILTER_TABS[pageIndex - 1]]: true } : {}),
        ...(FILTER_TABS[pageIndex + 1] ? { [FILTER_TABS[pageIndex + 1]]: true } : {}),
      }));
      scrollPillIntoView(nextTab);
    },
    [screenWidth, scrollPillIntoView]
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchCustomers();
  }, [fetchCustomers]);

  const handlePressCustomer = useCallback(
    (item: Customer) => {
      navigation.navigate('CustomerDetail', { customer: item });
    },
    [navigation]
  );

  const renderCustomerItem = useCallback(
    ({ item, index }: { item: Customer; index: number }) => (
      <CustomerItem customer={item} index={index} onPress={handlePressCustomer} />
    ),
    [handlePressCustomer]
  );

  const keyExtractor = useCallback(
    (item: Customer, index: number) => item?.username || `cust-${index}`,
    []
  );

  const trackWidth = Math.max(120, screenWidth - 32);
  const segmentWidth = trackWidth / FILTER_TABS.length;
  const indicatorTranslateX = scrollX.interpolate({
    inputRange: [0, Math.max(1, screenWidth * (FILTER_TABS.length - 1))],
    outputRange: [0, segmentWidth * (FILTER_TABS.length - 1)],
    extrapolate: 'clamp',
  });

  return (
    <CyberGlowBackground>
      <StatusBar
        barStyle={colors.statusBar}
        translucent
        backgroundColor="transparent"
      />

      <GradientHeader
        title={t('users.listTitle')}
        onBackPress={navigation.canGoBack() ? () => navigation.goBack() : undefined}
        rightElement={
          <AnimatedPressable
            onPress={() =>
              setSortBy((prev) =>
                prev === 'default' ? 'name' : prev === 'name' ? 'nominal' : 'default'
              )
            }
            style={[
              styles.sortBtn,
              {
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.surface,
                borderColor: sortBy !== 'default' ? palette.brand500 : (isDark ? GOLD_BORDER : colors.border),
              },
            ]}
          >
            <ArrowUpDown size={15} color={sortBy !== 'default' ? palette.brand500 : colors.text} />
            <Text style={{ fontSize: 12, fontWeight: '700', color: sortBy !== 'default' ? palette.brand500 : colors.text }}>
              {sortBy === 'name' ? 'A-Z' : sortBy === 'nominal' ? 'Rp' : 'Urut'}
            </Text>
          </AnimatedPressable>
        }
      />

      <View style={styles.topSection}>

        <View style={styles.filterContainer}>
          <ScrollView
            ref={pillScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScroll}
          >
            {FILTER_TABS.map((tab) => {
              const labelMap: Record<FilterKey, string> = {
                all: `${t('users.all')} (${counts.all})`,
                online: `${t('users.online')} (${counts.online})`,
                offline: `${t('users.offline')} (${counts.offline})`,
                isolir: `${t('users.isolir')} (${counts.isolir})`,
                unpaid: `${t('dashboard.unpaid')} (${counts.unpaid})`,
              };
              return (
                <View
                  key={tab}
                  onLayout={(ev) => {
                    pillLayouts.current[tab] = {
                      x: ev.nativeEvent.layout.x,
                      width: ev.nativeEvent.layout.width,
                    };
                  }}
                >
                  <NeonPill
                    label={labelMap[tab]}
                    active={filterType === tab}
                    onPress={() => selectTab(tab, true)}
                    gradientColors={TAB_GRADIENTS[tab]}
                  />
                </View>
              );
            })}
          </ScrollView>

          {/* Smooth real-time swipe progress bar */}
          <View
            style={[
              styles.progressTrack,
              {
                width: trackWidth,
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.07)' : alpha(palette.neutral900, 0.06),
              },
            ]}
          >
            <Animated.View
              style={[
                styles.progressThumb,
                {
                  width: segmentWidth,
                  backgroundColor: TAB_ACCENT_COLORS[filterType],
                  transform: [{ translateX: indicatorTranslateX }],
                },
              ]}
            />
          </View>
        </View>
      </View>

      {loading ? (
        <CustomerListSkeleton count={5} />
      ) : (
        <Animated.ScrollView
          ref={pagerRef as any}
          horizontal
          pagingEnabled
          scrollEnabled={false} // geser kiri/kanan dimatikan; pindah tab lewat tombol filter
          bounces={false}
           directionalLockEnabled
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          scrollEventThrottle={16}
          onLayout={() => {
            if (!didInitialJump.current && initialIndex > 0) {
              didInitialJump.current = true;
              pagerRef.current?.scrollTo({ x: initialIndex * screenWidth, animated: false });
            } else {
              didInitialJump.current = true;
            }
          }}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: true }
          )}
          onMomentumScrollEnd={handlePagerMomentumEnd}
          style={{ flex: 1 }}
        >
          {FILTER_TABS.map((tab) => {
            const pageData = listsByFilter[tab];
            const isReady = tab === filterType; // hanya tab aktif yang dirender (hemat memori & CPU)
            return (
              <View key={tab} style={{ width: screenWidth, flex: 1 }}>
                {isReady ? (
                  <FlatList
                    data={pageData.length > pageLimit ? pageData.slice(0, pageLimit) : pageData}
                    onEndReachedThreshold={0.6}
                    onEndReached={() => { if (pageData.length > pageLimit) setPageLimit((n) => n + PAGE_SIZE); }}
                    keyExtractor={keyExtractor}
                    renderItem={renderCustomerItem}
                    initialNumToRender={10}
                    maxToRenderPerBatch={10}
                    windowSize={5}
                    updateCellsBatchingPeriod={50}
                    removeClippedSubviews={Platform.OS === 'android'}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                      <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={colors.gold}
                      />
                    }
                    ListEmptyComponent={
                      <View style={styles.emptyContainer}>
                        <Users size={56} color={isDark ? palette.brand600 : colors.textSecondary} />
                        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                          {t('users.notFound')}
                        </Text>
                        {(searchQuery.length > 0 || filterType !== 'all') ? (
                          <AnimatedPressable
                            onPress={() => {
                              setSearchQuery('');
                              selectTab('all', true);
                            }}
                            style={[
                              styles.emptyActionBtn,
                              { backgroundColor: isDark ? alpha(palette.brand500, 0.18) : palette.neutral100, borderColor: isDark ? alpha(palette.brand500, 0.35) : palette.brand200 },
                            ]}
                          >
                            <RotateCcw size={14} color={colors.gold} />
                            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.gold }}>
                              Reset Filter
                            </Text>
                          </AnimatedPressable>
                        ) : (
                          <AnimatedPressable
                            onPress={onRefresh}
                            style={[
                              styles.emptyActionBtn,
                              { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : palette.neutral100, borderColor: GOLD_BORDER },
                            ]}
                          >
                            <RotateCcw size={14} color={colors.text} />
                            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.text }}>
                              Muat Ulang
                            </Text>
                          </AnimatedPressable>
                        )}
                      </View>
                    }
                  />
                ) : (
                  <View style={styles.center}>
                    <ActivityIndicator size="small" color={colors.gold} />
                  </View>
                )}
              </View>
            );
          })}
        </Animated.ScrollView>
      )}

      {/* Floating Add Button with Neon Gradient */}
      <AnimatedPressable
        style={[styles.fabWrapper, { bottom: 24 + 64 + fabBottomInset }]}
        scaleTo={0.92}
        onPress={() => navigation.navigate('CustomerForm', { mode: 'add' })}
      >
        <LinearGradient
          colors={[palette.brand500, palette.brand600]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.fab}
        >
          <Plus size={26} color="#ffffff" />
        </LinearGradient>
      </AnimatedPressable>
      {/* Pencarian di bawah: naik mengikuti keyboard */}
      <BottomSearchDock>
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.card,
              borderColor: isDark ? GOLD_BORDER : colors.border,
            },
          ]}
        >
          <Search size={18} color={colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder={t('users.searchPlaceholder')}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={isDark ? palette.brand600 : palette.brand600}
          />
          {searchQuery.length > 0 && (
            <AnimatedPressable
              onPress={() => setSearchQuery('')}
              style={styles.clearBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={16} color={colors.gold} />
            </AnimatedPressable>
          )}
        </View>
      </BottomSearchDock>
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  topSection: {
    paddingTop: 10,
  },
  searchContainer: {
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 14,
    height: 48,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    fontWeight: '600',
  },
  clearBtn: {
    padding: 4,
    marginLeft: 6,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
  },
  filterContainer: {
    marginBottom: 6,
  },
  filterScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 10,
    overflow: 'hidden',
  },
  progressThumb: {
    height: '100%',
    borderRadius: 2,
  },
  listContent: {
    padding: 16,
    paddingBottom: 90,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 70,
  },
  emptyText: {
    marginTop: 14,
    fontSize: 15,
    fontWeight: '700',
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 6,
    borderWidth: 1,
  },
  fabWrapper: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    borderRadius: 28,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: palette.brand600,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 8,
  },
});
