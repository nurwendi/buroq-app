import React, { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import Share, { Social } from 'react-native-share';
import apiClient from '../api/client';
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
  const pending = useRef<{ resolve: () => void; reject: (e: any) => void; wa?: string; caption?: string } | null>(null);

  const onLayout = useCallback(async () => {
    const job = pending.current;
    if (!job || !ref.current) return;
    pending.current = null;
    try {
      // beri waktu gambar logo & svg selesai digambar
      await new Promise((r) => setTimeout(r, 250));
      const uri = await captureRef(ref, { format: 'png', quality: 1, result: 'tmpfile', width: 1080 });
      const fileUrl = uri.startsWith('file://') ? uri : `file://${uri}`;
      if (job.wa !== undefined) {
        await sendToWhatsApp(fileUrl, job.wa, job.caption);
      } else {
        if (!(await Sharing.isAvailableAsync())) throw new Error('Fitur bagikan tidak tersedia di perangkat ini');
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Bagikan struk pembayaran' });
      }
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

  /** Kirim struk (gambar) langsung ke chat WhatsApp pelanggan. Nomor diambil dari data pelanggan bila tidak diberikan. */
  const sendReceiptWhatsApp = useCallback(async (d: ReceiptData, phone?: string) => {
    let raw = phone || '';
    if (!raw && d.username) {
      try { const r = await apiClient.get(`/api/customers/${encodeURIComponent(d.username)}`); raw = r.data?.phone || r.data?.customer?.phone || ''; } catch { /* pakai pilihan kontak */ }
    }
    const caption = `Terima kasih, pembayaran ${d.invoiceNumber} sebesar Rp ${(Number(d.amount) || 0).toLocaleString('id-ID')} sudah kami terima. Berikut bukti pembayarannya.\n\nBuroq Sarana Informatika`;
    return new Promise<void>((resolve, reject) => {
      pending.current = { resolve, reject, wa: normalizeWa(raw), caption };
      setData(d);
    });
  }, []);

  const receiptHost = data ? (
    <View pointerEvents="none" style={{ position: 'absolute', left: -10000, top: 0 }} onLayout={onLayout}>
      <ReceiptImage ref={ref} data={data} />
    </View>
  ) : null;

  return { shareReceipt, sendReceiptWhatsApp, receiptHost };
}

/** 0812... / +62 812... / 812... -> 62812... ; kosong jika tidak valid */
export function normalizeWa(phone: string) {
  let n = String(phone || '').replace(/\D/g, '');
  if (n.startsWith('0')) n = '62' + n.slice(1);
  else if (n.startsWith('8')) n = '62' + n;
  return n.length >= 10 ? n : '';
}

async function sendToWhatsApp(url: string, number: string, caption?: string) {
  const base = { url, type: 'image/png', filename: 'struk-buroq', message: caption } as any;
  for (const social of [Social.Whatsapp, Social.Whatsappbusiness]) {
    try {
      await Share.shareSingle({ ...base, social, ...(number ? { whatsAppNumber: number } : {}) });
      return;
    } catch (e: any) {
      const msg = String(e?.message || e);
      if (/cancel|dismiss/i.test(msg)) return;
      if (!/not installed|install|ActivityNotFound|No Activity/i.test(msg)) throw e;
    }
  }
  throw new Error('WhatsApp tidak terpasang di HP ini. Gunakan tombol Bagikan.');
}
