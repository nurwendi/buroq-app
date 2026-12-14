import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  Keyboard,
  BackHandler,
  Modal,
  StatusBar,
  RefreshControl,
  AppState,
  LayoutAnimation,
  UIManager} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ArrowLeft,
  Pin,
  Users,
  Send,
  MessageCircle,
  Image as ImageIcon,
  Camera,
  Search,
  Eye,
  EyeOff,
  Clock,
  Reply,
  Trash2,
  X,
  Plus,
  Info,
  ChevronDown,
} from 'lucide-react-native';
import apiClient from '../api/client';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { resolveUrl } from '../utils/url';

import { palette, alpha } from '../theme/palette';
import { useAlert } from '../context/AlertContext';
import { alertButtons } from '../utils/alertButtons';
interface ChatUser {
  id: string;
  username: string;
  fullName?: string;
  role: string;
  isTechnician?: boolean;
  avatar?: string | null;
}

interface ChatMessageReply {
  id: string;
  content: string;
  imageUrl?: string | null;
  senderId: string;
  sender?: ChatUser;
}

interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  content: string;
  imageUrl?: string | null;
  replyToId?: string | null;
  replyTo?: ChatMessageReply | null;
  createdAt: string;
  sender?: ChatUser;
}

interface ChatRoom {
  id: string;
  name: string;
  isGroup: boolean;
  isPinned: boolean;
  avatar?: string | null;
  otherUser?: ChatUser | null;
  otherLastReadAt?: string | null;
  memberCount: number;
  members?: ChatUser[];
  unreadCount: number;
  updatedAt?: string;
  lastMessage?: {
    id?: string;
    content: string;
    imageUrl?: string | null;
    createdAt: string;
    sender?: ChatUser;
  } | null;
}

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const SENDER_NAME_COLORS = [
  palette.success600,
  palette.brand500,
  palette.warning500,
  palette.brand500,
  palette.brand500,
  palette.danger500,
  palette.success500,
];

const AVATAR_BG_COLORS = [
  palette.success600,
  palette.brand600,
  palette.brand600,
  palette.brand600,
  palette.warning600,
  palette.accent600,
  palette.brand700,
];

function hashColor(seed: string, palette: string[]) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) | 0;
  }
  return palette[Math.abs(h) % palette.length];
}

