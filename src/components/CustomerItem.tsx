import { LITE_MODE } from '../utils/liteMode';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, Text, Image, Platform, Linking } from 'react-native';
import TouchableOpacity from './TouchableScale';
import { User, ChevronRight, Clock, Shield, Globe, MessageCircle, Signal, Receipt, Banknote } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { resolveUrl } from '../utils/url';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { formatBytes } from '../utils/format';
import AnimatedPressable from './AnimatedPressable';

import { palette, alpha, GOLD_BORDER, GOLD_DIVIDER } from '../theme/palette';
interface CustomerItemProps {
  customer: any;
  onPress: (customer: any) => void;
  index?: number;
}

function CustomerItemComponent({ customer, onPress, index = 0 }: CustomerItemProps) {
  const navigation = useNavigation<any>();
  const { t } = useLanguage();
  const { colors, isDark } = useTheme();
  const isOnline = !!customer.isOnline; 
  const hasDifferentUsername = customer.name && customer.username && customer.name.toLowerCase() !== customer.username.toLowerCase();
  const enterAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(enterAnim, {
      toValue: 1,
      delay: Math.min(index, 8) * 30,
      speed: 20,
      bounciness: 6,
      useNativeDriver: true,
    }).start();
  }, [enterAnim, index]);

  const translateY = enterAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 0],
  });

  return (
    <Animated.View style={{ opacity: enterAnim, transform: [{ translateY }] }}>
    <AnimatedPressable 
      style={[
        styles.container, 
        { 
          backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : colors.card, 
          borderColor: customer.isIsolir 
            ? alpha(palette.danger500, 0.45) 
            : isDark 
            ? 'rgba(255, 255, 255, 0.12)' 
            : colors.border 
        },
        customer.isIsolir && styles.isolirContainer
      ]} 
      onPress={() => onPress(customer)} 
    >
      <View style={styles.topRow}>
        <View style={styles.left}>
          <View style={styles.avatarContainer}>
            <View style={[styles.avatar, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.slate[100], borderColor: isDark ? GOLD_BORDER : colors.border }]}>
              {customer.avatar ? (
                <Image 
                  source={{ uri: resolveUrl(customer.avatar) }} 
                  style={styles.avatarImage} 
                />
              ) : (
                <User size={22} color={colors.textSecondary} />
              )}
            </View>
            <View style={[styles.statusIndicator, { backgroundColor: isOnline ? palette.success500 : (isDark ? palette.brand600 : palette.brand600), borderColor: isDark ? palette.neutral900 : colors.card }]} />
          </View>
          <View style={styles.info}>
            <View style={styles.nameRow}>
               <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{customer.name || customer.username}</Text>
               {customer.isIsolir && (
                 <View style={styles.isolirBadge}>
                   <Text style={styles.isolirBadgeText}>ISOLIR</Text>
                 </View>
               )}
            </View>
            {hasDifferentUsername && (
              <Text style={[styles.username, { color: colors.textSecondary }]} numberOfLines={1}>{customer.username}</Text>
            )}
            
            <View style={styles.detailsRow}>
              {customer.profile && (
                <View style={[styles.profileBadge, { backgroundColor: isDark ? alpha(palette.brand600, 0.15) : alpha(palette.brand600, 0.12), borderColor: isDark ? alpha(palette.brand500, 0.3) : alpha(palette.brand600, 0.2) }]}>
                  <Globe size={10} color={colors.gold} style={{ marginRight: 4 }} />
                  <Text style={[styles.profileText, { color: colors.gold }]}>{customer.profile}</Text>
                </View>
              )}
              {customer.customer_id && (
                <View style={[styles.idBadge, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.slate[50], borderColor: isDark ? GOLD_BORDER : colors.border }]}>
                  <Text style={[styles.idText, { color: colors.textSecondary }]}>ID: {customer.customer_id}</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        <View style={styles.right}>
          {!!customer.phone && (
            <TouchableOpacity
              onPress={() => {
                const raw = String(customer.phone).replace(/[^0-9]/g, '');
                const wa = raw.startsWith('0') ? `62${raw.slice(1)}` : raw;
                Linking.openURL(`https://wa.me/${wa}`).catch(() => {});
              }}
              style={[styles.waBtn, { backgroundColor: isDark ? alpha(palette.success500, 0.16) : palette.neutral50 }]}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            >
              <MessageCircle size={15} color={palette.success500} />
            </TouchableOpacity>
          )}
          {Number((customer as any).unpaidCount || 0) > 0 && (
            <TouchableOpacity
              onPress={() => navigation.navigate('PaymentForm', { customer })}
              accessibilityLabel={`Bayar tagihan ${customer.name || customer.username}`}
              style={[styles.payBtn, { backgroundColor: colors.primary }]}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            >
              <Banknote size={14} color={colors.textOnPrimary} />
              <Text style={[styles.payBtnText, { color: colors.textOnPrimary }]}>Bayar</Text>
            </TouchableOpacity>
          )}
          <View style={[styles.arrowIcon, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.slate[100] }]}>
            <ChevronRight size={16} color={colors.textSecondary} />
          </View>
        </View>
      </View>

      <View style={[styles.statusFooter, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : colors.slate[50], borderTopColor: isDark ? GOLD_DIVIDER : colors.border }]}>
         <View style={styles.statusItem}>
            <Clock size={12} color={colors.textSecondary} style={{ marginRight: 4 }} />
            <Text style={[styles.statusFooterText, { color: colors.textSecondary }]}>
               {isOnline ? (customer.uptime || 'Online') : (customer.last_logout ? `Offline: ${customer.last_logout}` : 'Offline')}
            </Text>
         </View>
         {customer.ip && (
            <View style={styles.statusItem}>
               <Shield size={12} color={colors.textSecondary} style={{ marginRight: 4 }} />
               <Text style={[styles.statusFooterText, { color: colors.textSecondary }]}>{customer.ip}</Text>
            </View>
         )}
         {typeof (customer as any).rxPower === 'number' && (() => {
            const rx = (customer as any).rxPower as number;
            // Redaman ONT: > -25 dBm bagus, -25 s/d -27 cukup, < -27 buruk
            const c = rx > -25 ? (isDark ? palette.success400 : palette.success700) : rx >= -27 ? (isDark ? palette.warning400 : palette.warning700) : (isDark ? palette.danger400 : palette.danger700);
            return (
              <View style={styles.statusItem}>
                <Signal size={12} color={c} style={{ marginRight: 4 }} />
                <Text style={[styles.statusFooterText, { color: c, fontWeight: '700' }]}>{rx.toFixed(1)} dBm</Text>
              </View>
            );
         })()}
         {(() => {
            const n = Number((customer as any).unpaidCount || 0);
            const c = n > 0 ? (isDark ? palette.danger400 : palette.danger700) : (isDark ? palette.success400 : palette.success700);
            return (
              <View style={styles.statusItem}>
                <Receipt size={12} color={c} style={{ marginRight: 4 }} />
                <Text style={[styles.statusFooterText, { color: c, fontWeight: '700' }]}>{n > 0 ? `Tunggakan ${n} bulan` : 'Lunas'}</Text>
              </View>
            );
         })()}
      </View>

      {(customer.upload_bytes !== undefined || customer.download_bytes !== undefined || customer.nominal) && (
        <View style={[styles.statsRow, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : colors.slate[50] }]}>
           <View style={styles.statItem}>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>DOWNLOAD</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>{formatBytes(customer.download_bytes || 0)}</Text>
           </View>
           <View style={styles.statItem}>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>UPLOAD</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>{formatBytes(customer.upload_bytes || 0)}</Text>
           </View>
           {customer.nominal && (
             <View style={styles.statItem}>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>TAGIHAN</Text>
                <Text style={[styles.statValue, { color: palette.danger500 }]}>Rp {Number(customer.nominal).toLocaleString('id-ID')}</Text>
             </View>
           )}
        </View>
      )}
    </AnimatedPressable>
    </Animated.View>
  );
}

