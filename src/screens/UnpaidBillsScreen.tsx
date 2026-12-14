import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  StatusBar
} from 'react-native';
import { Search, CreditCard, ChevronRight, Clock, Banknote, FileText } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import apiClient from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import GradientHeader from '../components/GradientHeader';
import CyberGlowBackground from '../components/CyberGlowBackground';
import GlassCard from '../components/GlassCard';
import AnimatedPressable from '../components/AnimatedPressable';

import { palette, alpha } from '../theme/palette';
export default function UnpaidBillsScreen() {
  const navigation = useNavigation<any>();
  const { t } = useLanguage();
  const { colors, isDark } = useTheme();
  const [bills, setBills] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchUnpaidBills = async () => {
    try {
      const response = await apiClient.get('/api/billing/payments?status=pending');
      setBills(response.data);
    } catch (error) {
      console.error('Failed to fetch unpaid bills', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchUnpaidBills();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchUnpaidBills();
  };

  const filteredBills = bills.filter(bill => 
    bill.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    bill.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getMonthName = (month: number) => {
    const months = [
      t('billing.january') || 'Jan', t('billing.february') || 'Feb', t('billing.march') || 'Mar', 
      t('billing.april') || 'Apr', t('billing.may') || 'Mei', t('billing.june') || 'Jun', 
      t('billing.july') || 'Jul', t('billing.august') || 'Agu', t('billing.september') || 'Sep', 
      t('billing.october') || 'Okt', t('billing.november') || 'Nov', t('billing.december') || 'Des'
    ];
    return months[month] || '';
  };

  const renderItem = ({ item }: { item: any }) => (
    <GlassCard
      interactive
      borderGlowColor={isDark ? alpha(palette.danger500, 0.35) : undefined}
      onPress={() => navigation.navigate('PaymentForm', { 
        username: item.username,
        amount: item.amount,
        month: item.month,
        year: item.year
      })}
      style={styles.cardSpacing}
    >
      <View style={styles.cardInner}>
        <View style={[styles.billIcon, { backgroundColor: isDark ? alpha(palette.danger500, 0.18) : palette.neutral200 }]}>
          <Banknote size={22} color={palette.danger500} />
        </View>
        <View style={styles.billInfo}>
          <View style={styles.billHeader}>
            <Text style={[styles.username, { color: colors.text }]}>{item.username}</Text>
            <Text style={[styles.amount, { color: palette.danger500 }]}>Rp {item.amount.toLocaleString('id-ID')}</Text>
          </View>
          <View style={styles.invoiceRow}>
            <Text style={[styles.invoiceLabel, { color: colors.textSecondary }]}>{t('billing.invoice')}: </Text>
            <Text style={[styles.invoice, { color: isDark ? palette.neutral300 : colors.text }]}>{item.invoiceNumber}</Text>
          </View>
          <View style={styles.periodRow}>
            <View style={[styles.periodBadge, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.slate[100], borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : colors.border }]}>
              <Clock size={11} color={colors.textSecondary} />
              <Text style={[styles.periodText, { color: colors.textSecondary }]}>{getMonthName(item.month)} {item.year}</Text>
            </View>
          </View>
        </View>
        <ChevronRight size={18} color={isDark ? palette.neutral300 : colors.textSecondary} />
      </View>
    </GlassCard>
  );

  return (
    <CyberGlowBackground>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} translucent backgroundColor="transparent" />
      <GradientHeader 
        title={t('billing.unpaidBills')} 
        onBackPress={() => navigation.goBack()}
        rightElement={
          <AnimatedPressable 
            onPress={() => navigation.navigate('PaymentHistory', { name: t('billing.history') })} 
            style={[styles.historyCircleBtn, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0,0,0,0.05)', borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : colors.border }]}
          >
            <FileText size={18} color={isDark ? palette.neutral200 : colors.text} />
          </AnimatedPressable>
        }
      />

      <View style={styles.searchSection}>
        <View style={[styles.searchBar, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.card, borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : colors.border }]}>
          <Search size={18} color={isDark ? palette.neutral300 : colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder={t('billing.searchInvoicePlaceholder')}
            placeholderTextColor={isDark ? palette.brand600 : palette.brand400}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={palette.brand500} />
        </View>
      ) : (
        <FlatList
          data={filteredBills}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.brand500} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <CreditCard size={48} color={isDark ? palette.brand600 : colors.textSecondary} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>{t('billing.noBills')}</Text>
              <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>{t('billing.noBillsDesc')}</Text>
            </View>
          }
        />
      )}
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  historyCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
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
  cardSpacing: {
    marginBottom: 10,
  },
  cardInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  billIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  billInfo: {
    flex: 1,
  },
  billHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  username: {
    fontSize: 14,
    fontWeight: '800',
  },
  amount: {
    fontSize: 14,
    fontWeight: '800',
  },
  invoiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  invoiceLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  invoice: {
    fontSize: 12,
    fontWeight: '700',
  },
  periodRow: {
    flexDirection: 'row',
  },
  periodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 0.5,
    gap: 4,
  },
  periodText: {
    fontSize: 12,
    fontWeight: '700',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
    flexGrow: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 70,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 14,
  },
  emptyDesc: {
    fontSize: 13,
    marginTop: 4,
  }
});
