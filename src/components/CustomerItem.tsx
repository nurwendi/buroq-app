import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, Text, Image, Platform, Linking, TouchableOpacity } from 'react-native';
import { User, ChevronRight, Clock, Shield, Globe, MessageCircle } from 'lucide-react-native';
import { resolveUrl } from '../utils/url';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { formatBytes } from '../utils/format';
import AnimatedPressable from './AnimatedPressable';

interface CustomerItemProps {
  customer: any;
  onPress: (customer: any) => void;
  index?: number;
}

function CustomerItemComponent({ customer, onPress, index = 0 }: CustomerItemProps) {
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
          backgroundColor: isDark ? 'rgba(18, 22, 42, 0.72)' : colors.card, 
          borderColor: customer.isIsolir 
            ? 'rgba(239, 68, 68, 0.45)' 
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
            <View style={[styles.avatar, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.slate[100], borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : colors.border }]}>
              {customer.avatar ? (
                <Image 
                  source={{ uri: resolveUrl(customer.avatar) }} 
                  style={styles.avatarImage} 
                />
              ) : (
                <User size={22} color={isDark ? '#e2e8f0' : colors.textSecondary} />
              )}
            </View>
            <View style={[styles.statusIndicator, { backgroundColor: isOnline ? '#10b981' : (isDark ? '#64748b' : '#94a3b8'), borderColor: isDark ? '#101426' : colors.card }]} />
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
              <Text style={[styles.username, { color: colors.textSecondary }]} numberOfLines={1}>@{customer.username}</Text>
            )}
            
            <View style={styles.detailsRow}>
              {customer.profile && (
                <View style={[styles.profileBadge, { backgroundColor: isDark ? 'rgba(192, 38, 211, 0.15)' : 'rgba(37, 99, 235, 0.12)', borderColor: isDark ? 'rgba(217, 70, 239, 0.3)' : 'rgba(37, 99, 235, 0.2)' }]}>
                  <Globe size={10} color={isDark ? '#d946ef' : colors.primary} style={{ marginRight: 4 }} />
                  <Text style={[styles.profileText, { color: isDark ? '#d946ef' : colors.primary }]}>{customer.profile}</Text>
                </View>
              )}
              {customer.customer_id && (
                <View style={[styles.idBadge, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.slate[50], borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : colors.border }]}>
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
              style={[styles.waBtn, { backgroundColor: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ecfdf5' }]}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            >
              <MessageCircle size={15} color="#10b981" />
            </TouchableOpacity>
          )}
          <View style={[styles.arrowIcon, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.slate[100] }]}>
            <ChevronRight size={16} color={isDark ? '#cbd5e1' : colors.textSecondary} />
          </View>
        </View>
      </View>

      <View style={[styles.statusFooter, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : colors.slate[50], borderTopColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border }]}>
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
                <Text style={[styles.statValue, { color: '#ef4444' }]}>Rp {Number(customer.nominal).toLocaleString('id-ID')}</Text>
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
    a?.nominal === b?.nominal
  );
});

export default CustomerItem;

const styles = StyleSheet.create({
  container: {
    borderRadius: 22,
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
        elevation: 3,
      },
    }),
  },
  isolirContainer: {
    borderLeftWidth: 4,
    borderLeftColor: '#ef4444',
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
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    marginLeft: 8,
  },
  isolirBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#ef4444',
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
    fontSize: 10,
    fontWeight: '700',
  },
  idBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 0.5,
  },
  idText: {
    fontSize: 10,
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
  statusFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: 1,
    gap: 16,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusFooterText: {
    fontSize: 10,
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
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  statValue: {
    fontSize: 12,
    fontWeight: '800',
  }
});
