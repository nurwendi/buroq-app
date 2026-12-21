/** Isi kode QR pelanggan: hanya ID pelanggan (tanpa data rahasia). */
export const CUSTOMER_QR_PREFIX = 'BUROQ:';

export function customerQrValue(customerId: string) {
  return `${CUSTOMER_QR_PREFIX}${String(customerId || '').trim()}`;
}

/** Ambil ID pelanggan dari hasil scan ("BUROQ:123", atau ID polos). */
export function parseCustomerQr(raw: string): string | null {
  const v = String(raw || '').trim();
  if (!v) return null;
  const id = v.toUpperCase().startsWith(CUSTOMER_QR_PREFIX) ? v.slice(CUSTOMER_QR_PREFIX.length) : v;
  return /^[A-Za-z0-9._@-]{2,64}$/.test(id) ? id : null;
}
