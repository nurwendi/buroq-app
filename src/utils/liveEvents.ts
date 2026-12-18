import { AppState, AppStateStatus } from 'react-native';
import EventSource from 'react-native-sse';
import { useEffect, useRef } from 'react';
import apiClient from '../api/client';
import { getToken } from './tokenStorage';

/**
 * Pembaruan langsung dari server (Server-Sent Events, /api/events) — pengganti polling tiap 20 detik.
 * Event: notifications {count} | chat {at} | status {at}
 * Satu koneksi untuk seluruh aplikasi; hanya tersambung saat aplikasi terbuka (hemat baterai & kuota),
 * putus saat aplikasi ke latar belakang, dan otomatis menyambung ulang.
 */
type Handler = (data: any) => void;
const listeners: Record<string, Set<Handler>> = {};
let es: EventSource<string> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let retryMs = 2000;
let started = false;
let connected = false;

function emit(type: string, raw: any) {
  let data: any = raw;
  try { data = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { /* teks biasa */ }
  listeners[type]?.forEach((fn) => { try { fn(data); } catch { /* abaikan */ } });
}

async function connect() {
  disconnect(false);
  const token = await getToken().catch(() => null);
  const base = String(apiClient.defaults.baseURL || '').replace(/\/+$/, '');
  if (!token || !base || AppState.currentState !== 'active') return;
  const src = new EventSource<string>(`${base}/api/events`, {
    headers: { Authorization: `Bearer ${token}` },
    pollingInterval: 0, // sambung ulang diatur sendiri di bawah
  });
  es = src;
  src.addEventListener('open', () => { connected = true; retryMs = 2000; emit('connected', {}); });
  ['notifications', 'chat', 'status', 'ready'].forEach((t) => src.addEventListener(t as any, (e: any) => emit(t, e?.data)));
  const retry = () => {
    connected = false;
    if (es !== src) return;
    disconnect(false);
    if (AppState.currentState !== 'active') return;
    retryTimer = setTimeout(connect, retryMs);
    retryMs = Math.min(retryMs * 2, 60000);
  };
  src.addEventListener('error', retry);
  src.addEventListener('close', retry);
}

function disconnect(clearRetry = true) {
  if (clearRetry && retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
  if (es) {
    const old = es;
    es = null;
    try { old.removeAllEventListeners(); old.close(); } catch { /* sudah tertutup */ }
  }
  connected = false;
}

/** Mulai saluran (dipanggil sekali setelah login). Aman dipanggil berkali-kali. */
export function startLiveEvents() {
  if (started) { if (!es) connect(); return; }
  started = true;
  AppState.addEventListener('change', (st: AppStateStatus) => {
    if (st === 'active') { retryMs = 2000; connect(); } else { disconnect(); }
  });
  connect();
}
export function stopLiveEvents() { disconnect(); }
export function isLiveConnected() { return connected; }

/** Dengarkan sebuah event; mengembalikan fungsi untuk berhenti. */
export function onLiveEvent(type: string, fn: Handler) {
  (listeners[type] ||= new Set()).add(fn);
  return () => { listeners[type]?.delete(fn); };
}

/** Hook: jalankan fn setiap event `type` datang (fn terbaru selalu dipakai). */
export function useLiveEvent(type: string, fn: Handler) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => onLiveEvent(type, (d) => ref.current(d)), [type]);
}
