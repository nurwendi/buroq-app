import { goBackSafe } from '../utils/goBackSafe';
import React from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar } from 'react-native';
import { MessageCircle, MessageSquare, Megaphone, ChevronRight } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import GradientHeader from '../components/GradientHeader';
import CyberGlowBackground from '../components/CyberGlowBackground';
import GlassCard from '../components/GlassCard';
import { palette, alpha } from '../theme/palette';

/** Satu pintu untuk komunikasi: chat tim, tiket keluhan pelanggan, dan broadcast. */
export default function CommunicationScreen() {
  const navigation = useNavigation<any>();
  const { t } = useLanguage();
  const { colors, isDark } = useTheme();
  const { user } = useAuth();
  const role = String(user?.role || 'technician').toLowerCase();

  const items = [
    {
      key: 'chat',
      title: t('menu.chat') || 'Chat Tim',
      desc: 'Pesan dengan admin, teknisi, dan kontak tim',
      Icon: MessageCircle,
      screen: 'Chat',
      show: role !== 'customer',
    },
    {
      key: 'ticket',
      title: t('menu.tickets') || 'Tiket Keluhan',
      desc: 'Laporan gangguan dari pelanggan dan tindak lanjutnya',
      Icon: MessageSquare,
      screen: 'Ticket',
      show: true,
    },
    {
      key: 'broadcast',
      title: t('menu.broadcast') || 'Broadcast',
      desc: 'Kirim pengumuman ke semua atau sebagian pelanggan',
      Icon: Megaphone,
      screen: 'Broadcast',
      show: ['admin', 'manager', 'superadmin'].includes(role),
    },
  ].filter((i) => i.show);

  return (
    <CyberGlowBackground>
      <StatusBar barStyle={colors.statusBar} translucent backgroundColor="transparent" />
      <GradientHeader title="Komunikasi" onBackPress={() => goBackSafe(navigation, { name: 'Home', params: { screen: 'DashboardTab' } })} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.grid}>
          {items.map(({ key, title, desc, Icon, screen }) => (
            <GlassCard
              key={key}
              interactive
              borderGlowColor={isDark ? alpha(palette.brand500, 0.35) : undefined}
              onPress={() => navigation.navigate(screen)}
            >
              <View style={styles.cardInner}>
                <View style={[styles.iconContainer, { backgroundColor: isDark ? alpha(palette.brand500, 0.18) : palette.brand100 }]}>
                  <Icon size={28} color={colors.gold} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>{title}</Text>
                  <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>{desc}</Text>
                </View>
                <ChevronRight size={20} color={colors.textSecondary} />
              </View>
            </GlassCard>
          ))}
        </View>
      </ScrollView>
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18 },
  grid: { gap: 14 },
  cardInner: { flexDirection: 'row', alignItems: 'center' },
  iconContainer: { width: 52, height: 52, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  cardTitle: { fontSize: 15, fontWeight: '800', marginBottom: 3 },
  cardDesc: { fontSize: 12, fontWeight: '500' },
});
