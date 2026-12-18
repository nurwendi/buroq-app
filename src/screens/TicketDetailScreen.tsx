import { goBackSafe } from '../utils/goBackSafe';
import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TextInput,
  ActivityIndicator,
  Platform,
  StatusBar,
  Keyboard,
  Animated,
  Dimensions,
} from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { Send } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import apiClient from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import GradientHeader from '../components/GradientHeader';
import { COLORS } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import CyberGlowBackground from '../components/CyberGlowBackground';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { palette, alpha, GOLD_BORDER, GOLD_DIVIDER, TEXT_ON_PRIMARY } from '../theme/palette';
import { useAlert } from '../context/AlertContext';
import { alertButtons } from '../utils/alertButtons';
const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function TicketDetailScreen() {
  const { showAlert } = useAlert();
  const { isDark, colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const ticketId = route.params?.ticketId;
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const [ticket, setTicket] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const flatListRef = useRef<FlatList>(null);
  const pollingRef = useRef<any>(null);
  const inputRef = useRef<TextInput>(null);

  const formatTime = (dateString: string) => {
    try {
      if (!dateString) return '';
      const d = new Date(dateString);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleTimeString(language === 'en' ? 'en-US' : 'id-ID', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  };

  // Track keyboard height using Keyboard API
  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', (e) => {
      setKeyboardHeight(e.endCoordinates.height);
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 150);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const fetchTicketDetails = async () => {
    try {
      const ticketRes = await apiClient.get(`/api/tickets`);
      if (ticketId && Array.isArray(ticketRes.data)) {
        const found = ticketRes.data.find((t: any) => t.id === ticketId);
        if (found) setTicket(found);
      }
    } catch (e) {
      console.error('Failed to fetch ticket details:', e);
    }
  };

  const fetchMessages = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const res = await apiClient.get(`/api/tickets/${ticketId}/messages`);
      if (Array.isArray(res.data)) {
        setMessages(res.data);
      }
    } catch (e) {
      console.error('Failed to fetch messages:', e);
    } finally {
      if (!isSilent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchTicketDetails();
    fetchMessages();
    pollingRef.current = setInterval(() => {
      fetchMessages(true);
    }, 5000);
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [ticketId]);

  const handleSendMessage = async () => {
    if (!replyText.trim()) return;
    setSending(true);
    try {
      await apiClient.post(`/api/tickets/${ticketId}/messages`, {
        message: replyText,
      });
      setReplyText('');
      await fetchMessages(true);
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (e: any) {
      showAlert({ title: t('common.error'), message: e.response?.data?.error || t('tickets.sendError'), type: 'error' });
    } finally {
      setSending(false);
    }
  };

  const handleCloseTicket = async () => {
    showAlert({ title: t('tickets.closeTitle'), message: t('tickets.closeConfirm'), type: 'warning', buttons: alertButtons([
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('tickets.yesClose'),
          style: 'destructive',
          onPress: async () => {
            try {
              await apiClient.patch(`/api/tickets/${ticketId}`, { status: 'closed' });
              showAlert({ title: t('common.success'), message: t('tickets.closeSuccess'), type: 'success' });
              fetchTicketDetails();
              fetchMessages(true);
            } catch (e: any) {
              showAlert({ title: t('common.error'), message: e.response?.data?.error || t('tickets.closeError'), type: 'error' });
            }
          },
        },
      ]) });
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'open': return t('tickets.open');
      case 'in_progress': return t('tickets.inProgress');
      case 'resolved': return t('tickets.resolved');
      case 'closed': return t('tickets.closed');
      default: return status;
    }
  };

  // Footer height: 64px bar + bottom inset
  const FOOTER_HEIGHT = 64 + insets.bottom;

  return (
    <CyberGlowBackground bottomInset={false} style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <GradientHeader
        title={ticket ? ticket.ticketId : t('common.loading')}
        onBackPress={() => goBackSafe(navigation, { name: 'Home', params: { screen: 'DashboardTab' } })}
      />

      {loading && !ticket ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          {/* Ticket Info Card */}
          {ticket && (
            <View style={[styles.ticketInfoCard, { backgroundColor: isDark ? alpha(palette.neutral900, 0.78) : '#ffffff', borderBottomColor: GOLD_DIVIDER }]}>
              <View style={styles.ticketHeaderRow}>
                <Text style={[styles.ticketTitle, { color: colors.text }, { color: colors.text }]}>{ticket.title}</Text>
                <View style={[styles.statusBadge, { backgroundColor: ticket.status === 'closed' ? (isDark ? 'rgba(255,255,255,0.08)' : palette.neutral100) : (isDark ? alpha(palette.brand600, 0.2) : palette.neutral100) }]}>
                  <Text style={[styles.statusText, { color: ticket.status === 'closed' ? colors.textSecondary : (isDark ? palette.brand400 : palette.brand600) }]}>
                    {getStatusLabel(ticket.status)}
                  </Text>
                </View>
              </View>
              <Text style={[styles.ticketDesc, { color: colors.gold }, { color: colors.textSecondary }]}>
                <Text style={{ fontWeight: '700', color: colors.text }}>{t('tickets.descPrefix')}</Text>
                {ticket.description}
              </Text>

              {user?.role === 'customer' && ticket.status !== 'closed' && ticket.status !== 'resolved' && (
                <TouchableOpacity style={[styles.closeTicketBtn, { backgroundColor: isDark ? alpha(palette.danger500, 0.15) : palette.neutral100, borderColor: isDark ? alpha(palette.danger500, 0.35) : GOLD_BORDER }]} onPress={handleCloseTicket}>
                  <Text style={[styles.closeTicketText, isDark && { color: palette.danger400 }]}>{t('tickets.resolveAndCloseBtn')}</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Messages FlatList — padded bottom to not be hidden under input */}
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            style={{ flex: 1 }}
            contentContainerStyle={[
              styles.messagesList,
              { paddingBottom: FOOTER_HEIGHT + keyboardHeight + 8 },
            ]}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const isMe =
                (item.senderType === 'customer' && user?.role === 'customer') ||
                (item.senderType !== 'customer' && user?.role !== 'customer');
              const isSystem = item.senderType === 'system';

              if (isSystem) {
                return (
                  <View style={[styles.systemMessageContainer, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral100, borderColor: GOLD_BORDER, borderWidth: 1 }]}>
                    <Text style={[styles.systemMessageText, { color: colors.gold }, { color: colors.textSecondary }]}>{item.message}</Text>
                  </View>
                );
              }

              return (
                <View style={[styles.messageWrapper, isMe ? styles.messageMe : styles.messageOther]}>
                  <Text style={[styles.senderName, { color: colors.gold }, { color: colors.textSecondary }]}>{item.senderName}</Text>
                  <View style={[styles.messageBubble, isMe ? [styles.bubbleMe, { backgroundColor: colors.primary }] : [styles.bubbleOther, { backgroundColor: isDark ? alpha(palette.neutral900, 0.85) : '#ffffff', borderColor: GOLD_BORDER }]]}>
                    <Text style={[styles.messageText, isMe ? styles.textMe : [styles.textOther, { color: colors.text }, { color: colors.text }]]}>
                      {item.message}
                    </Text>
                  </View>
                  <Text style={[styles.messageTime, { color: colors.textMuted }, { color: colors.textSecondary }]}>{formatTime(item.createdAt)}</Text>
                </View>
              );
            }}
          />

          {/* Floating Input Bar — positioned above keyboard */}
          {ticket && ticket.status !== 'closed' && ticket.status !== 'resolved' ? (
            <View
              style={[
                styles.footerInputRow,
                {
                  bottom: keyboardHeight + insets.bottom,
                  backgroundColor: isDark ? palette.neutral900 : '#ffffff',
                  borderTopColor: GOLD_DIVIDER,
                },
              ]}
            >
              <TextInput
                ref={inputRef}
                style={[styles.textInput, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
                placeholder={t('tickets.replyPlaceholder')}
                value={replyText}
                onChangeText={setReplyText}
                placeholderTextColor={palette.neutral500}
                multiline
                maxLength={1000}
                returnKeyType="send"
                onSubmitEditing={handleSendMessage}
                blurOnSubmit={false}
              />
              <TouchableOpacity
                style={[styles.sendBtn, (!replyText.trim() || sending) && { opacity: 0.5 }]}
                onPress={handleSendMessage}
                disabled={sending || !replyText.trim()}
              >
                {sending ? (
                  <ActivityIndicator color="#ffffff" size="small" />
                ) : (
                  <Send size={18} color="#ffffff" />
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <View style={[styles.closedBanner, { bottom: insets.bottom, backgroundColor: isDark ? palette.neutral900 : palette.neutral100, borderTopColor: GOLD_DIVIDER }]}>
              <Text style={[styles.closedBannerText, { color: colors.gold }, { color: colors.textSecondary }]}>{t('tickets.conversationClosed')}</Text>
            </View>
          )}
        </View>
      )}
    </CyberGlowBackground>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ticketInfoCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: GOLD_DIVIDER,
  },
  ticketHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  ticketTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '800',
  },
  ticketDesc: {
    fontSize: 13,
    color: colors.gold,
    lineHeight: 18,
    marginBottom: 10,
  },
  closeTicketBtn: {
    backgroundColor: palette.neutral100,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    borderRadius: 8,
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  closeTicketText: {
    fontSize: 12,
    fontWeight: '700',
    color: palette.danger500,
  },
  messagesList: {
    padding: 16,
  },
  messageWrapper: {
    marginBottom: 16,
    maxWidth: '80%',
  },
  messageMe: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  messageOther: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  senderName: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.gold,
    marginBottom: 4,
  },
  messageBubble: {
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  bubbleMe: {
    backgroundColor: COLORS.primary,
    borderTopRightRadius: 0,
  },
  bubbleOther: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    borderTopLeftRadius: 0,
  },
  messageText: {
    fontSize: 13,
    lineHeight: 18,
  },
  textMe: {
    color: TEXT_ON_PRIMARY,
  },
  textOther: {
    color: colors.text,
  },
  messageTime: {
    fontSize: 12,
    color: palette.neutral300,
    marginTop: 4,
  },
  systemMessageContainer: {
    backgroundColor: palette.neutral100,
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignSelf: 'center',
    marginVertical: 12,
    maxWidth: '90%',
  },
  systemMessageText: {
    fontSize: 12,
    color: colors.gold,
    textAlign: 'center',
    lineHeight: 16,
    fontWeight: '600',
  },
  footerInputRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: GOLD_DIVIDER,
    alignItems: 'center',
    gap: 8,
    ...Platform.select({
      android: { elevation: 8 },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
      },
    }),
  },
  textInput: {
    flex: 1,
    backgroundColor: palette.neutral50,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 13,
    color: colors.text,
    maxHeight: 100,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closedBanner: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 52,
    backgroundColor: palette.neutral100,
    justifyContent: 'center',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: GOLD_DIVIDER,
  },
  closedBannerText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.gold,
  },
});
