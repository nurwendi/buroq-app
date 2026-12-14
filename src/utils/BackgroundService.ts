import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient, { updateApiBaseUrl } from '../api/client';
import { CONFIG } from '../api/config';

import { getToken } from './tokenStorage';
import { takeNewNotifications, currentUserId } from './notificationSeen';
const BACKGROUND_NOTIFICATION_TASK = 'BACKGROUND_NOTIFICATION_TASK';

// Define the task
TaskManager.defineTask(BACKGROUND_NOTIFICATION_TASK, async () => {
  try {
    const token = await getToken();
    if (!token) return BackgroundFetch.BackgroundFetchResult.NoData;

    const savedUrl = await AsyncStorage.getItem(CONFIG.SERVER_URL_KEY);
    if (savedUrl) updateApiBaseUrl(savedUrl);

    // Check latest notifications
    const response = await apiClient.get('/api/notifications?limit=10');
    const fresh = await takeNewNotifications(Array.isArray(response.data) ? response.data : [], await currentUserId());
    const notifications = fresh;

    if (notifications.length > 0) {
      const topNotification = notifications[0].notification as any;
      {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: topNotification.title || 'Notifikasi Baru',
            body: topNotification.message || 'Anda mendapatkan pesan baru.',
            data: {
              screen: 'Notification',
              recipientId: notifications[0].id,
              notificationId: topNotification.id,
              ticketId: topNotification.ticketId,
              type: topNotification.type,
              title: topNotification.title,
            },
            sound: 'default',
          },
          trigger: null, // show immediately
        });

        return BackgroundFetch.BackgroundFetchResult.NewData;
      }
    }

    return BackgroundFetch.BackgroundFetchResult.NoData;
  } catch (error) {
    console.error('[Background Task] Error checking notifications:', error);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

// Register and configure the task
export async function registerBackgroundNotificationTask(intervalMinutes = 5) {
  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_NOTIFICATION_TASK);
    
    if (isRegistered) {
      console.log(`[Background Task] ${BACKGROUND_NOTIFICATION_TASK} is already registered.`);
    }

    await BackgroundFetch.registerTaskAsync(BACKGROUND_NOTIFICATION_TASK, {
      minimumInterval: 60 * intervalMinutes, // interval in seconds
      stopOnTerminate: false, // continue after app is closed
      startOnBoot: true, // start after device reboot
    });
    
    console.log(`[Background Task] ${BACKGROUND_NOTIFICATION_TASK} registered with ${intervalMinutes}m interval.`);
  } catch (err) {
    console.error('[Background Task] Registration failed:', err);
  }
}

export async function unregisterBackgroundNotificationTask() {
  try {
    await BackgroundFetch.unregisterTaskAsync(BACKGROUND_NOTIFICATION_TASK);
    console.log(`[Background Task] ${BACKGROUND_NOTIFICATION_TASK} unregistered.`);
  } catch (err) {
    console.error('[Background Task] Unregistration failed:', err);
  }
}
