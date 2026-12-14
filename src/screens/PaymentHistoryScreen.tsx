import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  FlatList, 
  ActivityIndicator, 
  RefreshControl, 
  StatusBar 
} from 'react-native';
import { CreditCard, Printer } from 'lucide-react-native';
import apiClient from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { useAlert } from '../context/AlertContext';
import { useTheme } from '../context/ThemeContext';
import { printReceipt } from '../utils/printer';
import PrinterSettingsModal from '../components/PrinterSettingsModal';
import GradientHeader from '../components/GradientHeader';
import CyberGlowBackground from '../components/CyberGlowBackground';
import GlassCard from '../components/GlassCard';
import AnimatedPressable from '../components/AnimatedPressable';

import { palette, alpha } from '../theme/palette';
export default function PaymentHistoryScreen({ route, navigation }: any) {
  const { showAlert } = useAlert();
  const { username, name } = route.params || {};
  const { t } = useLanguage();
  const { colors, isDark } = useTheme();
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [printerModalVisible, setPrinterModalVisible] = useState(false);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const url = username ? `/api/billing/payments?username=${username}` : '/api/billing/payments';
      const response = await apiClient.get(url);
      setPayments(response.data);
    } catch (e) {
      console.error('Failed to fetch payments', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [username]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchPayments();
    setRefreshing(false);
  };

  const handlePrint = async (item: any) => {
    try {
      await printReceipt({
        invoiceNumber: item.invoiceNumber,
        customerName: item.customerName || item.username,
        username: item.username,
        amount: item.amount,
        period: `${item.month}/${item.year}`,
        date: item.date || item.createdAt,
        paymentMethod: item.method || 'CASH',
        agentFullName: item.adminName || 'Admin'
      });
      showAlert({
        title: t('common.success'),
        message: t('billing.printSuccess') || 'Struk berhasil dicetak',
        type: 'success'
      });
    } catch (error: any) {
      if (error.message && error.message.includes('belum dipilih')) {
        setPrinterModalVisible(true);
      } else {
        showAlert({
          title: 'Error Printer',
          message: error.message || t('billing.printError') || 'Gagal mencetak struk',
          type: 'error'
        });
      }
    }
  };

  const renderPaymentItem = ({ item }: { item: any }) => (
    <GlassCard
      borderGlowColor={isDark ? alpha(palette.success500, 0.35) : undefined}
      style={styles.cardSpacing}
    >
      <View style={styles.cardHeader}>
        <View style={[styles.iconContainer, { backgroundColor: isDark ? alpha(palette.success500, 0.18) : palette.success100 }]}>
          <CreditCard size={18} color={palette.success500} />
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.invoiceNumber, { color: colors.text }]}>{item.invoiceNumber}</Text>
          <Text style={[styles.dateText, { color: colors.textSecondary }]}>
            {new Date(item.date || item.createdAt).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric'
            })}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: isDark ? alpha(palette.success500, 0.15) : palette.success100 }]}>
          <Text style={[styles.statusText, { color: palette.success500 }]}>{t('dashboard.paid') || 'LUNAS'}</Text>
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border }]} />

      <View style={styles.detailsRow}>
        <View>
          <Text style={[styles.label, { color: colors.textSecondary }]}>{t('users.period') || 'Periode'}</Text>
          <Text style={[styles.value, { color: colors.text }]}>{item.month}/{item.year}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>{t('billing.amount') || 'Total Bayar'}</Text>
          <Text style={[styles.amountText, { color: isDark ? palette.success400 : palette.success600 }]}>
            Rp {Number(item.amount).toLocaleString('id-ID')}
          </Text>
        </View>
      </View>
      
      {item.notes ? (
        <View style={[styles.notesBox, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : palette.neutral50, borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border }]}>
          <Text style={[styles.notesText, { color: colors.textSecondary }]} numberOfLines={1}>{item.notes}</Text>
        </View>
      ) : null}

      <AnimatedPressable 
        style={[styles.printButton, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0,0,0,0.05)', borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : colors.border }]}
        onPress={() => handlePrint(item)}
      >
        <Printer size={15} color={isDark ? palette.neutral200 : colors.text} />
        <Text style={[styles.printButtonText, { color: isDark ? '#ffffff' : colors.text }]}>{t('billing.printReceipt') || 'Cetak Struk'}</Text>
      </AnimatedPressable>
    </GlassCard>
  );

  return (
    <CyberGlowBackground>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} translucent backgroundColor="transparent" />
      <GradientHeader 
        title={t('billing.paymentHistory')} 
        subtitle={name || username || t('billing.allTransactions')}
        onBackPress={() => navigation.goBack()}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={palette.brand500} />
        </View>
      ) : (
        <FlatList
          data={payments}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderPaymentItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.brand500} />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <CreditCard size={48} color={isDark ? palette.brand600 : colors.textSecondary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{t('billing.noPaymentHistory')}</Text>
            </View>
          }
        />
      )}

      <PrinterSettingsModal 
        visible={printerModalVisible} 
        onClose={() => setPrinterModalVisible(false)} 
      />
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  cardSpacing: {
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  iconContainer: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  invoiceNumber: {
    fontSize: 14,
    fontWeight: '800',
  },
  dateText: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  value: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 1,
  },
  amountText: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 1,
  },
  notesBox: {
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10,
  },
  notesText: {
    fontSize: 12,
    fontWeight: '500',
  },
  printButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
  },
  printButtonText: {
    fontSize: 12,
    fontWeight: '800',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 70,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
  }
});
