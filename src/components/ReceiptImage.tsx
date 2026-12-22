import React, { forwardRef } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import Svg, { Path, Circle, G, Defs, LinearGradient, Stop } from 'react-native-svg';
import QRCode from 'react-native-qrcode-svg';
import { ReceiptData, formatReceiptDateTime, formatPeriod } from '../utils/printer';
import { customerQrValue } from '../utils/customerQr';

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
  sub: '#e3d3b4',
  bronze: '#c9a46a',
};

const LOGO = require('../../assets/buroq-logo-full.png');
const LOGO_RATIO = 858 / 226;
// Latar penuh struk; ganti file ini untuk memperbarui latar (rasio bebas, ditampilkan 'cover').
const BG = require('../../assets/receipt-bg.jpg');
const LOGO_WHITE = require('../../assets/buroq-logo-white.png'); // teks putih untuk latar gelap

const rp = (n: number) => `Rp ${(Number(n) || 0).toLocaleString('id-ID')}`;

/** Awan mega mendung (garis berlapis) berpusat di 0,0, lebar sekitar 90. */
const CLOUD = 'M-45 10 C-52 -2 -38 -13 -28 -6 C-26 -19 -9 -23 -3 -12 C3 -25 23 -22 24 -8 C37 -13 49 0 40 10 Z';

