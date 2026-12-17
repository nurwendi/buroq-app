import React from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar } from 'react-native';
import { FileText, CreditCard, Clock, PauseCircle, Banknote, ChevronRight } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import GradientHeader from '../components/GradientHeader';
import CyberGlowBackground from '../components/CyberGlowBackground';
import GlassCard from '../components/GlassCard';
import { palette, alpha } from '../theme/palette';

export default function BillingScreen() {
  const navigation = useNavigation<any>();
  const { t } = useLanguage();
  const { colors, isDark } = useTheme();

  return (
    <CyberGlowBackground>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />
      <GradientHeader
        title={t('billing.title')}
        onBackPress={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.grid}>
          {/* Catat Pembayaran */}
          <GlassCard
            interactive
            borderGlowColor={isDark ? alpha(palette.brand500, 0.35) : undefined}
            onPress={() => navigation.navigate('PaymentForm')}
          >
            <View style={styles.cardInner}>
              <View style={[styles.iconContainer, { backgroundColor: isDark ? alpha(palette.brand500, 0.18) : palette.brand100 }]}>
                <Banknote size={28} color={isDark ? palette.brand400 : palette.brand600} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{t('billing.recordPayment') || 'Catat Pembayaran'}</Text>
                <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>{t('billing.payBillDesc') || 'Catat pembayaran atau tunda bayar pelanggan'}</Text>
              </View>
              <ChevronRight size={20} color={isDark ? palette.neutral300 : colors.textSecondary} />
            </View>
          </GlassCard>

          {/* Tagihan Belum Bayar */}
          <GlassCard
            interactive
            borderGlowColor={isDark ? alpha(palette.danger500, 0.35) : undefined}
            onPress={() => navigation.navigate('UnpaidBills', { initialTab: 'pending' })}
          >
            <View style={styles.cardInner}>
              <View style={[styles.iconContainer, { backgroundColor: isDark ? alpha(palette.danger500, 0.18) : palette.danger100 }]}>
                <Clock size={28} color={palette.danger500} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{t('billing.unpaidBills') || 'Tagihan Belum Bayar'}</Text>
                <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>{t('billing.unpaidDesc') || 'Daftar tagihan pelanggan yang belum lunas'}</Text>
              </View>
              <ChevronRight size={20} color={isDark ? palette.neutral300 : colors.textSecondary} />
            </View>
          </GlassCard>

          {/* Tagihan Ditunda (Tunda Bayar) */}
          <GlassCard
            interactive
            borderGlowColor={isDark ? alpha(palette.warning500, 0.35) : undefined}
            onPress={() => navigation.navigate('UnpaidBills', { initialTab: 'postponed' })}
          >
            <View style={styles.cardInner}>
              <View style={[styles.iconContainer, { backgroundColor: isDark ? alpha(palette.warning500, 0.18) : palette.warning100 }]}>
                <PauseCircle size={28} color={palette.warning500} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{t('billing.postponedBills') || 'Tunda Bayar'}</Text>
                <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>{t('billing.postponedDesc') || 'Tagihan yang ditunda agar tidak terisolir otomatis'}</Text>
              </View>
              <ChevronRight size={20} color={isDark ? palette.neutral300 : colors.textSecondary} />
            </View>
          </GlassCard>

          {/* Tagihan Lunas */}
          <GlassCard
            interactive
            borderGlowColor={isDark ? alpha(palette.success500, 0.35) : undefined}
            onPress={() => navigation.navigate('PaymentHistory', { name: t('billing.paidBills'), initialFilter: 'completed' })}
          >
            <View style={styles.cardInner}>
              <View style={[styles.iconContainer, { backgroundColor: isDark ? alpha(palette.success500, 0.18) : palette.success100 }]}>
                <CreditCard size={28} color={palette.success500} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{t('billing.paidBills') || 'Tagihan Lunas'}</Text>
                <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>{t('billing.historyDesc') || 'Lihat catatan pembayaran yang sudah lunas'}</Text>
              </View>
              <ChevronRight size={20} color={isDark ? palette.neutral300 : colors.textSecondary} />
            </View>
          </GlassCard>

          {/* Laporan Keuangan */}
          <GlassCard
            interactive
            borderGlowColor={isDark ? alpha(palette.brand600, 0.35) : undefined}
            onPress={() => navigation.navigate('FinancialReport')}
          >
            <View style={styles.cardInner}>
              <View style={[styles.iconContainer, { backgroundColor: isDark ? alpha(palette.brand600, 0.18) : palette.neutral200 }]}>
                <FileText size={28} color={isDark ? palette.brand500 : palette.brand600} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{t('financial.title') || 'Laporan Keuangan'}</Text>
                <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>{t('financial.desc') || 'Ringkasan performa dan pendapatan'}</Text>
              </View>
              <ChevronRight size={20} color={isDark ? palette.neutral300 : colors.textSecondary} />
            </View>
          </GlassCard>
        </View>
      </ScrollView>
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 18,
  },
  grid: {
    gap: 14,
  },
  cardInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 52,
    height: 52,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 3,
  },
  cardDesc: {
    fontSize: 12,
    fontWeight: '500',
  },
});
