import type { AlertButton } from '../components/GlassAlert';

type NativeButton = { text?: string; onPress?: () => void; style?: 'default' | 'cancel' | 'destructive' };

/** Ubah tombol gaya Alert.alert (onPress opsional) ke format pop-up kustom (onPress wajib). */
export function alertButtons(buttons?: NativeButton[]): AlertButton[] | undefined {
  if (!buttons || !buttons.length) return undefined;
  return buttons.map((b) => ({ text: b.text || 'OK', style: b.style, onPress: b.onPress || (() => {}) }));
}
