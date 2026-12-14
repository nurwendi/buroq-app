import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { CONFIG } from '../api/config';

/**
 * Pelapor error aplikasi (tanpa modul native): error JS yang tidak tertangani dikirim ke
 * <server>/api/client-errors lalu diteruskan server ke log & Sentry. File ini identik di kedua aplikasi.
 */
type Source = 'admin-app' | 'customer-app';

const sent = new Set<string>();

export function installErrorReporter(source: Source, getBaseUrl: () => string = () => CONFIG.API_BASE_URL) {
  const g: any = global as any;
  const ErrorUtils = g.ErrorUtils;
  if (!ErrorUtils || g.__buroqErrorReporterInstalled) return;
  g.__buroqErrorReporterInstalled = true;

  const release = String(Constants?.expoConfig?.version || '');
  const report = (error: any, fatal: boolean) => {
    try {
      const name = error?.name || 'Error';
      const message = String(error?.message || error || '');
      const key = `${name}:${message}`;
      if (!message || sent.has(key) || sent.size > 20) return;
      sent.add(key);
      fetch(`${getBaseUrl()}/api/client-errors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source, name, message, fatal,
          stack: String(error?.stack || '').slice(0, 8000),
          release,
          device: `${Platform.OS} ${Platform.Version}`,
        }),
      }).catch(() => {});
    } catch {
      // jangan pernah membuat crash baru saat melapor
    }
  };

  const previous = ErrorUtils.getGlobalHandler?.();
  ErrorUtils.setGlobalHandler((error: any, isFatal?: boolean) => {
    report(error, !!isFatal);
    previous?.(error, isFatal);
  });

  // Promise yang ditolak tanpa catch (tidak membuat crash, tetap dilaporkan)
  const tracking = g.HermesInternal?.enablePromiseRejectionTracker;
  if (typeof tracking === 'function') {
    tracking({ allRejections: true, onUnhandled: (_id: number, err: any) => report(err, false) });
  }
}
