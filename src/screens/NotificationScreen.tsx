import BottomSearchDock from '../components/BottomSearchDock';
import React, { useMemo, useState, useEffect } from 'react';
import { roleLabel } from '../utils/roleLabel';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  SafeAreaView,
  Platform,
  StatusBar,
} from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { 
  ArrowLeft, 
  Bell, 
  Clock, 
  Check, 
  CheckCircle, 
  AlertTriangle, 
  XCircle, 
  Info, 
  Search,
  Filter,
  CheckCheck,
  ChevronRight
} from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import apiClient from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import GradientHeader from '../components/GradientHeader';
import { useTheme } from '../context/ThemeContext';
import CyberGlowBackground from '../components/CyberGlowBackground';
import { resolveUrl } from '../utils/url';

import { palette, alpha, GOLD_BORDER, GOLD_DIVIDER, TEXT_ON_PRIMARY } from '../theme/palette';
import { resolveNotificationTarget } from '../navigation/navigationRef';
export default function NotificationScreen() {
  const { isDark, colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { t } = useLanguage();
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all'); // all, unread, read
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedNotifId, setSelectedNotifId] = useState<string | null>(null);

  const fetchNotifications = async () => {
    try {
      const res = await apiClient.get('/api/notifications?limit=100');
      if (Array.isArray(res.data)) {
        setNotifications(res.data);
        return res.data;
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
    return [];
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    const targetRecipientId = route.params?.recipientId;
    const targetNotificationId = route.params?.notificationId;
    const targetTitle = route.params?.title;
    const targetTs = route.params?.ts;

    if (!targetRecipientId && !targetNotificationId && !targetTitle && !targetTs) {
      return;
    }

    setActiveFilter('all');
    setSearchTerm('');

    (async () => {
      const list = await fetchNotifications();
      const source = list.length > 0 ? list : notifications;
      const matched =
        source.find((n: any) => targetRecipientId && String(n.id) === String(targetRecipientId)) ||
        source.find((n: any) => targetNotificationId && String(n.notification?.id) === String(targetNotificationId)) ||
        source.find((n: any) => targetTitle && n.notification?.title === targetTitle) ||
        source[0];

      if (matched) {
        setSelectedNotifId(matched.id);
        if (!matched.isRead) {
          markRead(matched.id);
        }
      }
    })();
  }, [route.params?.ts, route.params?.recipientId, route.params?.notificationId]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchNotifications();
  };

  const markRead = async (recipientId: string) => {
    try {
      await apiClient.post('/api/notifications/read', { recipientId });
      setNotifications(prev => prev.map(n => n.id === recipientId ? { ...n, isRead: true } : n));
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
  };

  const markAllRead = async () => {
    try {
      await apiClient.post('/api/notifications/read', { all: true });
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'success': return <CheckCircle size={20} color={palette.success500} />;
      case 'error': return <XCircle size={20} color={palette.danger500} />;
      case 'alert': return <AlertTriangle size={20} color={palette.warning500} />;
      default: return <Info size={20} color={colors.gold} />;
    }
  };

  const getBadgeStyles = (type: string) => {
    switch (type) {
      case 'success': return { bg: isDark ? alpha(palette.success500, 0.2) : palette.neutral50, text: colors.successText };
      case 'error': return { bg: isDark ? alpha(palette.danger500, 0.2) : palette.neutral100, text: colors.dangerText };
      case 'alert': return { bg: isDark ? alpha(palette.warning500, 0.2) : palette.neutral50, text: colors.warningText };
      default: return { bg: isDark ? alpha(palette.brand500, 0.2) : palette.neutral100, text: colors.gold };
    }
  };

  const filteredNotifications = notifications.filter(n => {
    if (activeFilter === 'unread') return !n.isRead;
    if (activeFilter === 'read') return n.isRead;
    return true;
  }).filter(n => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      n.notification?.title?.toLowerCase().includes(search) || 
      n.notification?.message?.toLowerCase().includes(search)
    );
  });

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const toggleExpand = (id: string, isRead: boolean) => {
    if (selectedNotifId === id) {
      setSelectedNotifId(null);
    } else {
      setSelectedNotifId(id);
      if (!isRead) {
        markRead(id);
      }
    }
  };

  return (
    <CyberGlowBackground style={styles.container}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
      <GradientHeader 
        title={t('notifications.title')}
        subtitle={unreadCount > 0 ? `${unreadCount} ${t('notifications.unreadSuffix') || 'unread'}` : t('notifications.allCaughtUp')}
        role={roleLabel(user?.role, true)}
        userAvatar={resolveUrl(user?.avatar)}
        onBackPress={navigation.canGoBack() ? () => navigation.goBack() : undefined}
        rightElement={
          unreadCount > 0 ? (
            <TouchableOpacity onPress={markAllRead} style={[styles.iconButton, { backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : palette.neutral100, borderColor: isDark ? GOLD_BORDER : palette.brand100 }]}>
              <CheckCheck size={22} color={isDark ? '#ffffff' : palette.brand600} />
            </TouchableOpacity>
          ) : undefined
        }
      />

      <View style={[styles.filtersWrapper, { backgroundColor: isDark ? alpha(palette.neutral900, 0.6) : '#ffffff', borderBottomColor: GOLD_DIVIDER }]}>

        <View style={[styles.tabContainer, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : palette.neutral100 }]}>
          {['all', 'unread', 'read'].map((f) => (
            <TouchableOpacity 
              key={f} 
              onPress={() => setActiveFilter(f)}
              style={[styles.tab, activeFilter === f && [styles.activeTab, { backgroundColor: isDark ? alpha(palette.brand500, 0.2) : '#ffffff' }]]}
            >
              <Text style={[styles.tabText, { color: colors.gold }, { color: colors.textSecondary }, activeFilter === f && { color: colors.gold }]}>
                {f === 'all' ? t('notifications.all') : f === 'unread' ? t('notifications.unread') : t('notifications.read')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.gold} />
          <Text style={[styles.loadingText, { color: colors.gold }, { color: colors.gold }]}>{t('notifications.loading')}</Text>
        </View>
      ) : filteredNotifications.length === 0 ? (
        <ScrollView 
          contentContainerStyle={styles.emptyContainer}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <Bell size={64} color={colors.gold} />
          <Text style={[styles.emptyTitle, { color: colors.text }, { color: colors.text }]}>{t('notifications.noNotifications')}</Text>
          <Text style={[styles.emptySubtitle, { color: colors.gold }, { color: colors.gold }]}>
            {searchTerm ? t('notifications.noSearchFound') : t('notifications.noNewNews')}
          </Text>
        </ScrollView>
      ) : (
        <ScrollView 
          style={styles.list}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {filteredNotifications.map((n) => {
            const badge = getBadgeStyles(n.notification?.type);
            const isExpanded = selectedNotifId === n.id;
            return (
              <TouchableOpacity 
                key={n.id} 
                style={[
                  styles.card,
                  {
                    backgroundColor: !n.isRead
                      ? (isDark ? alpha(palette.brand600, 0.14) : palette.neutral50)
                      : (colors.card),
                    borderColor: !n.isRead
                      ? (isDark ? alpha(palette.brand500, 0.4) : palette.brand100)
                      : (isDark ? 'rgba(255, 255, 255, 0.1)' : palette.neutral200),
                  },
                  isExpanded && styles.expandedCard
                ]}
                onPress={() => toggleExpand(n.id, n.isRead)}
                activeOpacity={0.7}
              >
                <View style={styles.cardHeader}>
                  <View style={[styles.cardIcon, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : palette.neutral50 }]}>
                    {getTypeIcon(n.notification?.type)}
                  </View>
                  <View style={styles.cardInfo}>
                    <View style={styles.cardHeaderMain}>
                      <Text style={[styles.cardTitle, { color: colors.gold }, { color: colors.textSecondary }, !n.isRead && [styles.unreadText, { color: colors.text }, { color: colors.text }]]} numberOfLines={1}>
                        {n.notification?.title || t('notifications.system')}
                      </Text>
                      <View style={[styles.typeBadge, { backgroundColor: badge.bg }]}>
                        <Text style={[styles.typeBadgeText, { color: badge.text }]}>
                          {n.notification?.type || 'info'}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.timeRow}>
                      <Clock size={12} color={colors.gold} />
                      <Text style={[styles.timeText, { color: colors.gold }, { color: colors.gold }]}>{new Date(n.notification?.createdAt).toLocaleString('id-ID')}</Text>
                    </View>
                  </View>
                </View>

                <Text style={[styles.message, { color: colors.gold }, { color: isDark ? palette.neutral300 : palette.brand600 }]} numberOfLines={isExpanded ? undefined : 3}>
                  {n.notification?.message}
                </Text>

                {(n.notification?.ticketId || /pendaftaran baru|permintaan edit|permintaan hapus/i.test(n.notification?.title || '')) && (
                  <TouchableOpacity
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      alignSelf: 'flex-start',
                      gap: 6,
                      paddingVertical: 7,
                      paddingHorizontal: 12,
                      borderRadius: 6,
                      marginBottom: 14,
                      backgroundColor: isDark ? alpha(palette.brand500, 0.18) : palette.neutral100,
                      borderWidth: 1,
                      borderColor: isDark ? alpha(palette.brand500, 0.35) : palette.brand100,
                    }}
                    onPress={() => {
                      if (!n.isRead) markRead(n.id);
                      const target = resolveNotificationTarget(n.notification || {}, n.notification?.title, n.notification?.message);
                      navigation.navigate(target?.screen || 'PendingRegistrations', target?.params);
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '800', color: colors.gold }}>
                      {n.notification?.ticketId ? t('notifications.openTicket') : t('notifications.openApproval')}
                    </Text>
                    <ChevronRight size={14} color={colors.gold} />
                  </TouchableOpacity>
                )}

                <View style={[styles.cardFooter, { borderTopColor: GOLD_DIVIDER }]}>
                  <View style={styles.senderBox}>
                    {n.notification?.sender?.avatar ? (
                      <View style={[styles.avatarMini, { backgroundColor: isDark ? palette.brand900 : palette.neutral200 }]} />
                    ) : (
                      <View style={[styles.initialsMini, { backgroundColor: isDark ? alpha(palette.brand500, 0.2) : palette.neutral100 }]}>
                        <Text style={[styles.initialsMiniText, { color: colors.gold }, { color: colors.gold }]}>
                          {(n.notification?.sender?.fullName || 'S')[0]}
                        </Text>
                      </View>
                    )}
                    <Text style={[styles.senderName, { color: colors.gold }, { color: colors.gold }]}>
                      {n.notification?.sender?.fullName || t('notifications.system')}
                    </Text>
                  </View>
                  
                  {!n.isRead ? (
                    <TouchableOpacity onPress={() => markRead(n.id)} style={styles.markReadBtn}>
                      <Text style={styles.markReadText}>{t('notifications.markAsRead')}</Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={[styles.readIndicator, { color: colors.gold }, { color: colors.gold }]}>{isExpanded ? t('common.close') : t('notifications.readMore')}</Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
      {/* Pencarian di bawah: naik mengikuti keyboard */}
      <BottomSearchDock>
        <View style={[styles.searchContainer, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral100 }]}>
          <Search size={18} color={colors.gold} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }, { color: colors.text }]}
            placeholder={t('notifications.searchPlaceholder')}
            value={searchTerm}
            onChangeText={setSearchTerm}
            placeholderTextColor={palette.neutral500}
          />
        </View>
      </BottomSearchDock>
    </CyberGlowBackground>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: palette.neutral100,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: palette.brand100,
  },
  filtersWrapper: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'transparent',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: alpha(palette.brand400, 0.15),
    borderRadius: 6,
    paddingHorizontal: 16,
    height: 52,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 15,
    color: colors.text,
    fontWeight: '600',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: alpha(palette.brand400, 0.15),
    padding: 4,
    borderRadius: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6,
  },
  activeTab: {
    backgroundColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.gold,
    letterSpacing: 0.2,
  },
  activeTabText: {
    color: colors.gold,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: colors.gold,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 100,
    paddingTop: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    marginTop: 20,
    letterSpacing: -0.5,
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.gold,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 20,
    fontWeight: '500',
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: 20,
  },
  card: {
    backgroundColor: 'transparent',
    borderRadius: 6,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1.2,
    borderColor: alpha(palette.brand400, 0.15),
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.03,
        shadowRadius: 10,
      },
      android: {
        elevation: 1.5,
      },
    }),
  },
  unreadCard: {
    borderColor: palette.brand100,
    backgroundColor: palette.neutral50,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: alpha(palette.brand400, 0.15),
  },
  cardInfo: {
    flex: 1,
  },
  cardHeaderMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.gold,
    flex: 1,
    marginRight: 10,
    letterSpacing: -0.2,
  },
  unreadText: {
    color: colors.text,
    fontWeight: '800',
  },
  expandedCard: {
    borderColor: palette.brand500,
    borderWidth: 2,
    backgroundColor: 'transparent',
  },
  typeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  typeBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  timeText: {
    fontSize: 12,
    color: colors.gold,
    marginLeft: 4,
    fontWeight: '600',
  },
  message: {
    fontSize: 14,
    color: colors.gold,
    lineHeight: 22,
    marginBottom: 20,
    fontWeight: '500',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: GOLD_DIVIDER,
  },
  senderBox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  initialsMini: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: palette.neutral100,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  initialsMiniText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.gold,
  },
  avatarMini: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: palette.neutral200,
    marginRight: 10,
  },
  senderName: {
    fontSize: 12,
    color: colors.gold,
    fontWeight: '700',
  },
  markReadBtn: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    backgroundColor: palette.brand600,
    borderRadius: 6,
  },
  markReadText: {
    fontSize: 12,
    color: TEXT_ON_PRIMARY,
    fontWeight: '800',
  },
  readIndicator: {
    fontSize: 12,
    color: colors.gold,
    fontWeight: '700',
  }
});
