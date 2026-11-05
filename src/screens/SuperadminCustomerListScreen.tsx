import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  FlatList, 
  TextInput, 
  ActivityIndicator, 
  RefreshControl, 
  StatusBar 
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
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchCustomers = async () => {
    try {
      const [customersData, activeData] = await Promise.all([
        customerService.getCustomers(true),
        pppoeService.getActiveConnections()
      ]);
      
      const activeMap = new Map(activeData.map(conn => [conn.name, conn]));
      
      const data: Customer[] = (customersData || []).filter(c => c && typeof c === 'object').map(c => {
        const active = c.username ? activeMap.get(c.username) : null;
        return {
          ...c,
          isOnline: !!active,
          ipAddress: active?.address || active?.['remote-address'] || null,
          uptime: active?.uptime || null,
          profileName: c.profile?.name || '-'
        };
      });

      setCustomers(data);
      setFilteredCustomers(data);
    } catch (e) {
      console.error('Failed to fetch customers', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredCustomers(customers);
    } else {
      const query = searchQuery.toLowerCase();
      const filtered = customers.filter(c => 
        (c.name && c.name.toLowerCase().includes(query)) || 
        (c.username && c.username.toLowerCase().includes(query)) ||
        (c.customerId && c.customerId.toLowerCase().includes(query)) ||
        (c.phone && c.phone.includes(query)) ||
        (c.owner?.fullName && c.owner.fullName.toLowerCase().includes(query)) ||
        (c.owner?.username && c.owner.username.toLowerCase().includes(query))
      );
      setFilteredCustomers(filtered);
    }
  }, [searchQuery, customers]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchCustomers();
    setRefreshing(false);
  };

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
          keyExtractor={(item, index) => item?.username || `super-customer-${index}`}
          renderItem={({ item }) => (
            <CustomerItem 
              customer={item} 
              onPress={() => navigation.navigate('CustomerDetail', { customer: item })} 
            />
          )}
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
