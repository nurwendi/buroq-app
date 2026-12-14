import { AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';

export const CHAT_CATEGORY = 'chat_reply';
export const CHAT_REPLY_ACTION = 'chat_quick_reply';
const CHAT_TASK = 'BUROQ_CHAT_PUSH_TASK';

function extractData(taskData: any): Record<string, any> | null {
  try {
    const raw = taskData?.data ?? taskData?.notification?.data ?? taskData;
    if (raw?.dataString && typeof raw.dataString === 'string') {
      return JSON.parse(raw.dataString);
    }
    if (raw?.type === 'chat') return raw;
    if (taskData?.data?.type === 'chat') return taskData.data;
  } catch {
    // ignore
  }
  return null;
}

// Data-only FCM (type: chat) -> tampilkan notifikasi lokal + tombol Balas Cepat
TaskManager.defineTask(CHAT_TASK, async ({ data }: any) => {
  const payload = extractData(data);
  if (!payload || payload.type !== 'chat') return;
  if (AppState.currentState === 'active') return; // sedang dibuka; chat polling yang menangani
  await Notifications.scheduleNotificationAsync({
    content: {
      title: String(payload.title || 'Chat Tim'),
      body: String(payload.message || ''),
      data: { type: 'chat', roomId: String(payload.roomId || '') },
      categoryIdentifier: CHAT_CATEGORY,
      sound: 'default',
    },
    trigger: Platform.OS === 'android' ? { channelId: 'default' } : null,
  });
});

export async function setupChatNotifications() {
  try {
    await Notifications.setNotificationCategoryAsync(CHAT_CATEGORY, [
      {
        identifier: CHAT_REPLY_ACTION,
        buttonTitle: 'Balas',
        textInput: { submitButtonTitle: 'Kirim', placeholder: 'Tulis balasan...' },
        options: { opensAppToForeground: false },
      },
    ]);
    const registered = await TaskManager.isTaskRegisteredAsync(CHAT_TASK);
    if (!registered) {
      await Notifications.registerTaskAsync(CHAT_TASK);
    }
  } catch (err) {
    console.warn('[chat-notif] setup failed', err);
  }
}
