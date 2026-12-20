import React, { forwardRef } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { ReceiptData, formatReceiptDateTime, formatPeriod } from '../utils/printer';

/**
 * Gambar struk bergaya tiket (warna logo Buroq) untuk dibagikan:
 * latar atas biru bergradasi + ikon logo, kartu putih bertanda air logo dengan takik samping & tepi bawah bergerigi.
 * Warna sengaja tetap (tidak ikut tema gelap/terang) karena hasilnya berupa gambar yang dikirim ke pelanggan.
 */
export const RECEIPT_WIDTH = 360;

const C = {
  page: '#f4f6f8',
  navy: '#0b4a75',
  blue: '#1f7fc2',
  orange: '#ff9a1a',
  orangeDeep: '#e57f00',
  text: '#0e2533',
  label: '#5b6b78',
  line: '#e3e9ef',
  sub: '#d6e8f6',
};

const LOGO = require('../../assets/buroq-logo-full.png');
const LOGO_RATIO = 858 / 226;
const MARK = require('../../assets/buroq-mark.png');
const MARK_RATIO = 231 / 180;

const rp = (n: number) => `Rp ${(Number(n) || 0).toLocaleString('id-ID')}`;

function TopBand() {
  return (
    <Svg style={s.band} viewBox="0 0 360 300" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={C.navy} />
          <Stop offset="1" stopColor={C.blue} />
        </LinearGradient>
        <LinearGradient id="or" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#ffb347" />
          <Stop offset="1" stopColor="#ff7a00" />
        </LinearGradient>
      </Defs>
      <Path d="M0 0 H360 V286 C280 306 220 256 140 274 C80 288 40 296 0 292 Z" fill="url(#bg)" />
      <Path d="M0 100 C80 40 170 180 360 70" fill="none" stroke="#ffffff" strokeOpacity={0.12} strokeWidth={1.5} />
      <Path d="M140 0 C170 100 260 170 360 150" fill="none" stroke="#ffffff" strokeOpacity={0.12} strokeWidth={1.5} />
      <Path d="M0 210 C100 160 200 240 360 190 V0 H270 C300 100 140 140 0 130 Z" fill="#ffffff" fillOpacity={0.05} />
      <Path d="M0 274 C70 256 140 290 220 270 C280 256 330 272 360 266" fill="none" stroke="url(#or)" strokeWidth={3} />
    </Svg>
  );
}

/** Tanda air logo Buroq kecil, rapat, miring. */
function Watermark() {
  const w = 70, h = w / LOGO_RATIO;
  return (
    <View style={s.wmWrap} pointerEvents="none">
      {Array.from({ length: 22 }).map((_, r) => (
        <View key={r} style={[s.wmRow, { marginLeft: r % 2 ? 0 : w * 0.6 }]}>
          {Array.from({ length: 7 }).map((__, c) => <Image key={c} source={LOGO} style={{ width: w, height: h, marginRight: 24, opacity: 0.06 }} resizeMode="contain" />)}
        </View>
      ))}
    </View>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <View style={s.row}>
      <Text style={s.rowLabel}>{label}</Text>
      <View style={{ flexShrink: 1, alignItems: 'flex-end' }}>
        {typeof value === 'string' ? <Text style={s.rowValue}>{value}</Text> : value}
      </View>
    </View>
  );
}

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

