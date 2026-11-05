import React, { useState, useEffect } from 'react';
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
  StatusBar 
} from 'react-native';
import { Search, Users, Plus } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { customerService } from '../services/customerService';
import { pppoeService } from '../services/pppoeService';
import { Customer } from '../api/models';
import CustomerItem from '../components/CustomerItem';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import GradientHeader from '../components/GradientHeader';
import CyberGlowBackground from '../components/CyberGlowBackground';
import NeonPill from '../components/NeonPill';
import AnimatedPressable from '../components/AnimatedPressable';

export default function CustomerListScreen({ navigation, route }: any) {
  const { t } = useLanguage();
  const { colors, isDark } = useTheme();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'online' | 'offline' | 'isolir'>(route.params?.filter || 'all');
  const [counts, setCounts] = useState({ all: 0, online: 0, offline: 0, isolir: 0 });

  const fetchCustomers = async () => {
    try {
      const [customersData, activeData] = await Promise.all([
        customerService.getCustomers(true),
        pppoeService.getActiveConnections()
      ]);
      
      const activeMap = new Map(activeData.map(conn => [conn.name, conn]));
      
      let all = 0, online = 0, offline = 0, isolir = 0;
      
      const data: Customer[] = (customersData || []).filter(c => c && typeof c === 'object').map(c => {
        const active = c.username ? activeMap.get(c.username) : null;
        const isOnline = !!active;
        const isIsolir = !!((c as any).is_isolir || (c as any).isIsolir);
        
        all++;
        if (isIsolir) isolir++;
        else if (isOnline) online++;
        else offline++;

        return {
          ...c,
          isOnline,
          isIsolir,
          ipAddress: active?.address || active?.['remote-address'] || null,
          uptime: active?.uptime || null,
          profileName: c.profile?.name || '-'
        };
      });

      setCounts({ all, online, offline, isolir });
      setCustomers(data);
    } catch (e) {
      console.error('Failed to fetch customers', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  useEffect(() => {
    let result = customers;

    if (filterType === 'online') {
      result = result.filter(c => c.isOnline && !c.isIsolir);
    } else if (filterType === 'offline') {
      result = result.filter(c => !c.isOnline && !c.isIsolir);
    } else if (filterType === 'isolir') {
      result = result.filter(c => c.isIsolir);
    }

    if (searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase();
      result = result.filter(c => 
        (c.name && c.name.toLowerCase().includes(query)) || 
        (c.username && c.username.toLowerCase().includes(query)) ||
        ((c as any).customerId && (c as any).customerId.toLowerCase().includes(query)) ||
        ((c as any).customer_id && (c as any).customer_id.toLowerCase().includes(query)) ||
        (c.phone && c.phone.includes(query))
      );
    }

    setFilteredCustomers(result);
  }, [searchQuery, filterType, customers]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchCustomers();
  };

  return (
    <CyberGlowBackground>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} translucent backgroundColor="transparent" />

      <GradientHeader 
        title={t('users.listTitle')} 
        onBackPress={() => navigation.goBack()}
      />

      <View style={styles.topSection}>
        <View style={styles.searchContainer}>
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

        <View style={styles.filterContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
            <NeonPill
              label={`${t('users.all')} (${counts.all})`}
              active={filterType === 'all'}
              onPress={() => setFilterType('all')}
              gradientColors={['#d946ef', '#7c3aed']}
            />
            <NeonPill
              label={`${t('users.online')} (${counts.online})`}
              active={filterType === 'online'}
              onPress={() => setFilterType('online')}
              gradientColors={['#10b981', '#059669']}
            />
            <NeonPill
              label={`${t('users.offline')} (${counts.offline})`}
              active={filterType === 'offline'}
              onPress={() => setFilterType('offline')}
              gradientColors={['#64748b', '#475569']}
            />
            <NeonPill
              label={`${t('users.isolir')} (${counts.isolir})`}
              active={filterType === 'isolir'}
              onPress={() => setFilterType('isolir')}
              gradientColors={['#ef4444', '#dc2626']}
            />
          </ScrollView>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#d946ef" />
        </View>
      ) : (
        <FlatList
          data={filteredCustomers}
          keyExtractor={(item) => item.username}
          renderItem={({ item }) => (
            <CustomerItem 
              customer={item} 
              onPress={() => navigation.navigate('CustomerDetail', { customer: item })} 
            />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#d946ef" />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Users size={56} color={isDark ? '#64748b' : colors.textSecondary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{t('users.notFound')}</Text>
            </View>
          }
        />
      )}

      {/* Floating Add Button with Neon Gradient */}
      <AnimatedPressable 
        style={styles.fabWrapper}
        onPress={() => navigation.navigate('CustomerForm', { mode: 'add' })}
      >
        <LinearGradient
          colors={['#d946ef', '#7c3aed']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.fab}
        >
          <Plus size={26} color="#ffffff" />
        </LinearGradient>
      </AnimatedPressable>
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
  filterContainer: {
    marginBottom: 8,
  },
  filterScroll: {
    paddingHorizontal: 16,
    gap: 8,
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
    shadowColor: '#c026d3',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 8,
  }
});
