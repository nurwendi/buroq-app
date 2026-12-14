import AsyncStorage from '@react-native-async-storage/async-storage';
import { CONFIG } from '../api/config';

/**
 * Catatan "notifikasi yang sudah ditampilkan", disimpan permanen per user.
 * Dipakai bersama oleh pemeriksa di layar depan (NativeNotificationHandler) dan latar belakang
 * (BackgroundService) agar notifikasi lama TIDAK muncul lagi setelah login ulang / aplikasi dibuka ulang.
 *
 * Aturan: tampilkan hanya yang belum dibaca, belum pernah ditampilkan, DAN dibuat setelah
 * notifikasi terbaru yang sudah diketahui. Saat pertama kali dipakai di perangkat, semua yang ada
 * dianggap sudah diketahui (tidak ada "banjir" notifikasi lama).
 */
type Seen = { since: string; ids: string[] };
type Recipient = { id: string; isRead?: boolean; notification?: { createdAt?: string } };

const MAX_IDS = 300;
const keyFor = (userId: string) => `notif_seen_v2_${userId}`;

export async function currentUserId(): Promise<string | null> {
  try {
    const raw = await AsyncStorage.getItem(CONFIG.USER_KEY);
    return raw ? String(JSON.parse(raw)?.id || '') || null : null;
  } catch {
    return null;
  }
}

const createdAt = (r: Recipient) => r?.notification?.createdAt || '';

let lock: Promise<unknown> = Promise.resolve();

/** Kembalikan notifikasi yang perlu ditampilkan sekarang & tandai sebagai sudah ditampilkan. */
export function takeNewNotifications<T extends Recipient>(list: T[], userId: string | null): Promise<T[]> {
  const run = async (): Promise<T[]> => {
    if (!userId || !Array.isArray(list)) return [];
    const key = keyFor(userId);
    const newest = list.reduce((m, r) => (createdAt(r) > m ? createdAt(r) : m), '');

    let seen: Seen | null = null;
    try {
      const raw = await AsyncStorage.getItem(key);
      seen = raw ? JSON.parse(raw) : null;
    } catch {
      seen = null;
    }

    if (!seen) {
      await AsyncStorage.setItem(key, JSON.stringify({ since: newest || new Date().toISOString(), ids: list.map((r) => r.id).slice(0, MAX_IDS) }));
      return [];
    }

    const fresh = list.filter((r) => !r.isRead && !seen!.ids.includes(r.id) && createdAt(r) > seen!.since);
    const next: Seen = {
      since: newest > seen.since ? newest : seen.since,
      ids: [...list.map((r) => r.id), ...seen.ids].filter((v, i, a) => a.indexOf(v) === i).slice(0, MAX_IDS),
    };
    await AsyncStorage.setItem(key, JSON.stringify(next));
    return fresh;
  };
  const p = lock.then(run, run);
  lock = p.catch(() => undefined);
  return p;
}
