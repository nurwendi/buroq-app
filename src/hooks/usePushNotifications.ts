import { useState, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { navigateFromNotification } from '../navigation/navigationRef';
import apiClient from '../api/client';
import { handleChatAction, setupChatNotifications, isRawChatPush, showChatFromForegroundPush } from '../utils/ChatNotifications';

import { palette, alpha } from '../theme/palette';
Notifications.setNotificationHandler({
  // Push chat mentah disembunyikan; aplikasi menampilkan versinya sendiri yang punya tombol Balas
  handleNotification: async (n) => {
    const show = !isRawChatPush(n);
    return { shouldPlaySound: show, shouldSetBadge: false, shouldShowBanner: show, shouldShowList: show };
  },
});

export interface PushNotificationState {
  expoPushToken?: { data: string; type: string };
  notification?: Notifications.Notification;
}

let lastHandledNotificationId: string | null = null;

function handleNotificationResponse(response: Notifications.NotificationResponse | null | undefined) {
  if (!response?.notification) return;
  // Balas cepat / tandai dibaca dari notifikasi chat (tanpa membuka aplikasi).
  // Dicek sebelum dedupe id: notifikasi chat memakai id tetap per ruang, jadi bisa dibalas berkali-kali.
  if (response.actionIdentifier && response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) {
    handleChatAction(response).catch(() => {});
    return;
  }
  const identifier = response.notification.request?.identifier;
  const key = `${identifier}|${response.notification.date}`;
  if (identifier && lastHandledNotificationId === key) {
    return;
  }
  if (identifier) {
    lastHandledNotificationId = key;
  }

  const content = response.notification.request?.content;
  navigateFromNotification(content?.data, content?.title, content?.body);
}

export const usePushNotifications = (): PushNotificationState => {
  const [expoPushToken, setExpoPushToken] = useState<{ data: string; type: string } | undefined>();
  const [notification, setNotification] = useState<Notifications.Notification | undefined>();

  const notificationListener = useRef<Notifications.EventSubscription | null>(null);
  const responseListener = useRef<Notifications.EventSubscription | null>(null);
  const lastResponse = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (lastResponse) {
      handleNotificationResponse(lastResponse);
    }
  }, [lastResponse]);

  async function registerForPushNotificationsAsync() {
    let token: any;
    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== 'granted') {
        console.warn('Failed to get push token for push notification!');
        return;
      }

      token = await Notifications.getDevicePushTokenAsync();
    } else {
      console.warn('Must use physical device for Push Notifications');
    }

    if (Platform.OS === 'android') {
      Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#EF4444', // Android hanya menerima format #RRGGBB / #AARRGGBB (bukan rgba)
      }).catch((e) => console.warn('Channel default gagal dibuat', e)).then(() => setupChatNotifications());
      Notifications.setNotificationChannelAsync('pppoe_monitor', {
        name: 'Monitoring PPPoE',
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#22C55E',
        sound: 'pppoe_notify.mp3',
      });
    }

    return token;
  }

  useEffect(() => {
    registerForPushNotificationsAsync().then((token) => {
      if (token) setExpoPushToken(token);
    });

    Notifications.getLastNotificationResponseAsync()
      .then((res) => {
        if (res) handleNotificationResponse(res);
      })
      .catch(() => {});

    notificationListener.current =
      Notifications.addNotificationReceivedListener((notif) => {
        if (isRawChatPush(notif)) {
          showChatFromForegroundPush(notif).catch(() => {});
          return;
        }
        setNotification(notif);
      });

    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        handleNotificationResponse(response);
      });

    return () => {
      if (notificationListener.current) {
        notificationListener.current.remove();
      }
      if (responseListener.current) {
        responseListener.current.remove();
      }
    };
  }, []);

  return { expoPushToken, notification };
};
