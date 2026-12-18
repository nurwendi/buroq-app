import React, { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import ReceiptImage from './ReceiptImage';
import type { ReceiptData } from '../utils/printer';

/**
 * Bagikan struk sebagai gambar PNG.
 * Pakai: const { shareReceipt, receiptHost } = useReceiptShare(); lalu render {receiptHost} di layar.
 * Struk dirender di luar layar, difoto (resolusi 3x), lalu dibuka menu bagikan Android.
 */
export function useReceiptShare() {
  const [data, setData] = useState<ReceiptData | null>(null);
  const ref = useRef<View>(null);
  const pending = useRef<{ resolve: () => void; reject: (e: any) => void } | null>(null);

  const onLayout = useCallback(async () => {
    const job = pending.current;
    if (!job || !ref.current) return;
    pending.current = null;
    try {
      // beri waktu gambar logo & svg selesai digambar
      await new Promise((r) => setTimeout(r, 250));
      const uri = await captureRef(ref, { format: 'png', quality: 1, result: 'tmpfile', width: 1080 });
      if (!(await Sharing.isAvailableAsync())) throw new Error('Fitur bagikan tidak tersedia di perangkat ini');
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Bagikan struk pembayaran' });
      job.resolve();
    } catch (e) {
      job.reject(e);
    } finally {
      setData(null);
    }
  }, []);

  const shareReceipt = useCallback((d: ReceiptData) => new Promise<void>((resolve, reject) => {
    pending.current = { resolve, reject };
    setData(d);
  }), []);

  const receiptHost = data ? (
    <View pointerEvents="none" style={{ position: 'absolute', left: -10000, top: 0 }} onLayout={onLayout}>
      <ReceiptImage ref={ref} data={data} />
    </View>
  ) : null;

  return { shareReceipt, receiptHost };
}
