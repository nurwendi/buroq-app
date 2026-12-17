import React, { useRef, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  Activity,
  CreditCard,
  MapPin,
  MessageSquare,
  Network,
  Server,
  Users,
  Shield,
  Router,
  UserPlus,
  Clock,
} from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import CyberGlowBackground from '../components/CyberGlowBackground';
import AnimatedPressable from '../components/AnimatedPressable';
import GradientHeader from '../components/GradientHeader';
import { resolveUrl } from '../utils/url';

import { palette, alpha } from '../theme/palette';
export default function MenuScreen({ navigation }: any) {
  const { isDark, colors } = useTheme();
  const { user } = useAuth();
  const { t } = useLanguage();
  const role = String(user?.role || 'staff').toLowerCase();
  const isCustomer = role === 'customer';

  // Menu ringkas per kelompok. Semua urusan tagihan ada di "Billing"; chat, tiket & broadcast di "Komunikasi".
  const STAFF = ['admin', 'manager', 'staff', 'technician', 'agent'];
  const sections = [
    {
      title: 'Pelanggan',
      items: [
        { label: t('menu.addCustomer'), icon: UserPlus, color: palette.brand600, screen: 'CustomerForm', params: { mode: 'add' }, roles: STAFF },
        { label: t('menu.pendingRegistrations'), icon: Clock, color: palette.warning500, screen: 'PendingRegistrations', roles: ['admin', 'manager', 'staff', 'technician'] },
        { label: t('menu.customerMap'), icon: MapPin, color: palette.brand600, screen: 'MapScreen', roles: ['superadmin', ...STAFF] },
        { label: t('menu.allCustomersSa'), icon: Shield, color: palette.warning600, screen: 'SuperadminCustomerList', roles: ['superadmin'] },
      ],
    },
    {
      title: 'Keuangan & Komunikasi',
      items: [
        { label: 'Billing', hint: 'Bayar, tunggakan, laporan', icon: CreditCard, color: palette.success500, screen: 'BillingTab', roles: ['admin', 'manager', 'partner', 'staff', 'editor', 'agent', 'technician'] },
        { label: 'Komunikasi', hint: isCustomer ? 'Tiket keluhan' : 'Chat, tiket, broadcast', icon: MessageSquare, color: palette.brand600, screen: isCustomer ? 'Ticket' : 'Communication' },
      ],
    },
    {
      title: 'Jaringan & Sistem',
      items: [
        { label: t('monitor.title') || 'Monitor PPPoE', icon: Activity, color: palette.success500, screen: 'PppoeNotify', roles: ['superadmin', ...STAFF, 'editor', 'partner'] },
        { label: t('menu.pppoeProfiles'), icon: Network, color: palette.brand600, screen: 'PppoeProfiles', roles: ['admin', 'manager'] },
        { label: t('menu.routerManagement'), icon: Server, color: palette.accent500, screen: 'RouterManagement', roles: ['admin', 'manager'] },
        { label: t('menu.buroqAcs'), icon: Router, color: palette.success500, screen: 'GenieACS', roles: ['superadmin'] },
        { label: t('menu.systemUsers'), icon: Users, color: palette.brand600, screen: 'SystemUsers', roles: ['admin'] },
      ],
    },
  ]
    .map((sec) => ({ ...sec, items: sec.items.filter((item: any) => !item.roles || item.roles.includes(role)) }))
    .filter((sec) => sec.items.length > 0);
  const items = sections.flatMap((sec) => sec.items);

  const animRef = useRef<Animated.Value[]>([]);
  while (animRef.current.length < items.length) {
    animRef.current.push(new Animated.Value(1));
  }

  useFocusEffect(
    useCallback(() => {
      const slice = animRef.current.slice(0, items.length);
      slice.forEach((v) => v.setValue(0));
      const animations = slice.map((val, idx) =>
        Animated.spring(val, {
          toValue: 1,
          delay: idx * 24,
          speed: 22,
          bounciness: 6,
          useNativeDriver: true,
        })
      );
      Animated.stagger(20, animations).start();
    }, [items.length])
  );

  return (
    <CyberGlowBackground style={styles.container}>
      <GradientHeader
        title={t('menu.title')}
        subtitle={user?.fullName || user?.username}
        role={user?.role?.toUpperCase()}
        userAvatar={resolveUrl(user?.avatar)}
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {sections.map((sec) => (
          <View key={sec.title} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: isDark ? palette.brand300 : palette.brand700 }]}>{sec.title.toUpperCase()}</Text>
            <View style={styles.grid}>
                    {sec.items.map((item: any) => {
                      const idx = items.indexOf(item);
                const Icon = item.icon;
                const anim = animRef.current[idx] || new Animated.Value(1);
                const translateY = anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [14, 0],
                });
                return (
                  <Animated.View
                    key={item.screen + item.label}
                    style={[
                      styles.cardWrap,
                      {
                        opacity: anim,
                        transform: [{ translateY }],
                      },
                    ]}
                  >
                    <AnimatedPressable
                      scaleTo={0.95}
                      onPress={() => navigation.navigate(item.screen, item.params)}
                      style={[
                        styles.card,
                        {
                          backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff',
                          borderColor: isDark ? 'rgba(201, 162, 74, 0.35)' : '#e8dcc0',
                        },
                      ]}
                    >
                      <View style={[styles.iconBox, { backgroundColor: `${item.color}20` }]}>
                        <Icon size={24} color={item.color} />
                      </View>
                      <Text style={[styles.cardLabel, { color: colors.text }]} numberOfLines={2}>
                        {item.label}
                      </Text>
                      {!!item.hint && (
                        <Text style={[styles.cardHint, { color: colors.textSecondary }]} numberOfLines={1}>{item.hint}</Text>
                      )}
                    </AnimatedPressable>
                  </Animated.View>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 14, paddingBottom: 32, gap: 18 },
  section: { gap: 10 },
  sectionTitle: { fontSize: 12, fontWeight: '800', letterSpacing: 1.2, paddingHorizontal: 2 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  cardHint: { fontSize: 12, textAlign: 'center', marginTop: -6 },
  cardWrap: {
    width: '48%',
  },
  card: {
    width: '100%',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
});
