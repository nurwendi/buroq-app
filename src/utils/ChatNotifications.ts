import { AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient, { updateApiBaseUrl } from '../api/client';
import { CONFIG } from '../api/config';

/**
 * Notifikasi chat dengan "Balas cepat" (seperti WhatsApp): balasan diketik langsung di notifikasi,
 * dikirim tanpa membuka aplikasi.
 *
 * Alur: server mengirim FCM data-only (type: chat) -> tugas latar belakang ini menampilkan notifikasi
 * lokal dengan tombol "Balas" -> balasan diterima di tugas yang sama (atau listener jika aplikasi terbuka)
 * -> dikirim ke /api/chat/rooms/:id/messages.
 */
export const CHAT_CATEGORY = 'chat_reply';
export const CHAT_REPLY_ACTION = 'chat_quick_reply';
export const CHAT_READ_ACTION = 'chat_mark_read';
const CHAT_TASK = 'BUROQ_CHAT_PUSH_TASK';

const handledReplies = new Set<string>();

/** Ruang chat yang sedang dibuka di layar (notifikasi untuk ruang ini tidak ditampilkan). */
let activeRoomId: string | null = null;
export function setActiveChatRoom(roomId: string | null) {
  activeRoomId = roomId;
}

/** Push chat mentah dari server (belum punya tombol Balas) saat aplikasi terbuka: tampilkan versi dengan tombol Balas. */
export function isRawChatPush(notification: any) {
  const c = notification?.request?.content;
  return c?.data?.type === 'chat' && !c?.categoryIdentifier;
}
export async function showChatFromForegroundPush(notification: any) {
  const d = notification?.request?.content?.data || {};
  if (!d.roomId || String(d.roomId) === activeRoomId) return;
  await showChatNotification({ roomId: String(d.roomId), title: d.chatTitle ?? d.title, message: d.chatText ?? d.message });
}

function extractData(taskData: any): Record<string, any> | null {
  try {
    const raw = taskData?.data ?? taskData?.notification?.data ?? taskData;
    if (raw?.dataString && typeof raw.dataString === 'string') return JSON.parse(raw.dataString);
    if (raw?.type === 'chat') return raw;
    if (taskData?.data?.type === 'chat') return taskData.data;
  } catch {
    // abaikan
  }
  return null;
}

/** Notifikasi per ruang chat memakai id tetap, jadi pesan baru menggantikan yang lama (tidak menumpuk). */
const notifIdFor = (roomId: string) => `chat-${roomId}`;

export async function showChatNotification(payload: { roomId: string; title?: string; message?: string }) {
  await Notifications.scheduleNotificationAsync({
    identifier: notifIdFor(payload.roomId),
    content: {
      title: String(payload.title || 'Chat Tim'),
      body: String(payload.message || ''),
      data: { type: 'chat', roomId: String(payload.roomId) },
      categoryIdentifier: CHAT_CATEGORY,
      sound: 'default',
    },
    trigger: Platform.OS === 'android' ? { channelId: 'chat' } : null,
  });
}

async function ensureApiReady() {
  try {
    const savedUrl = await AsyncStorage.getItem(CONFIG.SERVER_URL_KEY);
    if (savedUrl) updateApiBaseUrl(savedUrl);
  } catch {
    // pakai URL bawaan
  }
}

/** Kirim balasan dari notifikasi. Aman dipanggil dua kali untuk respons yang sama. */
export async function handleChatAction(response: any): Promise<boolean> {
  const action = response?.actionIdentifier;
  if (action !== CHAT_REPLY_ACTION && action !== CHAT_READ_ACTION) return false;
  const request = response?.notification?.request;
  const roomId = String(request?.content?.data?.roomId || '');
  const notifId = request?.identifier || (roomId ? notifIdFor(roomId) : '');
  if (!roomId) return true;

  const text = String(response?.userText || '').trim();
  const dedupeKey = `${notifId}|${action}|${text}|${response?.notification?.date || ''}`;
  if (handledReplies.has(dedupeKey)) return true;
  handledReplies.add(dedupeKey);

  await ensureApiReady();
  try {
    if (action === CHAT_REPLY_ACTION && text) {
      await apiClient.post(`/api/chat/rooms/${roomId}/messages`, { content: text });
    } else if (action === CHAT_READ_ACTION) {
      await apiClient.get(`/api/chat/rooms/${roomId}/messages`, { params: { limit: 1 } }).catch(() => {});
    }
    if (notifId) await Notifications.dismissNotificationAsync(notifId);
  } catch (e: any) {
    handledReplies.delete(dedupeKey);
    // Beri tahu bahwa balasan gagal, pengguna bisa mencoba lagi dari notifikasi ini
    await Notifications.scheduleNotificationAsync({
      identifier: notifIdFor(roomId),
      content: {
        title: 'Balasan belum terkirim',
        body: text ? `"${text.slice(0, 80)}" — periksa koneksi lalu coba lagi.` : 'Periksa koneksi lalu coba lagi.',
        data: { type: 'chat', roomId },
        categoryIdentifier: CHAT_CATEGORY,
      },
      trigger: Platform.OS === 'android' ? { channelId: 'chat' } : null,
    }).catch(() => {});
  }
  return true;
}

// Tugas latar belakang: menerima push chat (data-only) DAN balasan dari tombol notifikasi saat aplikasi tertutup
TaskManager.defineTask(CHAT_TASK, async ({ data }: any) => {
  if (data?.actionIdentifier) {
    await handleChatAction(data);
    return;
  }
  const payload = extractData(data);
  if (!payload || payload.type !== 'chat' || !payload.roomId) return;
  if (AppState.currentState === 'active') return; // aplikasi terbuka: layar chat yang menampilkan
  await showChatNotification({
    roomId: String(payload.roomId),
    title: payload.chatTitle ?? payload.title,
    message: payload.chatText ?? payload.message,
  });
});

export async function setupChatNotifications() {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('chat', {
        name: 'Chat',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 200, 120, 200],
      });
    }
    await Notifications.setNotificationCategoryAsync(CHAT_CATEGORY, [
      {
        identifier: CHAT_REPLY_ACTION,
        buttonTitle: 'Balas',
        textInput: { submitButtonTitle: 'Kirim', placeholder: 'Tulis balasan…' },
        options: { opensAppToForeground: false },
      },
      {
        identifier: CHAT_READ_ACTION,
        buttonTitle: 'Tandai dibaca',
        options: { opensAppToForeground: false },
      },
    ]);
    const registered = await TaskManager.isTaskRegisteredAsync(CHAT_TASK);
    if (!registered) await Notifications.registerTaskAsync(CHAT_TASK);
  } catch (err) {
    console.warn('[chat-notif] setup failed', err);
  }
}
