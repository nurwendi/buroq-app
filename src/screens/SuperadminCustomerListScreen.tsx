import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
  InteractionManager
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

export default function SuperadminCustomerListScreen({ navigation }: any) {
  const { t } = useLanguage();
  const { colors, isDark } = useTheme();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 150);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchCustomers = useCallback(async () => {
    try {
      const activePromise = pppoeService.getActiveConnections().catch(() => []);
      const customersData = await customerService.getCustomers(true);
      const validList = (customersData || []).filter((c: any) => c && typeof c === 'object');

      const initialData: Customer[] = validList.map((c: any) => {
        const pName = typeof c.profile === 'object' ? (c.profile?.name || '-') : (c.profile || '-');
        return {
          ...c,
          isOnline: false,
          isIsolir: !!(c.is_isolir || c.isIsolir),
          profile: pName,
          profileName: pName,
          customer_id: c.customerId || c.customer_id || null,
          nominal: c.profile?.price || c.nominal || null,
          _searchStr: `${c.name || ''} ${c.username || ''} ${c.customerId || ''} ${c.phone || ''} ${c.owner?.fullName || ''} ${c.owner?.username || ''}`.toLowerCase()
        };
      });

      setCustomers(initialData);
      setLoading(false);

      const activeData = await activePromise;
      const activeMap = new Map(
        (activeData || []).map((conn: any) => [String(conn.name || '').toLowerCase(), conn])
      );

      const enrichedData: Customer[] = initialData.map((c: any) => {
        const active = c.username ? activeMap.get(String(c.username).toLowerCase()) : null;
        const ipAddr = active?.address || active?.['remote-address'] || null;
        return {
          ...c,
          isOnline: !!active,
          ip: ipAddr,
          ipAddress: ipAddr,
          uptime: active?.uptime || null,
        };
      });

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

  const filteredCustomers = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (q === '') return customers;
    return customers.filter((c: any) =>
      c._searchStr ? c._searchStr.includes(q) : (
        (c.name && c.name.toLowerCase().includes(q)) ||
        (c.username && c.username.toLowerCase().includes(q))
      )
    );
  }, [debouncedSearch, customers]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchCustomers();
    setRefreshing(false);
  }, [fetchCustomers]);

  const handlePressCustomer = useCallback((item: Customer) => {
    navigation.navigate('CustomerDetail', { customer: item });
  }, [navigation]);

  const renderCustomerItem = useCallback(({ item }: { item: Customer }) => (
    <CustomerItem customer={item} onPress={handlePressCustomer} />
  ), [handlePressCustomer]);

  const keyExtractor = useCallback((item: Customer, index: number) => item?.username || `super-customer-${index}`, []);

  return (
    <CyberGlowBackground>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} translucent backgroundColor="transparent" />
      
      <GradientHeader 
        title={t('dashboard.allCustomers') || 'Semua Pelanggan'} 
        onBackPress={() => navigation.goBack()}
      />

      <View style={styles.searchSection}>
        <View style={[styles.searchBar, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.card, borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : colors.border }]}>
          <Search size={18} color={isDark ? '#cbd5e1' : colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder={t('users.searchPlaceholder')}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={isDark ? '#64748b' : '#94a3b8'}
          />
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingWrapper}>
          <ActivityIndicator size="large" color="#d946ef" />
        </View>
      ) : (
        <FlatList
          data={filteredCustomers}
          keyExtractor={keyExtractor}
          renderItem={renderCustomerItem}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={5}
          updateCellsBatchingPeriod={50}
          removeClippedSubviews={Platform.OS === 'android'}
          ListEmptyComponent={
            <View style={styles.emptyWrapper}>
              <Users size={56} color={isDark ? '#64748b' : colors.textSecondary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{t('users.notFound')}</Text>
            </View>
          }
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#d946ef" />
          }
          contentContainerStyle={styles.listPadding}
          showsVerticalScrollIndicator={false}
        />
      )}
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  searchSection: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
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
  }
});