const CustomerItem = React.memo(CustomerItemComponent, (prev, next) => {
  const a = prev.customer;
  const b = next.customer;
  return (
    a?.username === b?.username &&
    a?.name === b?.name &&
    a?.isOnline === b?.isOnline &&
    a?.isIsolir === b?.isIsolir &&
    a?.uptime === b?.uptime &&
    a?.ipAddress === b?.ipAddress &&
    a?.ip === b?.ip &&
    a?.profile === b?.profile &&
    a?.profileName === b?.profileName &&
    a?.avatar === b?.avatar &&
    a?.download_bytes === b?.download_bytes &&
    a?.upload_bytes === b?.upload_bytes &&
    a?.nominal === b?.nominal &&
    (a as any)?.unpaidCount === (b as any)?.unpaidCount &&
    (a as any)?.rxPower === (b as any)?.rxPower
  );
});

export default CustomerItem;

const styles = StyleSheet.create({
  container: {
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
      },
      android: {
        elevation: LITE_MODE ? 0 : 3, // mode ringan: tanpa bayangan
      },
    }),
  },
  isolirContainer: {
    borderLeftWidth: 4,
    borderLeftColor: palette.danger500,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 14,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  statusIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 13,
    height: 13,
    borderRadius: 6.5,
    borderWidth: 2,
  },
  info: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  username: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  isolirBadge: {
    backgroundColor: alpha(palette.danger500, 0.15),
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    marginLeft: 8,
  },
  isolirBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: palette.danger500,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  profileBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 0.5,
  },
  profileText: {
    fontSize: 12,
    fontWeight: '700',
  },
  idBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 0.5,
  },
  idText: {
    fontSize: 12,
    fontWeight: '700',
  },
  right: {
    paddingLeft: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  waBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrowIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  payBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, minHeight: 32, borderRadius: 6, marginRight: 6 },
  payBtnText: { fontSize: 12, fontWeight: '800' },
  statusFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: 1,
    flexWrap: 'wrap',
    columnGap: 14,
    rowGap: 4,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusFooterText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
  },
  statItem: {
    flex: 1,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  statValue: {
    fontSize: 12,
    fontWeight: '800',
  }
});
