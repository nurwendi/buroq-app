import { onLiveEvent } from '../utils/liveEvents';
import React, { useMemo, useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Platform,
  AppState,
  Image,
} from 'react-native';
import TouchableOpacity from './TouchableScale';
import { useNavigation } from '@react-navigation/native';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring, 
  withTiming, 
  withDelay,
  runOnJS
} from 'react-native-reanimated';
import * as Notifications from 'expo-notifications';
import { Bell, Info, AlertTriangle, CheckCircle, Wifi, Megaphone, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import apiClient from '../api/client';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { navigateFromNotification } from '../navigation/navigationRef';
import { takeNewNotifications } from '../utils/notificationSeen';

import { palette, GOLD_BORDER } from '../theme/palette';
const { width } = Dimensions.get('window');

export default function NativeNotificationHandler() {
  const insets = useSafeAreaInsets();
  const { isDark, colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { user } = useAuth();
  const [notification, setNotification] = useState<any | null>(null);
  const translateY = useSharedValue(-200);
  const opacity = useSharedValue(0);

  const hideNotification = useCallback(() => {
    translateY.value = withTiming(-200, { duration: 500 }, () => {
      opacity.value = 0;
      runOnJS(setNotification)(null);
    });
  }, [translateY, opacity]);

  const showNotification = useCallback((data: any) => {
    setNotification(data);
    opacity.value = withTiming(1, { duration: 300 });
    translateY.value = withSpring(insets.top + 10, { 
      damping: 15,
      stiffness: 100
    });

    // Also trigger system notification
    Notifications.scheduleNotificationAsync({
      content: {
        title: data.notification?.title || 'Pesan Baru',
        body: data.notification?.message || '',
        data: {
          screen: 'Notification',
          recipientId: data.id,
          notificationId: data.notification?.id,
          ticketId: data.notification?.ticketId,
          type: data.notification?.type,
          title: data.notification?.title,
        },
        sound: true,
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: null, // show immediately
    });

    // Auto hide after 5 seconds
    setTimeout(() => {
      translateY.value = withTiming(-200, { duration: 500 }, () => {
        opacity.value = 0;
        runOnJS(setNotification)(null);
      });
    }, 5000);
  }, [insets.top]);

  useEffect(() => {
    if (!user) return;

    // Catatan "sudah ditampilkan" disimpan permanen per user (lihat utils/notificationSeen),
    // sehingga notifikasi lama tidak muncul lagi setelah login ulang.
    const checkNotifications = async (): Promise<void> => {
      if (AppState.currentState !== 'active') return; // di latar belakang notifikasi datang lewat push
      try {
        const response = await apiClient.get('/api/notifications?limit=10');
        const fresh = await takeNewNotifications(Array.isArray(response.data) ? response.data : [], String((user as any).id || ''));
        if (fresh.length > 0) showNotification(fresh[0]); // yang terbaru; sisanya tetap ada di daftar Notifikasi
      } catch (error: any) {
        // Silent fail
      }
    };

    checkNotifications();
    // Notifikasi baru datang lewat saluran langsung; polling hanya cadangan (jarang)
    const off = onLiveEvent('notifications', () => { checkNotifications(); });
    const interval = setInterval(checkNotifications, 120000);

    return () => { off(); clearInterval(interval); };
  }, [showNotification, user]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: translateY.value }],
      opacity: opacity.value,
    };
  });

  if (!notification) return null;

  const getIcon = () => {
    const type = notification.notification?.type || 'info';
    switch (type) {
      case 'success': return <CheckCircle size={20} color={palette.success500} />;
      case 'error': return <AlertTriangle size={20} color={palette.danger500} />;
      case 'alert': return <AlertTriangle size={20} color={palette.warning500} />;
      default: return <Bell size={20} color={colors.gold} />;
    }
  };

  return (
    <Animated.View style={[styles.container, animatedStyle, { top: 0 }]}>
      <TouchableOpacity 
        activeOpacity={0.9} 
        style={[styles.content, { backgroundColor: isDark ? palette.neutral900 : '#ffffff', borderColor: isDark ? GOLD_BORDER : 'rgba(0,0,0,0.05)' }]}
        onPress={() => {
          const current = notification;
          hideNotification();
          navigateFromNotification(
            {
              screen: 'Notification',
              recipientId: current?.id,
              notificationId: current?.notification?.id,
              ticketId: current?.notification?.ticketId,
              type: current?.notification?.type,
            },
            current?.notification?.title,
            current?.notification?.message
          );
        }}
      >
        <View style={styles.header}>
          <View style={styles.appInfo}>
            <View style={styles.appIconContainer}>
               <Megaphone size={12} color="#ffffff" />
            </View>
            <Text style={[styles.appName, { color: colors.gold }, { color: colors.textSecondary }]}>BUROQ MANAGER</Text>
            <Text style={[styles.dot, { color: colors.gold }, { color: colors.gold }]}>•</Text>
            <Text style={[styles.timeText, { color: colors.gold }, { color: colors.gold }]}>sekarang</Text>
          </View>
          <TouchableOpacity onPress={hideNotification}>
            <X size={16} color={colors.gold} />
          </TouchableOpacity>
        </View>

        <View style={styles.body}>
          <View style={[styles.iconContainer, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : palette.neutral50 }]}>
            {getIcon()}
          </View>
          <View style={styles.textContainer}>
            <Text style={[styles.title, { color: colors.text }, { color: colors.text }]} numberOfLines={1}>
              {notification.notification?.title || 'Pesan Baru'}
            </Text>
            <Text style={[styles.message, { color: colors.gold }, { color: colors.textSecondary }]} numberOfLines={2}>
              {notification.notification?.message}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    position: 'absolute',
    left: 10,
    right: 10,
    zIndex: 9999,
  },
  content: {
    backgroundColor: '#ffffff',
    borderRadius: 6,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  appInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  appIconContainer: {
    width: 20,
    height: 20,
    borderRadius: 6,
    backgroundColor: palette.brand600,
    justifyContent: 'center',
    alignItems: 'center',
  },
  appName: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.gold,
    letterSpacing: 0.5,
  },
  dot: {
    fontSize: 12,
    color: colors.gold,
  },
  timeText: {
    fontSize: 12,
    color: colors.gold,
  },
  body: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: palette.neutral50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 2,
  },
  message: {
    fontSize: 13,
    color: colors.gold,
    lineHeight: 18,
  }
});
