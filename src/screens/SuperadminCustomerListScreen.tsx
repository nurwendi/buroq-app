import BottomSearchDock from '../components/BottomSearchDock';
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  Platform,
  InteractionManager,
  ScrollView,
  Animated,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Search, Users } from 'lucide-react-native';
import { customerService } from '../services/customerService';
import { Customer } from '../api/models';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import GradientHeader from '../components/GradientHeader';
import { pppoeService } from '../services/pppoeService';
import CustomerItem from '../components/CustomerItem';
import CyberGlowBackground from '../components/CyberGlowBackground';
import NeonPill from '../components/NeonPill';

import { palette, alpha, GOLD_BORDER } from '../theme/palette';
const FILTER_TABS = ['all', 'online', 'offline', 'isolir'] as const;
type FilterKey = (typeof FILTER_TABS)[number];

const TAB_GRADIENTS: Record<FilterKey, readonly [string, string]> = {
  all: [palette.brand500, palette.brand600],
  online: [palette.success500, palette.success600],
  offline: [palette.brand600, palette.brand700],
  isolir: [palette.danger500, palette.danger600],
};

const TAB_ACCENT_COLORS: Record<FilterKey, string> = {
  all: palette.brand500,
  online: palette.success500,
  offline: palette.brand600,
  isolir: palette.danger500,
};

export default function SuperadminCustomerListScreen({ navigation }: any) {
  const { t } = useLanguage();
  const { colors, isDark } = useTheme();
  const { width: screenWidth } = useWindowDimensions();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterType, setFilterType] = useState<FilterKey>('all');
  const [visitedTabs, setVisitedTabs] = useState<Record<FilterKey, boolean>>({
    all: true,
    online: true,
    offline: false,
    isolir: false,
  });
  const [counts, setCounts] = useState({ all: 0, online: 0, offline: 0, isolir: 0 });

  const pagerRef = useRef<ScrollView | null>(null);
  const pillScrollRef = useRef<ScrollView | null>(null);
  const pillLayouts = useRef<Record<FilterKey, { x: number; width: number }>>({} as any);
  const scrollX = useRef(new Animated.Value(0)).current;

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
    (tab: FilterKey) => {
      const idx = FILTER_TABS.indexOf(tab);
      if (idx < 0) return;
      setFilterType(tab);
      setVisitedTabs((prev) => ({
        ...prev,
        [tab]: true,
        ...(FILTER_TABS[idx - 1] ? { [FILTER_TABS[idx - 1]]: true } : {}),
        ...(FILTER_TABS[idx + 1] ? { [FILTER_TABS[idx + 1]]: true } : {}),
      }));
      pagerRef.current?.scrollTo({ x: idx * screenWidth, animated: true });
      scrollPillIntoView(tab);
    },
    [screenWidth, scrollPillIntoView]
  );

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
          nominal: c.profile?.price || c.nominal || null,
          _searchStr: `${c.name || ''} ${c.username || ''} ${c.customerId || ''} ${c.phone || ''} ${c.owner?.fullName || ''} ${c.owner?.username || ''}`.toLowerCase(),
        };
      });

      setCounts((prev) => ({
        all: initAll,
        online: prev.online,
        offline: Math.max(0, initAll - initIsolir - prev.online),
        isolir: initIsolir,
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
        isolir = 0;
      const enrichedData: Customer[] = initialData.map((c: any) => {
        const active = c.username ? activeMap.get(String(c.username).toLowerCase()) : null;
        const isOnline = !!active;
        const isIsolir = !!c.isIsolir;
        all++;
        if (isIsolir) isolir++;
        else if (isOnline) online++;
        else offline++;
        const ipAddr = active?.address || active?.['remote-address'] || null;
        return {
          ...c,
          isOnline,
          ip: ipAddr,
          ipAddress: ipAddr,
          uptime: active?.uptime || null,
        };
      });

      setCounts({ all, online, offline, isolir });
      setCustomers(enrichedData);
    } catch (e) {
      console.error('Failed to fetch customers', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const task = InteractionManager.runAfterInteractions(() => {
      fetchCustomers();
    });
    return () => task.cancel();
  }, [fetchCustomers]);

  const listsByFilter = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    const all: Customer[] = [];
    const online: Customer[] = [];
    const offline: Customer[] = [];
    const isolir: Customer[] = [];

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
      else if (c.isOnline) online.push(c);
      else offline.push(c);
    }

    return { all, online, offline, isolir };
  }, [debouncedSearch, customers]);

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

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchCustomers();
    setRefreshing(false);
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
    (item: Customer, index: number) => item?.username || `super-customer-${index}`,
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
        title={t('dashboard.allCustomers') || 'Semua Pelanggan'}
        onBackPress={navigation.canGoBack() ? () => navigation.goBack() : undefined}
      />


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
                  onPress={() => selectTab(tab)}
                  gradientColors={TAB_GRADIENTS[tab]}
                />
              </View>
            );
          })}
        </ScrollView>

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

      {loading ? (
        <View style={styles.loadingWrapper}>
          <ActivityIndicator size="large" color={colors.gold} />
        </View>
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
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: true }
          )}
          onMomentumScrollEnd={handlePagerMomentumEnd}
          style={{ flex: 1 }}
        >
          {FILTER_TABS.map((tab) => {
            const pageData = listsByFilter[tab];
            const isReady = visitedTabs[tab] || tab === filterType;
            return (
              <View key={tab} style={{ width: screenWidth, flex: 1 }}>
                {isReady ? (
                  <FlatList
                    data={pageData}
                    keyExtractor={keyExtractor}
                    renderItem={renderCustomerItem}
                    initialNumToRender={10}
                    maxToRenderPerBatch={10}
                    windowSize={5}
                    updateCellsBatchingPeriod={50}
                    removeClippedSubviews={Platform.OS === 'android'}
                    ListEmptyComponent={
                      <View style={styles.emptyWrapper}>
                        <Users size={56} color={isDark ? palette.brand600 : colors.textSecondary} />
                        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                          {t('users.notFound')}
                        </Text>
                      </View>
                    }
                    refreshControl={
                      <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={colors.gold}
                      />
                    }
                    contentContainerStyle={styles.listPadding}
                    showsVerticalScrollIndicator={false}
                  />
                ) : (
                  <View style={styles.loadingWrapper}>
                    <ActivityIndicator size="small" color={colors.gold} />
                  </View>
                )}
              </View>
            );
          })}
        </Animated.ScrollView>
      )}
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
        </View>
      </BottomSearchDock>
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  searchSection: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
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
  loadingWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listPadding: {
    padding: 16,
    paddingBottom: 40,
  },
  emptyWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 70,
  },
  emptyText: {
    marginTop: 14,
    fontSize: 15,
    fontWeight: '700',
  },
});
