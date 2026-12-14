import { useState, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { navigateFromNotification } from '../navigation/navigationRef';
import apiClient from '../api/client';
import { CHAT_REPLY_ACTION, setupChatNotifications } from '../utils/ChatNotifications';

import { palette, alpha } from '../theme/palette';
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export interface PushNotificationState {
  expoPushToken?: { data: string; type: string };
  notification?: Notifications.Notification;
}

let lastHandledNotificationId: string | null = null;

function handleNotificationResponse(response: Notifications.NotificationResponse | null | undefined) {
  if (!response?.notification) return;
  const identifier = response.notification.request?.identifier;
  if (identifier && lastHandledNotificationId === identifier) {
    return;
  }
  if (identifier) {
    lastHandledNotificationId = identifier;
  }

  const content = response.notification.request?.content;
  if (response.actionIdentifier === CHAT_REPLY_ACTION) {
    const text = String((response as any).userText || '').trim();
    const roomId = content?.data?.roomId;
    if (text && roomId) {
      apiClient
        .post(`/api/chat/rooms/${roomId}/messages`, { content: text })
        .then(() => Notifications.dismissNotificationAsync(response.notification.request.identifier))
        .catch((e) => console.warn('[chat-notif] quick reply failed', e?.message));
    }
    return;
  }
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
        lightColor: alpha(palette.danger500, 0.49),
      }).then(() => setupChatNotifications());
      Notifications.setNotificationChannelAsync('pppoe_monitor', {
        name: 'Monitoring PPPoE',
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: palette.success500,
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
