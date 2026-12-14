import React, { useRef, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Animated } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  Activity,
  CreditCard,
  MapPin,
  MessageSquare,
  MessageCircle,
  Network,
  FileText,
  Server,
  Users,
  Shield,
  AlertCircle,
  Router,
  UserPlus,
  Clock,
  Megaphone,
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

  const items = [
    ...(!isCustomer
      ? [
          {
            label: t('monitor.title') || 'Monitor PPPoE',
            icon: Activity,
            color: palette.success500,
            screen: 'PppoeNotify',
          },
          {
            label: t('menu.chat') || 'Chat Tim',
            icon: MessageCircle,
            color: palette.success600,
            screen: 'Chat',
          },
        ]
      : []),
    { label: t('menu.addCustomer'), icon: UserPlus, color: palette.brand600, screen: 'CustomerForm', params: { mode: 'add' }, roles: ['admin', 'manager', 'staff', 'technician', 'agent'] },
    { label: t('menu.pendingRegistrations'), icon: Clock, color: palette.warning500, screen: 'PendingRegistrations', roles: ['admin', 'manager', 'staff', 'technician'] },
    { label: t('menu.billingPay'), icon: CreditCard, color: palette.success500, screen: 'BillingTab', roles: ['admin', 'manager', 'partner', 'staff', 'editor', 'agent', 'technician'] },
    { label: t('menu.unpaidBills'), icon: AlertCircle, color: palette.danger500, screen: 'UnpaidBills', roles: ['admin', 'manager', 'staff', 'agent', 'technician'] },
    { label: t('menu.customerMap'), icon: MapPin, color: palette.brand500, screen: 'MapScreen', roles: ['superadmin', 'admin', 'manager', 'staff', 'agent', 'technician'] },
    { label: t('menu.tickets'), icon: MessageSquare, color: palette.warning500, screen: 'Ticket' },
    { label: t('menu.broadcast'), icon: Megaphone, color: palette.brand500, screen: 'Broadcast', roles: ['admin', 'manager', 'superadmin'] },
    { label: t('menu.pppoeProfiles'), icon: Network, color: palette.brand600, screen: 'PppoeProfiles', roles: ['admin', 'manager'] },
    { label: t('menu.financialReport'), icon: FileText, color: palette.brand500, screen: 'FinancialReport', roles: ['admin', 'manager', 'staff', 'agent', 'technician'] },
    { label: t('menu.routerManagement'), icon: Server, color: palette.accent500, screen: 'RouterManagement', roles: ['admin', 'manager'] },
    { label: t('menu.systemUsers'), icon: Users, color: palette.brand500, screen: 'SystemUsers', roles: ['admin'] },
    { label: t('menu.allCustomersSa'), icon: Shield, color: palette.warning600, screen: 'SuperadminCustomerList', roles: ['superadmin'] },
    { label: t('menu.buroqAcs'), icon: Router, color: palette.success500, screen: 'GenieACS', roles: ['superadmin'] },
  ].filter((item: any) => !item.roles || item.roles.includes(role));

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
      <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
        {items.map((item: any, idx: number) => {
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
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : palette.neutral200,
                  },
                ]}
              >
                <View style={[styles.iconBox, { backgroundColor: `${item.color}20` }]}>
                  <Icon size={24} color={item.color} />
                </View>
                <Text style={[styles.cardLabel, { color: colors.text }]} numberOfLines={2}>
                  {item.label}
                </Text>
              </AnimatedPressable>
            </Animated.View>
          );
        })}
      </ScrollView>
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 14,
    gap: 12,
    paddingBottom: 32,
  },
  cardWrap: {
    width: '48%',
  },
  card: {
    width: '100%',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
});
