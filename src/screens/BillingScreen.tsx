import React from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar } from 'react-native';
import { FileText, CreditCard, Clock, ChevronRight } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import GradientHeader from '../components/GradientHeader';
import CyberGlowBackground from '../components/CyberGlowBackground';
import GlassCard from '../components/GlassCard';

export default function BillingScreen() {
  const navigation = useNavigation<any>();
  const { t } = useLanguage();
  const { colors, isDark } = useTheme();

  return (
    <CyberGlowBackground>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} translucent backgroundColor="transparent" />
      <GradientHeader 
        title={t('billing.title')} 
        onBackPress={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.grid}>
          {/* Laporan Keuangan */}
          <GlassCard 
            interactive
            borderGlowColor={isDark ? 'rgba(192, 38, 211, 0.35)' : undefined}
            onPress={() => navigation.navigate('FinancialReport')}
          >
            <View style={styles.cardInner}>
              <View style={[styles.iconContainer, { backgroundColor: isDark ? 'rgba(192, 38, 211, 0.18)' : '#f3e8ff' }]}>
                <FileText size={28} color={isDark ? '#d946ef' : '#a855f7'} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{t('financial.title') || 'Laporan Keuangan'}</Text>
                <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>{t('financial.desc') || 'Ringkasan performa dan pendapatan'}</Text>
              </View>
              <ChevronRight size={20} color={isDark ? '#cbd5e1' : colors.textSecondary} />
            </View>
          </GlassCard>

          {/* Tagihan Lunas */}
          <GlassCard 
            interactive
            borderGlowColor={isDark ? 'rgba(16, 185, 129, 0.35)' : undefined}
            onPress={() => navigation.navigate('PaymentHistory', { name: 'Tagihan Lunas' })}
          >
            <View style={styles.cardInner}>
              <View style={[styles.iconContainer, { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.18)' : '#dcfce7' }]}>
                <CreditCard size={28} color="#10b981" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{t('financial.paid') || 'Tagihan Lunas'}</Text>
                <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>{t('billing.historyDesc')}</Text>
              </View>
              <ChevronRight size={20} color={isDark ? '#cbd5e1' : colors.textSecondary} />
            </View>
          </GlassCard>

          {/* Tagihan Pending */}
          <GlassCard 
            interactive
            borderGlowColor={isDark ? 'rgba(239, 68, 68, 0.35)' : undefined}
            onPress={() => navigation.navigate('UnpaidBills')}
          >
            <View style={styles.cardInner}>
              <View style={[styles.iconContainer, { backgroundColor: isDark ? 'rgba(239, 68, 68, 0.18)' : '#ffedd5' }]}>
                <Clock size={28} color="#ef4444" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>{t('financial.pending') || 'Tagihan Pending'}</Text>
                <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>{t('billing.unpaidDesc')}</Text>
              </View>
              <ChevronRight size={20} color={isDark ? '#cbd5e1' : colors.textSecondary} />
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
  }
});
