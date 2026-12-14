import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator, 
  RefreshControl,
  TextInput,
  SafeAreaView,
  Platform,
  StatusBar
} from 'react-native';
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

export default function NotificationScreen() {
  const { isDark, colors } = useTheme();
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
      case 'success': return <CheckCircle size={20} color="#10b981" />;
      case 'error': return <XCircle size={20} color="#ef4444" />;
      case 'alert': return <AlertTriangle size={20} color="#f59e0b" />;
      default: return <Info size={20} color="#3b82f6" />;
    }
  };

  const getBadgeStyles = (type: string) => {
    switch (type) {
      case 'success': return { bg: isDark ? 'rgba(16,185,129,0.2)' : '#ecfdf5', text: isDark ? '#34d399' : '#059669' };
      case 'error': return { bg: isDark ? 'rgba(239,68,68,0.2)' : '#fef2f2', text: isDark ? '#f87171' : '#dc2626' };
      case 'alert': return { bg: isDark ? 'rgba(245,158,11,0.2)' : '#fffbeb', text: isDark ? '#fbbf24' : '#d97706' };
      default: return { bg: isDark ? 'rgba(59,130,246,0.2)' : '#eff6ff', text: isDark ? '#60a5fa' : '#2563eb' };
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
        role={user?.role?.toUpperCase()}
        userAvatar={resolveUrl(user?.avatar)}
        onBackPress={navigation.canGoBack() ? () => navigation.goBack() : undefined}
        rightElement={
          unreadCount > 0 ? (
            <TouchableOpacity onPress={markAllRead} style={[styles.iconButton, { backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : '#eff6ff', borderColor: isDark ? 'rgba(255,255,255,0.2)' : '#dbeafe' }]}>
              <CheckCheck size={22} color={isDark ? '#ffffff' : '#2563eb'} />
            </TouchableOpacity>
          ) : undefined
        }
      />

      <View style={[styles.filtersWrapper, { backgroundColor: isDark ? 'rgba(16, 20, 38, 0.6)' : '#ffffff', borderBottomColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#f1f5f9' }]}>
        <View style={[styles.searchContainer, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#f1f5f9' }]}>
          <Search size={18} color="#94a3b8" />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder={t('notifications.searchPlaceholder')}
            value={searchTerm}
            onChangeText={setSearchTerm}
            placeholderTextColor="#94a3b8"
          />
        </View>

        <View style={[styles.tabContainer, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9' }]}>
          {['all', 'unread', 'read'].map((f) => (
            <TouchableOpacity 
              key={f} 
              onPress={() => setActiveFilter(f)}
              style={[styles.tab, activeFilter === f && [styles.activeTab, { backgroundColor: isDark ? 'rgba(217, 70, 239, 0.2)' : '#ffffff' }]]}
            >
              <Text style={[styles.tabText, { color: colors.textSecondary }, activeFilter === f && { color: colors.primary }]}>
                {f === 'all' ? t('notifications.all') : f === 'unread' ? t('notifications.unread') : t('notifications.read')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>{t('notifications.loading')}</Text>
        </View>
      ) : filteredNotifications.length === 0 ? (
        <ScrollView 
          contentContainerStyle={styles.emptyContainer}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <Bell size={64} color={isDark ? '#334155' : '#cbd5e1'} />
          <Text style={[styles.emptyTitle, { color: isDark ? '#f8fafc' : '#0f172a' }]}>{t('notifications.noNotifications')}</Text>
          <Text style={styles.emptySubtitle}>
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
                      ? (isDark ? 'rgba(37, 99, 235, 0.14)' : '#f8faff')
                      : (isDark ? 'rgba(16, 20, 38, 0.72)' : '#ffffff'),
                    borderColor: !n.isRead
                      ? (isDark ? 'rgba(59, 130, 246, 0.4)' : '#dbeafe')
                      : (isDark ? 'rgba(255, 255, 255, 0.1)' : '#e2e8f0'),
                  },
                  isExpanded && styles.expandedCard
                ]}
                onPress={() => toggleExpand(n.id, n.isRead)}
                activeOpacity={0.7}
              >
                <View style={styles.cardHeader}>
                  <View style={[styles.cardIcon, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#f8fafc' }]}>
                    {getTypeIcon(n.notification?.type)}
                  </View>
                  <View style={styles.cardInfo}>
                    <View style={styles.cardHeaderMain}>
                      <Text style={[styles.cardTitle, { color: colors.textSecondary }, !n.isRead && [styles.unreadText, { color: colors.text }]]} numberOfLines={1}>
                        {n.notification?.title || t('notifications.system')}
                      </Text>
                      <View style={[styles.typeBadge, { backgroundColor: badge.bg }]}>
                        <Text style={[styles.typeBadgeText, { color: badge.text }]}>
                          {n.notification?.type || 'info'}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.timeRow}>
                      <Clock size={12} color="#94a3b8" />
                      <Text style={styles.timeText}>{new Date(n.notification?.createdAt).toLocaleString()}</Text>
                    </View>
                  </View>
                </View>

                <Text style={[styles.message, { color: isDark ? '#cbd5e1' : '#64748b' }]} numberOfLines={isExpanded ? undefined : 3}>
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
                      borderRadius: 10,
                      marginBottom: 14,
                      backgroundColor: isDark ? 'rgba(217, 70, 239, 0.18)' : '#eff6ff',
                      borderWidth: 1,
                      borderColor: isDark ? 'rgba(217, 70, 239, 0.35)' : '#dbeafe',
                    }}
                    onPress={() => {
                      if (!n.isRead) markRead(n.id);
                      if (n.notification?.ticketId) {
                        navigation.navigate('TicketDetail', { ticketId: n.notification.ticketId });
                      } else {
                        navigation.navigate('PendingRegistrations');
                      }
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary }}>
                      {n.notification?.ticketId ? t('notifications.openTicket') : t('notifications.openApproval')}
                    </Text>
                    <ChevronRight size={14} color={colors.primary} />
                  </TouchableOpacity>
                )}

                <View style={[styles.cardFooter, { borderTopColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#f1f5f9' }]}>
                  <View style={styles.senderBox}>
                    {n.notification?.sender?.avatar ? (
                      <View style={[styles.avatarMini, { backgroundColor: isDark ? '#334155' : '#e2e8f0' }]} />
                    ) : (
                      <View style={[styles.initialsMini, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.2)' : '#eff6ff' }]}>
                        <Text style={[styles.initialsMiniText, { color: isDark ? '#60a5fa' : '#2563eb' }]}>
                          {(n.notification?.sender?.fullName || 'S')[0]}
                        </Text>
                      </View>
                    )}
                    <Text style={styles.senderName}>
                      {n.notification?.sender?.fullName || t('notifications.system')}
                    </Text>
                  </View>
                  
                  {!n.isRead ? (
                    <TouchableOpacity onPress={() => markRead(n.id)} style={styles.markReadBtn}>
                      <Text style={styles.markReadText}>{t('notifications.markAsRead')}</Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={styles.readIndicator}>{isExpanded ? t('common.close') : t('notifications.readMore')}</Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#dbeafe',
  },
  filtersWrapper: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'transparent',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(148, 163, 184, 0.15)',
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 52,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 15,
    color: '#0f172a',
    fontWeight: '600',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(148, 163, 184, 0.15)',
    padding: 4,
    borderRadius: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 12,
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
    color: '#64748b',
    letterSpacing: 0.2,
  },
  activeTabText: {
    color: '#2563eb',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#94a3b8',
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
    fontWeight: '900',
    color: '#0f172a',
    marginTop: 20,
    letterSpacing: -0.5,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#94a3b8',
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
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1.2,
    borderColor: 'rgba(148, 163, 184, 0.15)',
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
    borderColor: '#dbeafe',
    backgroundColor: '#f8faff',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.15)',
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
    color: '#475569',
    flex: 1,
    marginRight: 10,
    letterSpacing: -0.2,
  },
  unreadText: {
    color: '#0f172a',
    fontWeight: '800',
  },
  expandedCard: {
    borderColor: '#3b82f6',
    borderWidth: 2,
    backgroundColor: 'transparent',
  },
  typeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  timeText: {
    fontSize: 11,
    color: '#94a3b8',
    marginLeft: 4,
    fontWeight: '600',
  },
  message: {
    fontSize: 14,
    color: '#64748b',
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
    borderTopColor: '#f1f5f9',
  },
  senderBox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  initialsMini: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  initialsMiniText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#2563eb',
  },
  avatarMini: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#e2e8f0',
    marginRight: 10,
  },
  senderName: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '700',
  },
  markReadBtn: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    backgroundColor: '#2563eb',
    borderRadius: 12,
  },
  markReadText: {
    fontSize: 12,
    color: '#ffffff',
    fontWeight: '800',
  },
  readIndicator: {
    fontSize: 12,
    color: '#3b82f6',
    fontWeight: '700',
  }
});