const ReceiptImage = forwardRef<View, { data: ReceiptData }>(({ data }, ref) => {
  const when = formatReceiptDateTime(data.date);
  const periods = (data.periods && data.periods.length ? data.periods : (data.period ? String(data.period).split(/\s*,\s*/) : []))
    .map((p) => formatPeriod(p)).filter(Boolean);
  const unpaid = Array.isArray(data.unpaid) ? data.unpaid : null;
  const sisa = (unpaid || []).reduce((t, u) => t + (Number(u.amount) || 0), 0);
  const customer = (data.customerName && data.customerName.toLowerCase() !== 'unknown') ? data.customerName : (data.username || data.customerName || '-');
  const isPaid = !data.status || data.status.toUpperCase() === 'PAID';

  return (
    <View ref={ref} collapsable={false} style={s.page}>
      <TopBand />
      <View style={s.head}>
        <View style={s.iconHalo}>
          <View style={s.iconCircle}>
            <Image source={MARK} style={{ width: 34, height: 34 / MARK_RATIO }} resizeMode="contain" />
          </View>
        </View>
        <Text style={s.headTitle}>{isPaid ? 'Pembayaran Berhasil' : 'Belum Dibayar'}</Text>
        <Text style={s.headSub}>{when.date}{when.time ? `, ${when.time}` : ''}</Text>
      </View>

      <View style={s.card}>
        <Watermark />
        <Text style={s.small}>Total dibayar</Text>
        <Text style={s.total}>{rp(data.amount)}</Text>
        <View style={[s.row, { marginTop: 6 }]}>
          <Text style={s.rowLabel}>No. Invoice</Text>
          <Text style={[s.rowValue, { flexShrink: 1, textAlign: 'right' }]}>{data.invoiceNumber}</Text>
        </View>

        <View style={s.box}>
          <Text style={s.boxTitle}>Pelanggan</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
            <View style={s.avatar}><Text style={s.avatarText}>{initials(customer)}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={s.custName}>{customer.toUpperCase()}</Text>
              {data.customerId ? <Text style={s.custSub}>ID: {String(data.customerId)}</Text> : null}
              {data.agentFullName ? <Text style={s.custSub}>Petugas: {data.agentFullName}</Text> : null}
            </View>
          </View>
        </View>

        <View style={s.divider} />
        <Row label="Tanggal" value={when.date} />
        {when.time ? <Row label="Waktu" value={when.time} /> : null}
        <Row label="Metode" value={data.paymentMethod} />
        {periods.length > 0 && (
          <Row label="Periode" value={<>{periods.map((p) => <Text key={p} style={[s.rowValue, { textAlign: 'right' }]}>{p}</Text>)}</>} />
        )}

        {unpaid && unpaid.length > 0 ? (
          <View style={s.unpaid}>
            <Text style={[s.unpaidText, { fontWeight: '700', marginBottom: 4 }]}>Belum dibayar</Text>
            {unpaid.map((u) => (
              <View key={u.period} style={s.unpaidRow}>
                <Text style={s.unpaidText}>{formatPeriod(u.period)}</Text>
                <Text style={s.unpaidText}>{rp(u.amount)}</Text>
              </View>
            ))}
            <View style={[s.unpaidRow, s.unpaidTotal]}>
              <Text style={[s.unpaidText, { fontWeight: '700' }]}>Total sisa</Text>
              <Text style={[s.unpaidText, { fontWeight: '700' }]}>{rp(sisa)}</Text>
            </View>
          </View>
        ) : unpaid ? (
          <View style={{ alignItems: 'center', marginTop: 14 }}>
            <View style={s.lunas}><Text style={s.lunasText}>Status: LUNAS</Text></View>
          </View>
        ) : null}

        <View style={{ height: 34 }} />
        {/* takik samping */}
        <View style={[s.notch, { left: -11 }]} />
        <View style={[s.notch, { right: -11 }]} />
        {/* tepi bawah bergerigi */}
        <View style={s.scallops}>
          {Array.from({ length: 12 }).map((_, i) => <View key={i} style={s.scallop} />)}
        </View>
      </View>

      <View style={s.foot}>
        <Text style={s.footTitle}>Terima kasih telah berlangganan</Text>
        <Text style={s.footSub}>Buroq Sarana Informatika · ASN-140390</Text>
      </View>
    </View>
  );
});

export default ReceiptImage;

const s = StyleSheet.create({
  page: { width: RECEIPT_WIDTH, backgroundColor: C.page, overflow: 'hidden' },
  band: { position: 'absolute', top: 0, left: 0, width: RECEIPT_WIDTH, height: 300 },
  head: { alignItems: 'center', paddingTop: 30, paddingBottom: 22 },
  iconHalo: { width: 76, height: 76, borderRadius: 38, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  iconCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
  headTitle: { color: '#ffffff', fontSize: 20, fontWeight: '800', marginTop: 14 },
  headSub: { color: C.sub, fontSize: 12, marginTop: 4 },
  card: { marginHorizontal: 12, backgroundColor: '#ffffff', borderRadius: 12, borderWidth: 1, borderColor: '#dde5ec', paddingHorizontal: 18, paddingTop: 18, overflow: 'hidden' },
  wmWrap: { position: 'absolute', top: -80, left: -120, width: RECEIPT_WIDTH + 240, transform: [{ rotate: '-30deg' }] },
  wmRow: { flexDirection: 'row', marginBottom: 22 },
  small: { color: C.label, fontSize: 12, textAlign: 'center' },
  total: { color: C.navy, fontSize: 30, fontWeight: '800', textAlign: 'center', marginTop: 2 },
  box: { marginTop: 12, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, backgroundColor: 'rgba(255,255,255,0.85)' },
  boxTitle: { color: C.text, fontSize: 12, fontWeight: '700' },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.navy, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  avatarText: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  custName: { color: C.text, fontSize: 14, fontWeight: '700' },
  custSub: { color: C.label, fontSize: 11, marginTop: 2 },
  divider: { height: 1, backgroundColor: C.line, marginTop: 14, marginBottom: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, gap: 12 },
  rowLabel: { color: C.label, fontSize: 13 },
  rowValue: { color: C.text, fontSize: 13, fontWeight: '600' },
  unpaid: { marginTop: 12, backgroundColor: 'rgba(253,238,238,0.97)', borderWidth: 1, borderColor: '#f0b8b8', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14 },
  unpaidRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  unpaidTotal: { borderTopWidth: 1, borderStyle: 'dashed', borderTopColor: '#f0b8b8', marginTop: 6, paddingTop: 6 },
  unpaidText: { color: '#9a2b2b', fontSize: 13 },
  lunas: { backgroundColor: '#e7f6ee', borderWidth: 1, borderColor: '#1f9d63', borderRadius: 999, paddingHorizontal: 18, paddingVertical: 6 },
  lunasText: { color: '#14774a', fontSize: 14, fontWeight: '700', letterSpacing: 1 },
  notch: { position: 'absolute', top: 200, width: 22, height: 22, borderRadius: 11, backgroundColor: C.page, borderWidth: 1, borderColor: '#dde5ec' },
  scallops: { position: 'absolute', left: 0, right: 0, bottom: -11, flexDirection: 'row', justifyContent: 'space-around' },
  scallop: { width: 20, height: 20, borderRadius: 10, backgroundColor: C.page },
  foot: { alignItems: 'center', paddingTop: 20, paddingBottom: 24 },
  footTitle: { color: C.text, fontSize: 13, fontWeight: '700' },
  footSub: { color: C.label, fontSize: 11, marginTop: 3 },
});
