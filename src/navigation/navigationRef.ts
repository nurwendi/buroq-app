import { createNavigationContainerRef } from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef<any>();

interface PendingRoute {
  screen: string;
  params?: Record<string, any>;
}

let pendingRoute: PendingRoute | null = null;
let isUserAuthenticated = false;

export function setNotificationAuthReady(authenticated: boolean) {
  isUserAuthenticated = authenticated;
  if (authenticated) {
    flushPendingNotificationNavigation();
  }
}

export function flushPendingNotificationNavigation() {
  if (!pendingRoute) return;
  if (!isUserAuthenticated || !navigationRef.isReady()) return;

  const target = pendingRoute;
  pendingRoute = null;

  try {
    navigationRef.navigate('Main', {
      screen: target.screen,
      params: target.params,
    });
  } catch (e) {
    console.warn('[NotificationNav] Failed to navigate:', e);
  }
}

export function navigateToMainScreen(screen: string, params?: Record<string, any>) {
  if (isUserAuthenticated && navigationRef.isReady()) {
    try {
      navigationRef.navigate('Main', { screen, params });
      return;
    } catch (e) {
      console.warn('[NotificationNav] Direct navigate error, queueing:', e);
    }
  }
  pendingRoute = { screen, params };
}

export function navigateFromNotification(
  rawData: any,
  fallbackTitle?: string | null,
  fallbackBody?: string | null
) {
  let data: any = rawData || {};
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      data = {};
    }
  }
  if (typeof data?.body === 'string' && data.body.trim().startsWith('{')) {
    try {
      data = { ...data, ...JSON.parse(data.body) };
    } catch {
      // ignore non-JSON body string
    }
  }

  const title = String(data?.title || fallbackTitle || '');
  const body = String(data?.message || fallbackBody || '');

  if (data?.type === 'chat' || data?.screen === 'Chat') {
    navigateToMainScreen('Chat', {
      roomId: data?.roomId ? String(data.roomId) : undefined,
      ts: Date.now(),
    });
    return;
  }

  const isPppoeMonitor =
    data?.screen === 'PppoeNotify' ||
    data?.category === 'pppoe_monitor' ||
    /(?:pppoe|router)\s+(?:connected|disconnected|terhubung|terputus)|aktivitas\s+pppoe|pppoe\s+alert/i.test(title) ||
    /total\s+pppoe\s+off/i.test(body);

  if (isPppoeMonitor) {
    navigateToMainScreen('PppoeNotify', {
      highlightId: data?.itemId || data?.id || '',
      highlightTitle: title,
      ts: Date.now(),
    });
    return;
  }

  const notificationId =
    data?.notificationId ||
    data?.notification?.id ||
    data?.id ||
    '';
  const recipientId = data?.recipientId || '';
  const ticketId = data?.ticketId || data?.notification?.ticketId || '';

  navigateToMainScreen('Notification', {
    notificationId: String(notificationId),
    recipientId: String(recipientId),
    ticketId: String(ticketId),
    title,
    ts: Date.now(),
  });
}