export default function ChatScreen() {
  const { showAlert } = useAlert();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { isDark, colors } = useTheme();
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const isEn = language === 'en';

  // App Theme Palette (matching Buroq Manager glassmorphic design)
  const wa = useMemo(
    () => ({
      headerBg: isDark ? palette.neutral900 : palette.brand800,
      headerText: '#ffffff',
      headerSub: isDark ? palette.brand400 : 'rgba(255,255,255,0.82)',
      listBg: colors.background || (isDark ? palette.neutral950 : palette.neutral50),
      rowHover: isDark ? alpha(palette.neutral800, 0.7) : palette.neutral100,
      divider: colors.border || (isDark ? 'rgba(255,255,255,0.08)' : palette.neutral200),
      chatCanvas: colors.background || (isDark ? palette.neutral950 : palette.neutral100),
      myBubble: isDark ? palette.brand900 : palette.brand600,
      otherBubble: colors.card || (isDark ? palette.neutral900 : '#ffffff'),
      textPrimary: colors.text || (isDark ? palette.neutral50 : palette.neutral900),
      textSecondary: colors.textMuted || (isDark ? palette.brand400 : palette.brand600),
      inputRowBg: isDark ? palette.neutral900 : '#ffffff',
      inputPillBg: isDark ? palette.neutral800 : palette.neutral100,
      quoteBg: isDark ? 'rgba(0,0,0,0.28)' : alpha(palette.neutral900, 0.06),
      dateChipBg: isDark ? palette.neutral800 : 'rgba(255,255,255,0.95)',
      accent: colors.primary || palette.brand500,
      unreadBadge: palette.danger500,
      readTick: palette.accent500,
      sentTick: isDark ? alpha(palette.neutral50, 0.65) : 'rgba(255,255,255,0.75)',
      chipBg: isDark ? palette.neutral800 : palette.neutral200,
      chipActiveBg: isDark ? alpha(palette.brand500, 0.22) : palette.brand100,
      chipActiveText: isDark ? palette.brand400 : palette.brand700,
    }),
    [isDark, colors]
  );

  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [teamMembers, setTeamMembers] = useState<ChatUser[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [otherLastReadAt, setOtherLastReadAt] = useState<string | null>(null);
  const [inputText, setInputText] = useState('');
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [actionMessage, setActionMessage] = useState<ChatMessage | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [dockTab, setDockTab] = useState<'chat' | 'contacts'>('chat');
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [contactSearch, setContactSearch] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'unread' | 'groups' | 'contacts'>('all');

  const [loadingRooms, setLoadingRooms] = useState(true);
  const [refreshingRooms, setRefreshingRooms] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [showScrollDown, setShowScrollDown] = useState(false);

  const flatListRef = useRef<FlatList>(null);
  const inputRef = useRef<TextInput>(null);
  const handledInitialRoomRef = useRef<string | null>(null);
  const lastMsgTimeRef = useRef<string | null>(null);

  // Keyboard listener for edge-to-edge Android & iOS
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height);
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 120);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleExitScreen = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Home');
    }
  }, [navigation]);

  // Android physical Back button: exit conversation room -> chat list -> previous screen
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (previewImage) {
        setPreviewImage(null);
        return true;
      }
      if (actionMessage) {
        setActionMessage(null);
        return true;
      }
      if (showInfoModal) {
        setShowInfoModal(false);
        return true;
      }
      if (showNewChatModal) {
        setShowNewChatModal(false);
        return true;
      }
      if (selectedRoom) {
        Keyboard.dismiss();
        setSelectedRoom(null);
        setReplyingTo(null);
        return true;
      }
      if (showSearch) {
        setShowSearch(false);
        setSearchQuery('');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [selectedRoom, previewImage, actionMessage, showInfoModal, showNewChatModal, showSearch]);

  const fetchRooms = useCallback(async () => {
    try {
      const res = await apiClient.get('/api/chat/rooms');
      const roomList: ChatRoom[] = res.data?.rooms || [];
      setRooms(roomList);
      setTeamMembers(res.data?.teamMembers || []);

      // Keep selectedRoom metadata fresh
      setSelectedRoom((prev) => {
        if (!prev) return null;
        const updated = roomList.find((r) => r.id === prev.id);
        return updated ? { ...prev, ...updated } : prev;
      });

      // Handle deep-link from Push Notification
      const targetRoomId = route.params?.roomId;
      if (targetRoomId && handledInitialRoomRef.current !== targetRoomId && roomList.length > 0) {
        const matched = roomList.find((r) => r.id === targetRoomId);
        if (matched) {
          handledInitialRoomRef.current = targetRoomId;
          setSelectedRoom(matched);
        }
      }
    } catch (err) {
      console.error('Error fetching chat rooms:', err);
    } finally {
      setLoadingRooms(false);
      setRefreshingRooms(false);
    }
  }, [route.params?.roomId]);

  const fetchMessages = useCallback(async (roomId: string, showLoader = false) => {
    if (showLoader) {
      setLoadingMessages(true);
      lastMsgTimeRef.current = null;
    }
    try {
      const after = !showLoader && lastMsgTimeRef.current
        ? `?after=${encodeURIComponent(lastMsgTimeRef.current)}`
        : '';
      const res = await apiClient.get(`/api/chat/rooms/${roomId}/messages${after}`);
      const incoming: ChatMessage[] = res.data?.messages || [];
      setOtherLastReadAt(res.data?.otherLastReadAt || null);

      if (res.data?.isDelta) {
        if (incoming.length > 0) {
          lastMsgTimeRef.current = incoming[incoming.length - 1].createdAt;
          setMessages((prev) => {
            const seen = new Set(prev.map((m) => m.id));
            const added = incoming.filter((m) => !seen.has(m.id));
            return added.length > 0 ? [...prev, ...added] : prev;
          });
        }
      } else {
        setMessages(incoming);
        lastMsgTimeRef.current = incoming.length > 0 ? incoming[incoming.length - 1].createdAt : null;
      }
    } catch (err) {
      console.error('Error fetching chat messages:', err);
    } finally {
      if (showLoader) setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  useEffect(() => {
    if (!selectedRoom?.id) return;
    setReplyingTo(null);
    fetchMessages(selectedRoom.id, true);
  }, [selectedRoom?.id, fetchMessages]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (AppState.currentState !== 'active') return;
      fetchRooms();
      if (selectedRoom?.id) {
        fetchMessages(selectedRoom.id, false);
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [selectedRoom?.id, fetchRooms, fetchMessages]);

  const handleSend = async () => {
    const text = inputText.trim();
    if (!text || !selectedRoom || sending) return;

    const replyTarget = replyingTo;
    const tempId = `tmp-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      {
        id: tempId,
        roomId: selectedRoom.id,
        senderId: user?.id || '',
        content: text,
        replyToId: replyTarget?.id || null,
        replyTo: replyTarget as any,
        createdAt: new Date().toISOString(),
      } as ChatMessage,
    ]);
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 60);
    setSending(true);
    setInputText('');
    setReplyingTo(null);
    try {
      const res = await apiClient.post(`/api/chat/rooms/${selectedRoom.id}/messages`, {
        content: text,
        replyToId: replyTarget?.id || null,
      });
      if (res.data?.message) {
        lastMsgTimeRef.current = res.data.message.createdAt;
        setMessages((prev) => prev.map((m) => (m.id === tempId ? res.data.message : m)));
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 80);
      }
      fetchRooms();
    } catch (err) {
      console.error('Error sending message:', err);
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setInputText(text);
      setReplyingTo(replyTarget);
    } finally {
      setSending(false);
    }
  };

  const uploadAndSendAsset = async (uri: string) => {
    if (!selectedRoom) return;
    setUploadingImage(true);
    try {
      const manipResult = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 1280 } }],
        { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
      );

      const formData = new FormData();
      formData.append('file', {
        uri: manipResult.uri,
        name: 'chat-image.jpg',
        type: 'image/jpeg',
      } as any);

      const uploadRes = await apiClient.post('/api/chat/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const imageUrl = uploadRes.data?.url;
      if (imageUrl) {
        const msgRes = await apiClient.post(`/api/chat/rooms/${selectedRoom.id}/messages`, {
          content: inputText.trim(),
          imageUrl,
          replyToId: replyingTo?.id || null,
        });
        if (msgRes.data?.message) {
          lastMsgTimeRef.current = msgRes.data.message.createdAt;
          setMessages((prev) => [...prev, msgRes.data.message]);
          setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
        }
        setInputText('');
        setReplyingTo(null);
        fetchRooms();
      }
    } catch (err) {
      console.error('Error uploading image:', err);
      showAlert({ title: t('common.error') || 'Gagal', message: t('chat.uploadFailed'), type: 'error' });
    } finally {
      setUploadingImage(false);
    }
  };

  const handlePickFromGallery = async () => {
    if (!selectedRoom || uploadingImage) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showAlert({ title: t('chat.galleryPermTitle'), message: t('chat.galleryPermMsg'), type: 'error' });
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (!result.canceled && result.assets?.[0]?.uri) {
      await uploadAndSendAsset(result.assets[0].uri);
    }
  };

  const handleTakePhoto = async () => {
    if (!selectedRoom || uploadingImage) return;
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      showAlert({ title: t('chat.galleryPermTitle'), message: t('chat.galleryPermMsg'), type: 'error' });
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (!result.canceled && result.assets?.[0]?.uri) {
      await uploadAndSendAsset(result.assets[0].uri);
    }
  };

  const handleDeleteMessage = (msg: ChatMessage) => {
    if (!selectedRoom) return;
    setActionMessage(null);
    showAlert({ title: t('chat.deleteConfirmTitle'), message: t('chat.deleteConfirmMsg'), type: 'warning', buttons: alertButtons([
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await apiClient.delete(
              `/api/chat/rooms/${selectedRoom.id}/messages?messageId=${encodeURIComponent(msg.id)}`
            );
            setMessages((prev) => prev.filter((m) => m.id !== msg.id));
            fetchRooms();
          } catch (err) {
            console.error('Failed to delete message:', err);
          }
        },
      },
    ]) });
  };

  const handleStartDM = async (member: ChatUser) => {
    try {
      const res = await apiClient.post('/api/chat/rooms', { targetUserId: member.id });
      const roomId = res.data?.roomId;
      if (roomId) {
        setShowNewChatModal(false);
        setShowInfoModal(false);
        setFilterTab('all');
        await fetchRooms();
        setSelectedRoom({
          id: roomId,
          name: member.fullName || member.username,
          isGroup: false,
          isPinned: false,
          avatar: member.avatar || null,
          otherUser: member,
          memberCount: 2,
          unreadCount: 0,
        });
      }
    } catch (err) {
      console.error('Error starting DM:', err);
    }
  };

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleTimeString(isEn ? 'en-US' : 'id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatRoomDate = (dateStr?: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) return formatTime(dateStr);
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    if (d.toDateString() === yest.toDateString()) return t('chat.yesterday');
    return d.toLocaleDateString(isEn ? 'en-US' : 'id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
    });
  };

  const formatDateChip = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) return t('chat.today');
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    if (d.toDateString() === yest.toDateString()) return t('chat.yesterday');
    return d.toLocaleDateString(isEn ? 'en-US' : 'id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const isReadByRecipient = (msgCreatedAt?: string, readAt?: string | null) => {
    if (!msgCreatedAt || !readAt) return false;
    return new Date(readAt).getTime() >= new Date(msgCreatedAt).getTime();
  };

  const getFullImageUrl = (url?: string | null) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    return resolveUrl(url) || `${apiClient.defaults.baseURL || ''}${url}`;
  };

  const totalUnreadRooms = useMemo(
    () => rooms.filter((r) => (r.unreadCount || 0) > 0).length,
    [rooms]
  );

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      if (filterTab === 'unread' && !(r.unreadCount > 0)) return false;
      if (filterTab === 'groups' && !r.isGroup) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inName = (r.name || '').toLowerCase().includes(q);
        const inLast = (r.lastMessage?.content || '').toLowerCase().includes(q);
        return inName || inLast;
      }
      return true;
    });
  }, [rooms, filterTab, searchQuery]);

  const filteredContacts = useMemo(() => {
    const q = (showNewChatModal ? contactSearch : searchQuery).trim().toLowerCase();
    if (!q) return teamMembers;
    return teamMembers.filter(
      (m) =>
        (m.fullName || '').toLowerCase().includes(q) ||
        (m.username || '').toLowerCase().includes(q) ||
        (m.role || '').toLowerCase().includes(q)
    );
  }, [teamMembers, contactSearch, searchQuery, showNewChatModal]);

  const renderAvatar = (
    name: string,
    isGroup: boolean,
    avatarUrl?: string | null,
    size = 50
  ) => {
    const resolved = avatarUrl ? resolveUrl(avatarUrl) : '';
    const bg = isGroup ? palette.success600 : hashColor(name || 'U', AVATAR_BG_COLORS);

    if (resolved) {
      return (
        <Image
          source={{ uri: resolved }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
        />
      );
    }

    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        {isGroup ? (
          <Users size={Math.round(size * 0.46)} color="#ffffff" />
        ) : (
          <Text style={{ color: '#ffffff', fontWeight: '800', fontSize: Math.round(size * 0.4) }}>
            {(name || '?').charAt(0).toUpperCase()}
          </Text>
        )}
      </View>
    );
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // 1. WHATSAPP CONVERSATION ROOM VIEW
  // ═══════════════════════════════════════════════════════════════════════════
  if (selectedRoom) {
    const groupMembersLine = selectedRoom.isGroup
      ? selectedRoom.members && selectedRoom.members.length > 0
        ? selectedRoom.members.map((m) => m.fullName || m.username).join(', ')
        : `${selectedRoom.memberCount} ${t('chat.members')} • ${t('chat.groupSubtitle')}`
      : selectedRoom.otherUser?.isTechnician
      ? 'Teknisi'
      : selectedRoom.otherUser?.role || '';

    const canModerate =
      user?.role?.toLowerCase() === 'admin' || user?.role?.toLowerCase() === 'superadmin';

    return (
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: wa.chatCanvas }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <StatusBar barStyle="light-content" backgroundColor={wa.headerBg} translucent />

        {/* WhatsApp Room Top Bar */}
        <View
          style={[
            styles.waRoomHeader,
            { backgroundColor: wa.headerBg, paddingTop: insets.top + 8 },
          ]}
        >
          <TouchableOpacity
            onPress={() => {
              Keyboard.dismiss();
              setSelectedRoom(null);
              setReplyingTo(null);
            }}
            style={styles.waBackTouch}
            activeOpacity={0.7}
          >
            <ArrowLeft size={23} color="#ffffff" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.waRoomHeaderCenter}
            activeOpacity={0.8}
            onPress={() => setShowInfoModal(true)}
          >
            {renderAvatar(selectedRoom.name, selectedRoom.isGroup, selectedRoom.avatar, 40)}
            <View style={styles.waHeaderTitleBox}>
              <View style={styles.titleRow}>
                <Text style={styles.waRoomTitle} numberOfLines={1}>
                  {selectedRoom.name}
                </Text>
                {selectedRoom.isPinned && (
                  <Pin size={13} color={palette.success200} style={{ marginLeft: 5 }} />
                )}
              </View>
              {!!groupMembersLine && (
                <Text style={[styles.waRoomSubtitle, { color: wa.headerSub }]} numberOfLines={1}>
                  {groupMembersLine}
                </Text>
              )}
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setShowInfoModal(true)}
            style={styles.waHeaderAction}
            activeOpacity={0.7}
          >
            <Info size={21} color="#ffffff" />
          </TouchableOpacity>
        </View>

        {/* Messages Canvas */}
        {loadingMessages ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={wa.accent} />
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            <FlatList
              ref={flatListRef}
              data={messages}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.messagesList}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
              onScroll={(ev) => {
                const { contentOffset, contentSize, layoutMeasurement } = ev.nativeEvent;
                const distFromBottom =
                  contentSize.height - (contentOffset.y + layoutMeasurement.height);
                setShowScrollDown(distFromBottom > 180);
              }}
              scrollEventThrottle={32}
              ListEmptyComponent={
                <View style={styles.emptyRoomBox}>
                  <View style={[styles.encryptionBanner, { backgroundColor: wa.dateChipBg }]}>
                    <MessageCircle size={18} color={wa.accent} style={{ marginBottom: 4 }} />
                    <Text style={[styles.emptyRoomText, { color: wa.textSecondary }]}>
                      {t('chat.noMessages')}
                    </Text>
                  </View>
                </View>
              }
              renderItem={({ item, index }) => {
                const isMe = Boolean(user && item.senderId === user.id);
                const prev = index > 0 ? messages[index - 1] : null;
                const showDateChip =
                  !prev ||
                  new Date(prev.createdAt).toDateString() !==
                    new Date(item.createdAt).toDateString();
                const isFirstInBurst = !prev || prev.senderId !== item.senderId || showDateChip;
                const showSenderName = selectedRoom.isGroup && !isMe && isFirstInBurst;
                const senderColor = hashColor(item.senderId || 'S', SENDER_NAME_COLORS);
                const isRead = isMe && isReadByRecipient(item.createdAt, otherLastReadAt);
                const imgUri = getFullImageUrl(item.imageUrl);

                return (
                  <View>
                    {showDateChip && (
                      <View style={styles.dateChipWrap}>
                        <View style={[styles.dateChip, { backgroundColor: wa.dateChipBg }]}>
                          <Text style={[styles.dateChipText, { color: wa.textSecondary }]}>
                            {formatDateChip(item.createdAt)}
                          </Text>
                        </View>
                      </View>
                    )}

                    <Pressable
                      onLongPress={() => setActionMessage(item)}
                      delayLongPress={240}
                      style={[
                        styles.msgRow,
                        isMe ? styles.msgRowRight : styles.msgRowLeft,
                        { marginTop: isFirstInBurst ? 7 : 2 },
                      ]}
                    >
                      <View
                        style={[
                          styles.waBubble,
                          {
                            backgroundColor: isMe ? wa.myBubble : wa.otherBubble,
                            borderTopRightRadius: isMe && isFirstInBurst ? 3 : 14,
                            borderTopLeftRadius: !isMe && isFirstInBurst ? 3 : 14,
                          },
                        ]}
                      >
                        {showSenderName && (
                          <View style={styles.senderHeaderRow}>
                            <Text style={[styles.waSenderName, { color: senderColor }]}>
                              {item.sender?.fullName || item.sender?.username}
                            </Text>
                            {!!item.sender?.role && (
                              <Text style={[styles.waSenderRole, { color: wa.textSecondary }]}>
                                • {item.sender?.isTechnician ? 'Teknisi' : item.sender.role}
                              </Text>
                            )}
                          </View>
                        )}

                        {item.replyTo && (
                          <View
                            style={[
                              styles.quotedBox,
                              {
                                backgroundColor: isMe ? 'rgba(255,255,255,0.14)' : wa.quoteBg,
                                borderLeftColor: isMe ? palette.brand300 : wa.accent,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.quotedAuthor,
                                { color: isMe ? palette.brand200 : wa.accent },
                              ]}
                              numberOfLines={1}
                            >
                              {item.replyTo.sender?.fullName ||
                                item.replyTo.sender?.username ||
                                t('chat.you')}
                            </Text>
                            <Text
                              style={[
                                styles.quotedSnippet,
                                { color: isMe ? 'rgba(255,255,255,0.85)' : wa.textSecondary },
                              ]}
                              numberOfLines={2}
                            >
                              {item.replyTo.content ||
                                (item.replyTo.imageUrl ? `📷 ${t('chat.photo')}` : '')}
                            </Text>
                          </View>
                        )}

                        {!!imgUri && (
                          <TouchableOpacity
                            activeOpacity={0.9}
                            onPress={() => setPreviewImage(imgUri)}
                          >
                            <Image
                              source={{ uri: imgUri }}
                              style={[
                                styles.chatImage,
                                { backgroundColor: isDark ? palette.neutral800 : palette.neutral300 },
                              ]}
                              resizeMode="cover"
                            />
                          </TouchableOpacity>
                        )}

                        {!!item.content && (
                          <Text
                            style={[
                              styles.waMsgText,
                              { color: isMe ? '#ffffff' : wa.textPrimary },
                            ]}
                          >
                            {item.content}
                          </Text>
                        )}

                        <View style={styles.waMetaRow}>
                          <Text
                            style={[
                              styles.waTimeText,
                              { color: isMe ? 'rgba(255,255,255,0.78)' : wa.textSecondary },
                            ]}
                          >
                            {formatTime(item.createdAt)}
                          </Text>
                          {isMe && (
                            String(item.id).startsWith('tmp-') ? (
                              <Clock size={13} color={palette.warning400} style={{ marginLeft: 4 }} />
                            ) : isRead ? (
                              <Eye size={14} color={palette.success400} style={{ marginLeft: 4 }} />
                            ) : (
                              <EyeOff size={14} color={palette.warning500} style={{ marginLeft: 4 }} />
                            )
                          )}
                        </View>
                      </View>
                    </Pressable>
                  </View>
                );
              }}
            />

            {showScrollDown && (
              <TouchableOpacity
                style={[styles.scrollDownFab, { backgroundColor: wa.otherBubble }]}
                onPress={() => flatListRef.current?.scrollToEnd({ animated: true })}
                activeOpacity={0.85}
              >
                <ChevronDown size={20} color={wa.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Reply Preview Bar above Input */}
        {replyingTo && (
          <View
            style={[
              styles.replyBanner,
              {
                backgroundColor: wa.inputPillBg,
                borderTopColor: wa.divider,
              },
            ]}
          >
            <View style={[styles.replyBannerInner, { borderLeftColor: wa.accent }]}>
              <Text style={[styles.replyBannerAuthor, { color: wa.accent }]} numberOfLines={1}>
                {replyingTo.sender?.fullName || replyingTo.sender?.username}
              </Text>
              <Text style={[styles.replyBannerText, { color: wa.textSecondary }]} numberOfLines={1}>
                {replyingTo.content || (replyingTo.imageUrl ? `📷 ${t('chat.photo')}` : '')}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setReplyingTo(null)} style={{ padding: 6 }}>
              <X size={18} color={wa.textSecondary} />
            </TouchableOpacity>
          </View>
        )}

        {/* WhatsApp Floating Pill Input Bar */}
        <View
          style={[
            styles.waInputOuter,
            {
              backgroundColor: wa.inputRowBg,
              paddingBottom: keyboardHeight > 0 ? keyboardHeight + Math.max(insets.bottom, 28) : Math.max(insets.bottom, 12),
            },
          ]}
        >
          <View style={[styles.waInputPill, { backgroundColor: wa.inputPillBg }]}>
            <TextInput
              ref={inputRef}
              style={[styles.waTextInput, { color: wa.textPrimary }]}
              value={inputText}
              onChangeText={setInputText}
              placeholder={t('chat.typeMessage')}
              placeholderTextColor={wa.textSecondary}
              multiline
              maxLength={2000}
            />

            <TouchableOpacity
              onPress={handlePickFromGallery}
              disabled={uploadingImage}
              style={styles.pillIconBtn}
            >
              {uploadingImage ? (
                <ActivityIndicator size="small" color={wa.accent} />
              ) : (
                <ImageIcon size={21} color={wa.textSecondary} />
              )}
            </TouchableOpacity>

            {!inputText.trim() && (
              <TouchableOpacity
                onPress={handleTakePhoto}
                disabled={uploadingImage}
                style={styles.pillIconBtn}
              >
                <Camera size={21} color={wa.textSecondary} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.waSendCircle,
              {
                backgroundColor: wa.accent,
                opacity: inputText.trim() && !sending ? 1 : 0.55,
              },
            ]}
            onPress={handleSend}
            disabled={!inputText.trim() || sending}
            activeOpacity={0.85}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Send size={19} color="#ffffff" style={{ marginLeft: 2 }} />
            )}
          </TouchableOpacity>
        </View>

        {/* Long-Press Message Action Sheet Modal */}
        <Modal
          visible={!!actionMessage}
          transparent
          animationType="fade"
          onRequestClose={() => setActionMessage(null)}
        >
          <Pressable style={styles.sheetBackdrop} onPress={() => setActionMessage(null)}>
            <View style={[styles.actionSheet, { backgroundColor: wa.otherBubble }]}>
              <Text
                style={[styles.actionSheetPreview, { color: wa.textSecondary }]}
                numberOfLines={2}
              >
                {actionMessage?.content || `📷 ${t('chat.photo')}`}
              </Text>

              <TouchableOpacity
                style={styles.actionSheetRow}
                onPress={() => {
                  const target = actionMessage;
                  setActionMessage(null);
                  if (target) {
                    setReplyingTo(target);
                    setTimeout(() => inputRef.current?.focus(), 100);
                  }
                }}
              >
                <Reply size={20} color={wa.accent} />
                <Text style={[styles.actionSheetText, { color: wa.textPrimary }]}>
                  {t('chat.reply')}
                </Text>
              </TouchableOpacity>

              {actionMessage &&
                ((user && actionMessage.senderId === user.id) || canModerate) && (
                  <TouchableOpacity
                    style={styles.actionSheetRow}
                    onPress={() => handleDeleteMessage(actionMessage)}
                  >
                    <Trash2 size={20} color={palette.danger500} />
                    <Text style={[styles.actionSheetText, { color: palette.danger500 }]}>
                      {t('chat.delete')}
                    </Text>
                  </TouchableOpacity>
                )}
            </View>
          </Pressable>
        </Modal>

        {/* Group / Contact Info Modal */}
        <Modal
          visible={showInfoModal}
          animationType="slide"
          transparent
          onRequestClose={() => setShowInfoModal(false)}
        >
          <View style={[styles.fullModalWrap, { backgroundColor: wa.listBg }]}>
            <View
              style={[
                styles.waRoomHeader,
                { backgroundColor: wa.headerBg, paddingTop: insets.top + 8 },
              ]}
            >
              <TouchableOpacity onPress={() => setShowInfoModal(false)} style={styles.waBackTouch}>
                <ArrowLeft size={23} color="#ffffff" />
              </TouchableOpacity>
              <Text style={[styles.waRoomTitle, { flex: 1, marginLeft: 8 }]}>
                {selectedRoom.isGroup ? t('chat.groupInfo') : t('chat.contactInfo')}
              </Text>
            </View>

            <View style={[styles.infoHeroCard, { borderBottomColor: wa.divider }]}>
              {renderAvatar(selectedRoom.name, selectedRoom.isGroup, selectedRoom.avatar, 78)}
              <Text style={[styles.infoHeroName, { color: wa.textPrimary }]}>
                {selectedRoom.name}
              </Text>
              <Text style={[styles.infoHeroSub, { color: wa.textSecondary }]}>
                {selectedRoom.isGroup
                  ? `${selectedRoom.memberCount} ${t('chat.members')}`
                  : selectedRoom.otherUser?.role || ''}
              </Text>
            </View>

            {selectedRoom.isGroup && (
              <FlatList
                data={selectedRoom.members || teamMembers}
                keyExtractor={(m) => m.id}
                contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
                renderItem={({ item: member }) => {
                  const isSelf = Boolean(user && member.id === user.id);
                  return (
                    <TouchableOpacity
                      disabled={isSelf}
                      onPress={() => handleStartDM(member)}
                      style={[styles.contactRow, { borderBottomColor: wa.divider }]}
                    >
                      {renderAvatar(
                        member.fullName || member.username,
                        false,
                        member.avatar,
                        42
                      )}
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={[styles.contactName, { color: wa.textPrimary }]}>
                          {member.fullName || member.username}{' '}
                          {isSelf ? `(${t('chat.you')})` : ''}
                        </Text>
                        <Text style={[styles.contactSub, { color: wa.textSecondary }]}>
                          @{member.username}
                        </Text>
                      </View>
                      <View style={[styles.rolePill, { backgroundColor: `${wa.accent}18` }]}>
                        <Text style={[styles.rolePillText, { color: wa.accent }]}>
                          {member.isTechnician ? 'Teknisi' : member.role}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                }}
              />
            )}
          </View>
        </Modal>

        {/* Fullscreen Image Lightbox Modal */}
        <Modal
          visible={!!previewImage}
          transparent
          animationType="fade"
          onRequestClose={() => setPreviewImage(null)}
        >
          <View style={styles.lightboxContainer}>
            <TouchableOpacity
              style={[styles.lightboxClose, { top: insets.top + 14 }]}
              onPress={() => setPreviewImage(null)}
            >
              <X size={26} color="#ffffff" />
            </TouchableOpacity>
            {!!previewImage && (
              <Image
                source={{ uri: previewImage }}
                style={styles.lightboxImage}
                resizeMode="contain"
              />
            )}
          </View>
        </Modal>
      </KeyboardAvoidingView>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. WHATSAPP HOME CHAT LIST VIEW
  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <View style={[styles.container, { backgroundColor: wa.listBg }]}>
      <StatusBar barStyle="light-content" backgroundColor={wa.headerBg} translucent />

      {/* WhatsApp Top Bar */}
      <View
        style={[
          styles.waMainHeader,
          { backgroundColor: wa.headerBg, paddingTop: insets.top + 10 },
        ]}
      >
        {showSearch ? (
          <View style={styles.waSearchHeaderRow}>
            <TouchableOpacity
              onPress={() => {
                setShowSearch(false);
                setSearchQuery('');
              }}
              style={styles.waBackTouch}
            >
              <ArrowLeft size={22} color="#ffffff" />
            </TouchableOpacity>
            <TextInput
              autoFocus
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={t('chat.searchPlaceholder')}
              placeholderTextColor="rgba(255,255,255,0.65)"
              style={styles.waHeaderSearchInput}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} style={{ padding: 6 }}>
                <X size={18} color="#ffffff" />
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.waTopTitleRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <TouchableOpacity onPress={handleExitScreen} style={styles.waBackTouch}>
                <ArrowLeft size={23} color="#ffffff" />
              </TouchableOpacity>
              <Text style={styles.waBrandTitle}>{t('chat.title')}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <TouchableOpacity
                onPress={() => setShowSearch(true)}
                style={styles.waHeaderAction}
              >
                <Search size={21} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* WhatsApp Filter Chips */}
      <View style={[styles.filterChipsBar, { borderBottomColor: wa.divider }]}>
        {(
          [
            { key: 'all', label: t('chat.all') },
            {
              key: 'unread',
              label:
                totalUnreadRooms > 0
                  ? `${t('chat.unread')} (${totalUnreadRooms})`
                  : t('chat.unread'),
            },
            { key: 'groups', label: t('chat.groups') },
            { key: 'contacts', label: `${t('chat.contacts')} (${teamMembers.length})` },
          ] as const
        ).map((chip) => {
          const active = filterTab === chip.key;
          return (
            <TouchableOpacity
              key={chip.key}
              onPress={() => setFilterTab(chip.key)}
              style={[
                styles.waFilterChip,
                { backgroundColor: active ? wa.chipActiveBg : wa.chipBg },
              ]}
            >
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: '700',
                  color: active ? wa.chipActiveText : wa.textSecondary,
                }}
              >
                {chip.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Content: Either Contacts Tab or WhatsApp Conversations List */}
      {loadingRooms ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={wa.accent} />
        </View>
      ) : filterTab === 'contacts' ? (
        <FlatList
          data={filteredContacts}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ paddingBottom: insets.bottom + 90 }}
          renderItem={({ item: member }) => (
            <TouchableOpacity
              style={[styles.contactRow, { borderBottomColor: wa.divider }]}
              onPress={() => handleStartDM(member)}
              activeOpacity={0.75}
            >
              {renderAvatar(member.fullName || member.username, false, member.avatar, 48)}
              <View style={{ flex: 1, marginLeft: 13 }}>
                <Text style={[styles.contactName, { color: wa.textPrimary }]} numberOfLines={1}>
                  {member.fullName || member.username}
                </Text>
                <Text style={[styles.contactSub, { color: wa.textSecondary }]}>
                  @{member.username}
                </Text>
              </View>
              <View style={[styles.rolePill, { backgroundColor: `${wa.accent}18` }]}>
                <Text style={[styles.rolePillText, { color: wa.accent }]}>
                  {member.isTechnician ? 'Teknisi' : member.role}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        />
      ) : dockTab === 'contacts' ? (
        <FlatList
          data={teamMembers.filter((m) => {
            if (m.id === user?.id) return false;
            if (!searchQuery.trim()) return true;
            const q = searchQuery.toLowerCase();
            return (
              (m.fullName || '').toLowerCase().includes(q) ||
              (m.username || '').toLowerCase().includes(q) ||
              (m.role || '').toLowerCase().includes(q)
            );
          })}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 100 }}
          renderItem={({ item }) => {
            const name = item.fullName || item.username;
            const avatarUri = getFullImageUrl(item.avatar);
            return (
              <TouchableOpacity
                style={[styles.waChatRow, { borderBottomColor: wa.divider }]}
                onPress={() => handleStartDM(item)}
                activeOpacity={0.75}
              >
                {avatarUri ? (
                  <Image
                    source={{ uri: avatarUri }}
                    style={{ width: 46, height: 46, borderRadius: 23, marginRight: 12 }}
                  />
                ) : (
                  <View
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 23,
                      marginRight: 12,
                      backgroundColor: wa.accent,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700' }}>
                      {name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={styles.waChatRowBody}>
                  <View style={styles.waChatRowTop}>
                    <Text style={[styles.waChatName, { color: wa.textPrimary }]} numberOfLines={1}>
                      {name}
                    </Text>
                    <View
                      style={{
                        backgroundColor: wa.chipActiveBg,
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                        borderRadius: 10,
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: wa.chipActiveText }}>
                        {item.isTechnician ? 'Teknisi' : (item.role || '').toUpperCase()}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.waPreviewText, { color: wa.textSecondary }]} numberOfLines={1}>
                    @{item.username}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      ) : (
        <FlatList
          data={filteredRooms}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: insets.bottom + 90 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshingRooms}
              onRefresh={() => {
                setRefreshingRooms(true);
                fetchRooms();
              }}
              colors={[wa.accent]}
              tintColor={wa.accent}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyListWrap}>
              <MessageCircle size={48} color={wa.textSecondary} style={{ opacity: 0.35 }} />
              <Text style={[styles.emptyListText, { color: wa.textSecondary }]}>
                {t('chat.noChats')}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const lastMsg = item.lastMessage;
            const isMyLast = Boolean(user && lastMsg?.sender?.id === user.id);
            const isLastRead =
              isMyLast && isReadByRecipient(lastMsg?.createdAt, item.otherLastReadAt);
            const hasUnread = (item.unreadCount || 0) > 0;

            let previewText = '';
            if (lastMsg) {
              const prefix =
                item.isGroup && !isMyLast
                  ? `${lastMsg.sender?.fullName || lastMsg.sender?.username}: `
                  : '';
              const body =
                lastMsg.imageUrl && !lastMsg.content
                  ? `📷 ${t('chat.photo')}`
                  : lastMsg.imageUrl
                  ? `📷 ${lastMsg.content}`
                  : lastMsg.content;
              previewText = `${prefix}${body}`;
            } else if (item.isGroup) {
              previewText = `${item.memberCount} ${t('chat.members')}`;
            } else {
              previewText = t('chat.tapToStart');
            }

            return (
              <TouchableOpacity
                style={[styles.waChatRow, { borderBottomColor: wa.divider }]}
                onPress={() => setSelectedRoom(item)}
                activeOpacity={0.72}
              >
                {renderAvatar(item.name, item.isGroup, item.avatar, 52)}

                <View style={styles.waChatRowBody}>
                  <View style={styles.waChatRowTop}>
                    <Text
                      style={[styles.waChatName, { color: wa.textPrimary }]}
                      numberOfLines={1}
                    >
                      {item.name}
                    </Text>
                    <Text
                      style={[
                        styles.waChatDate,
                        {
                          color: hasUnread ? wa.unreadBadge : wa.textSecondary,
                          fontWeight: hasUnread ? '700' : '500',
                        },
                      ]}
                    >
                      {formatRoomDate(lastMsg?.createdAt || item.updatedAt)}
                    </Text>
                  </View>

                  <View style={styles.waChatRowBottom}>
                    <View style={styles.waPreviewWrap}>
                      {isMyLast && (
                        isLastRead ? (
                          <Eye size={14} color={palette.success500} style={{ marginRight: 4 }} />
                        ) : (
                          <EyeOff size={14} color={palette.warning600} style={{ marginRight: 4 }} />
                        )
                      )}
                      <Text
                        style={[
                          styles.waPreviewText,
                          {
                            color: hasUnread ? wa.textPrimary : wa.textSecondary,
                            fontWeight: hasUnread ? '600' : '400',
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {previewText}
                      </Text>
                    </View>

                    <View style={styles.waRightIndicators}>
                      {item.isPinned && (
                        <Pin
                          size={15}
                          color={wa.textSecondary}
                          style={{ transform: [{ rotate: '45deg' }] }}
                        />
                      )}
                      {hasUnread && (
                        <View
                          style={[styles.waUnreadBadge, { backgroundColor: wa.unreadBadge }]}
                        >
                          <Text style={styles.waUnreadText}>
                            {item.unreadCount > 99 ? '99+' : item.unreadCount}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Bottom Dock: Chat & Kontak */}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: wa.inputRowBg,
          borderTopWidth: 1,
          borderTopColor: wa.divider,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 8,
        }}
      >
        <TouchableOpacity
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 4 }}
          onPress={() => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setDockTab('chat');
          }}
          activeOpacity={0.75}
        >
          <View style={{ position: 'relative' }}>
            <MessageCircle
              size={22}
              color={dockTab === 'chat' ? wa.accent : wa.textSecondary}
            />
            {rooms.reduce((sum, r) => sum + (r.unreadCount || 0), 0) > 0 && (
              <View
                style={{
                  position: 'absolute',
                  top: -5,
                  right: -10,
                  minWidth: 18,
                  height: 18,
                  borderRadius: 9,
                  backgroundColor: wa.unreadBadge,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 4,
                }}
              >
                <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>
                  {rooms.reduce((sum, r) => sum + (r.unreadCount || 0), 0) > 99
                    ? '99+'
                    : rooms.reduce((sum, r) => sum + (r.unreadCount || 0), 0)}
                </Text>
              </View>
            )}
          </View>
          <Text
            style={{
              fontSize: 12,
              fontWeight: dockTab === 'chat' ? '700' : '500',
              color: dockTab === 'chat' ? wa.accent : wa.textSecondary,
              marginTop: 3,
            }}
          >
            Chat
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 4 }}
          onPress={() => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setDockTab('contacts');
          }}
          activeOpacity={0.75}
        >
          <Users
            size={22}
            color={dockTab === 'contacts' ? wa.accent : wa.textSecondary}
          />
          <Text
            style={{
              fontSize: 12,
              fontWeight: dockTab === 'contacts' ? '700' : '500',
              color: dockTab === 'contacts' ? wa.accent : wa.textSecondary,
              marginTop: 3,
            }}
          >
            Kontak ({teamMembers.filter((m) => m.id !== user?.id).length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Floating Action Button (New Chat) */}
      <TouchableOpacity
        style={[
          styles.waFab,
          { backgroundColor: wa.accent, bottom: Math.max(insets.bottom, 16) + 64 },
        ]}
        onPress={() => {
          setContactSearch('');
          setShowNewChatModal(true);
        }}
        activeOpacity={0.85}
      >
        <MessageCircle size={25} color="#ffffff" />
      </TouchableOpacity>

      {/* New Chat Contact Picker Modal */}
      <Modal
        visible={showNewChatModal}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setShowNewChatModal(false)}
      >
        <View style={[styles.fullModalWrap, { backgroundColor: wa.listBg }]}>
          <View
            style={[
              styles.waRoomHeader,
              { backgroundColor: wa.headerBg, paddingTop: insets.top + 8 },
            ]}
          >
            <TouchableOpacity
              onPress={() => setShowNewChatModal(false)}
              style={styles.waBackTouch}
            >
              <ArrowLeft size={23} color="#ffffff" />
            </TouchableOpacity>
            <View style={{ flex: 1, marginLeft: 8 }}>
              <Text style={styles.waRoomTitle}>{t('chat.selectContact')}</Text>
              <Text style={[styles.waRoomSubtitle, { color: wa.headerSub }]}>
                {teamMembers.length} {t('chat.members')}
              </Text>
            </View>
          </View>

          <View style={[styles.contactSearchBox, { borderBottomColor: wa.divider }]}>
            <View style={[styles.contactSearchPill, { backgroundColor: wa.chipBg }]}>
              <Search size={17} color={wa.textSecondary} />
              <TextInput
                value={contactSearch}
                onChangeText={setContactSearch}
                placeholder={t('chat.searchContact')}
                placeholderTextColor={wa.textSecondary}
                style={[styles.contactSearchInput, { color: wa.textPrimary }]}
              />
            </View>
          </View>

          <FlatList
            data={filteredContacts}
            keyExtractor={(m) => m.id}
            contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
            renderItem={({ item: member }) => (
              <TouchableOpacity
                style={[styles.contactRow, { borderBottomColor: wa.divider }]}
                onPress={() => handleStartDM(member)}
                activeOpacity={0.75}
              >
                {renderAvatar(member.fullName || member.username, false, member.avatar, 46)}
                <View style={{ flex: 1, marginLeft: 13 }}>
                  <Text style={[styles.contactName, { color: wa.textPrimary }]}>
                    {member.fullName || member.username}
                  </Text>
                  <Text style={[styles.contactSub, { color: wa.textSecondary }]}>
                    @{member.username}
                  </Text>
                </View>
                <View style={[styles.rolePill, { backgroundColor: `${wa.accent}18` }]}>
                  <Text style={[styles.rolePillText, { color: wa.accent }]}>
                    {member.isTechnician ? 'Teknisi' : member.role}
                  </Text>
                </View>
              </TouchableOpacity>
            )}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // WhatsApp Main Header
  waMainHeader: {
    paddingHorizontal: 12,
    paddingBottom: 12,
    elevation: 4,
  },
  waTopTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  waBrandTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
    marginLeft: 6,
    letterSpacing: 0.2,
  },
  waSearchHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  waHeaderSearchInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 16,
    marginLeft: 8,
    paddingVertical: 4,
  },
  waBackTouch: {
    padding: 6,
    borderRadius: 20,
  },
  waHeaderAction: {
    padding: 8,
    borderRadius: 20,
  },

  // Filter Chips
  filterChipsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  waFilterChip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 18,
  },

  // WhatsApp Chat Row
  waChatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  waChatRowBody: {
    flex: 1,
    marginLeft: 13,
  },
  waChatRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  waChatName: {
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
    marginRight: 8,
  },
  waChatDate: {
    fontSize: 12,
  },
  waChatRowBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  waPreviewWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  waPreviewText: {
    fontSize: 13.5,
    flexShrink: 1,
  },
  waRightIndicators: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  waUnreadBadge: {
    minWidth: 21,
    height: 21,
    borderRadius: 10.5,
    paddingHorizontal: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  waUnreadText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },

  // FAB
  waFab: {
    position: 'absolute',
    right: 18,
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 6,
  },

  // Room Header
  waRoomHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 10,
    elevation: 4,
  },
  waRoomHeaderCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 2,
  },
  waHeaderTitleBox: {
    flex: 1,
    marginLeft: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  waRoomTitle: {
    color: '#ffffff',
    fontSize: 16.5,
    fontWeight: '700',
    flexShrink: 1,
  },
  waRoomSubtitle: {
    fontSize: 12,
    marginTop: 1,
  },

  // Messages Canvas
  messagesList: {
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 16,
  },
  dateChipWrap: {
    alignItems: 'center',
    marginVertical: 10,
  },
  dateChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
    elevation: 1,
  },
  dateChipText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  msgRow: {
    maxWidth: '82%',
  },
  msgRowLeft: {
    alignSelf: 'flex-start',
  },
  msgRowRight: {
    alignSelf: 'flex-end',
  },
  waBubble: {
    borderRadius: 14,
    paddingHorizontal: 11,
    paddingTop: 7,
    paddingBottom: 6,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 1.5,
  },
  senderHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 3,
    gap: 4,
  },
  waSenderName: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  waSenderRole: {
    fontSize: 12.5,
    textTransform: 'capitalize',
  },
  quotedBox: {
    borderLeftWidth: 4,
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 5,
    marginBottom: 6,
  },
  quotedAuthor: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  quotedSnippet: {
    fontSize: 12,
    marginTop: 1,
  },
  chatImage: {
    width: 230,
    height: 230,
    borderRadius: 10,
    marginBottom: 5,
  },
  waMsgText: {
    fontSize: 14.5,
    lineHeight: 20,
  },
  waMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 2,
  },
  waTimeText: {
    fontSize: 12.5,
  },

  scrollDownFab: {
    position: 'absolute',
    right: 14,
    bottom: 12,
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
  },

  // Reply Banner
  replyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  replyBannerInner: {
    flex: 1,
    borderLeftWidth: 4,
    paddingLeft: 10,
  },
  replyBannerAuthor: {
    fontSize: 12,
    fontWeight: '800',
  },
  replyBannerText: {
    fontSize: 12,
    marginTop: 1,
  },

  // WhatsApp Pill Input Bar
  waInputOuter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
    paddingTop: 6,
    gap: 7,
  },
  waInputPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 25,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
    minHeight: 46,
    elevation: 2,
  },
  waTextInput: {
    flex: 1,
    fontSize: 15,
    maxHeight: 110,
    paddingVertical: 6,
  },
  pillIconBtn: {
    paddingHorizontal: 7,
    paddingVertical: 8,
  },
  waSendCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
  },

  // Empty States
  emptyListWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 90,
    gap: 10,
  },
  emptyListText: {
    fontSize: 14,
  },
  emptyRoomBox: {
    alignItems: 'center',
    marginTop: 36,
    paddingHorizontal: 24,
  },
  encryptionBanner: {
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  emptyRoomText: {
    fontSize: 13,
    textAlign: 'center',
  },

  // Action Sheet
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  actionSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 28,
  },
  actionSheetPreview: {
    fontSize: 12.5,
    marginBottom: 12,
    fontStyle: 'italic',
  },
  actionSheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 14,
  },
  actionSheetText: {
    fontSize: 15.5,
    fontWeight: '600',
  },

  // Contacts & Group Info Modals
  fullModalWrap: {
    flex: 1,
  },
  contactSearchBox: {
    padding: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  contactSearchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  contactSearchInput: {
    flex: 1,
    fontSize: 14,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  contactName: {
    fontSize: 15,
    fontWeight: '700',
  },
  contactSub: {
    fontSize: 12,
    marginTop: 1,
  },
  rolePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  rolePillText: {
    fontSize: 12.5,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  infoHeroCard: {
    alignItems: 'center',
    paddingVertical: 22,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  infoHeroName: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 10,
  },
  infoHeroSub: {
    fontSize: 13,
    marginTop: 3,
    textTransform: 'capitalize',
  },

  // Lightbox
  lightboxContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  lightboxClose: {
    position: 'absolute',
    right: 18,
    zIndex: 10,
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  lightboxImage: {
    width: '100%',
    height: '85%',
  },
});