function Cloud({ x, y, k = 1 }: { x: number; y: number; k?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${k})`} fill="none" stroke={C.bronze} strokeLinejoin="round">
      <Path d={CLOUD} strokeWidth={1.6} strokeOpacity={0.55} fill="#0c1a26" fillOpacity={0.6} />
      <Path d={CLOUD} transform="scale(0.72) translate(0 2)" strokeWidth={1.4} strokeOpacity={0.45} />
      <Path d={CLOUD} transform="scale(0.45) translate(0 4)" strokeWidth={1.2} strokeOpacity={0.35} />
    </G>
  );
}

/** Latar atas: gelap bergradasi, awan mega mendung, menara pemancar, jalur sirkuit, garis gelombang (warna perunggu). */
function TopBand({ flip = false }: { flip?: boolean }) {
  // flip = dicerminkan atas-bawah untuk latar footer
  return (
    <Svg style={flip ? s.fband : s.band} viewBox="0 0 360 300" preserveAspectRatio="none">
      <G transform={flip ? 'translate(0 300) scale(1 -1)' : undefined}>
      <Defs>
        <LinearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#050607" />
          <Stop offset="1" stopColor="#0f2638" />
        </LinearGradient>
        <LinearGradient id="or" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#c9a46a" />
          <Stop offset="1" stopColor="#ff8a00" />
        </LinearGradient>
      </Defs>
      <Path d="M0 0 H360 V286 C280 306 220 256 140 274 C80 288 40 296 0 292 Z" fill="url(#bg)" />
      {/* garis gelombang pojok kanan atas */}
      <G fill="none" stroke={C.bronze} strokeOpacity={0.3} strokeWidth={1}>
        {[0, 6, 12, 18, 24].map((d) => <Path key={d} d={`M${250 + d} 0 C${280 + d} ${30 + d} ${320 + d} ${20 + d} 360 ${50 + d}`} />)}
      </G>
      {/* jalur sirkuit kiri atas */}
      <G fill="none" stroke={C.bronze} strokeOpacity={0.45} strokeWidth={1.4}>
        <Path d="M0 28 H40 C50 28 50 46 40 46 H22 V70 H50" />
        <Path d="M0 54 H14 C24 54 24 84 14 84 H0" />
      </G>
      <G fill={C.bronze} fillOpacity={0.6}>
        <Circle cx={40} cy={28} r={2.6} /><Circle cx={50} cy={70} r={2.6} />
      </G>
      {/* menara pemancar kanan */}
      <G fill="none" stroke={C.bronze} strokeOpacity={0.38} strokeWidth={1.4}>
        <Path d="M300 280 L320 120 L340 280 M306 236 H334 M311 196 H329 M315 160 H325 M306 236 L329 196 M334 236 L311 196 M311 196 L325 160 M329 196 L315 160" />
        <Path d="M320 120 V100" />
        <Path d="M310 112 a14 14 0 0 1 20 0" /><Path d="M304 104 a22 22 0 0 1 32 0" /><Path d="M298 96 a30 30 0 0 1 44 0" />
      </G>
      <Circle cx={320} cy={100} r={2.6} fill={C.orange} />
      {/* awan mega mendung */}
      <Cloud x={64} y={128} k={0.9} />
      <Cloud x={250} y={60} k={0.7} />
      <Cloud x={40} y={232} k={0.8} />
      <Cloud x={270} y={214} k={0.6} />
      {/* bintang kecil */}
      <G fill={C.bronze} fillOpacity={0.55}>
        <Path d="M120 210 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" /><Path d="M286 150 l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5z" />
      </G>
      <Path d="M0 274 C70 256 140 290 220 270 C280 256 330 272 360 266" fill="none" stroke="url(#or)" strokeWidth={3} />
      </G>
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
      <Image source={BG} style={s.bg} resizeMode="cover" />
      <View style={s.head}>
        <Image source={LOGO_WHITE} style={{ width: 190, height: 190 / LOGO_RATIO }} resizeMode="contain" />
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

        {data.verifyUrl || (data.customerId && /^\d+$/.test(String(data.customerId))) ? (
          <View style={s.qrRow}>
            <View style={s.qrBox}><QRCode value={data.verifyUrl || customerQrValue(String(data.customerId))} size={64} color={C.navy} backgroundColor="#ffffff" /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.qrTitle}>{data.verifyUrl ? 'Cek keaslian struk' : 'Kode pelanggan'}</Text>
              <Text style={s.qrText}>{data.verifyUrl ? 'Pindai dengan kamera HP untuk memastikan pembayaran ini tercatat di sistem Buroq.' : 'Tunjukkan kode ini ke petugas untuk pembayaran atau pengecekan.'}</Text>
            </View>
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
  page: { width: RECEIPT_WIDTH, backgroundColor: '#000000', overflow: 'hidden' },
  bg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  band: { position: 'absolute', top: 0, left: 0, width: RECEIPT_WIDTH, height: 300 },
  head: { alignItems: 'center', paddingTop: 30, paddingBottom: 22 },
  iconHalo: { width: 76, height: 76, borderRadius: 38, backgroundColor: 'rgba(201,164,106,0.3)', alignItems: 'center', justifyContent: 'center' },
  iconCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
  headTitle: { color: '#ffffff', fontSize: 20, fontWeight: '800', marginTop: 4 },
  headSub: { color: C.sub, fontSize: 12, marginTop: 4 },
  card: { zIndex: 2, elevation: 2, marginHorizontal: 12, backgroundColor: '#ffffff', borderRadius: 12, paddingHorizontal: 18, paddingTop: 18, overflow: 'hidden' },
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
  notch: { position: 'absolute', top: 200, width: 22, height: 22, borderRadius: 11, backgroundColor: '#0a0a0a' },
  scallops: { position: 'absolute', left: 0, right: 0, bottom: -11, flexDirection: 'row', justifyContent: 'space-around' },
  scallop: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#0a0a0a' },
  qrRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16, borderTopWidth: 1, borderStyle: 'dashed', borderTopColor: C.line, paddingTop: 14 },
  qrBox: { padding: 4, backgroundColor: '#ffffff', borderRadius: 8, borderWidth: 1, borderColor: C.line },
  qrTitle: { color: C.text, fontSize: 12, fontWeight: '700' },
  qrText: { color: C.label, fontSize: 11, marginTop: 2 },
  foot: { alignItems: 'center', paddingTop: 20, paddingBottom: 24 },
  fband: { position: 'absolute', left: 0, bottom: 0, width: RECEIPT_WIDTH, height: 190 },
  footTitle: { color: '#ffffff', fontSize: 13, fontWeight: '700' },
  footSub: { color: C.sub, fontSize: 11, marginTop: 3 },
});
