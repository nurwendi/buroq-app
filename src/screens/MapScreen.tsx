import React, { useState, useEffect, useMemo, useRef } from 'react';
import { View, StyleSheet, Text, Platform, ActivityIndicator, ScrollView, Linking } from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { ArrowLeft, RefreshCw, AlertCircle, Wifi, WifiOff, Layers } from 'lucide-react-native';
import MapView, { Marker, Callout, PROVIDER_GOOGLE } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLanguage } from '../context/LanguageContext';
import { customerService } from '../services/customerService';
import { pppoeService } from '../services/pppoeService';
import apiClient from '../api/client';
import { COLORS } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import CyberGlowBackground from '../components/CyberGlowBackground';

import { palette, GOLD_BORDER, GOLD_DIVIDER, TEXT_ON_PRIMARY } from '../theme/palette';
// Warna status (sama dengan peta web): hijau online, merah offline, oranye isolir, ungu redaman buruk
const SIGNAL_COLORS: Record<string, string> = { emerald: '#10b981', rose: '#f43f5e', orange: '#f97316', weak: '#a855f7' };
type Kind = 'emerald' | 'rose' | 'orange' | 'weak';
const KIND_LABEL: Record<Kind, string> = { emerald: 'Online', rose: 'Offline', orange: 'Isolir', weak: 'Redaman buruk' };

/** Penanda berupa ikon SINYAL besar (bukan pin). */
const SignalMarker = React.memo(function SignalMarker({ kind, size = 44 }: { kind: Kind; size?: number }) {
  const Icon = kind === 'rose' ? WifiOff : Wifi;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: SIGNAL_COLORS[kind], borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center', opacity: 1, elevation: 4 }}>
      <Icon size={size * 0.5} color="#fff" strokeWidth={2.6} style={kind === 'weak' ? { opacity: 0.55 } : undefined} />
    </View>
  );
});

export default function MapScreen({ navigation }: any) {
  const { isDark, colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rawCustomers, setRawCustomers] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'online' | 'offline' | 'isolir' | 'weak_signal'>('all');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const customersData = await customerService.getMapCustomers();
      setRawCustomers(Array.isArray(customersData) ? customersData : []);
    } catch (err: any) {
      console.error(err);
      setError("Gagal: " + (err.message || String(err)));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const counts = useMemo(() => {
    let all = 0, online = 0, offline = 0, isolir = 0, weak_signal = 0;
    for (const c of rawCustomers) {
      if (!c?.coordinates) continue;
      const parts = String(c.coordinates).split(',');
      if (parts.length !== 2 || isNaN(parseFloat(parts[0])) || isNaN(parseFloat(parts[1]))) continue;
      all++;
      const isOnline = Boolean(c.isOnline);
      const isIsolir = Boolean(c.isIsolir || c.disabled);
      if (isIsolir) isolir++;
      else if (isOnline) online++;
      else offline++;
      if (c.rx_power !== null && c.rx_power !== undefined && c.rx_power !== '-' && parseFloat(c.rx_power) < -25) {
        weak_signal++;
      }
    }
    return { all, online, offline, isolir, weak_signal };
  }, [rawCustomers]);

  // Titik pelanggan untuk Google Maps (sudah difilter sesuai pilihan status)
  const points = useMemo(() => {
    const out: { id: string; lat: number; lng: number; kind: Kind; name: string; username: string; address: string; rx: string }[] = [];
    for (const c of rawCustomers) {
      if (!c?.coordinates) continue;
      const parts = String(c.coordinates).split(',');
      if (parts.length !== 2) continue;
      let lat = parseFloat(parts[0]);
      let lng = parseFloat(parts[1]);
      if (isNaN(lat) || isNaN(lng)) continue;
      if (Math.abs(lat) > 90 && Math.abs(lng) <= 90) { const tmp = lat; lat = lng; lng = tmp; }
      const isOnline = Boolean(c.isOnline);
      const isIsolir = Boolean(c.isIsolir || c.disabled);
      const isWeak = c.rx_power !== null && c.rx_power !== undefined && c.rx_power !== '-' && parseFloat(c.rx_power) < -25;
      if (statusFilter === 'online' && (isIsolir || !isOnline)) continue;
      if (statusFilter === 'offline' && (isIsolir || isOnline)) continue;
      if (statusFilter === 'isolir' && !isIsolir) continue;
      if (statusFilter === 'weak_signal' && !isWeak) continue;
      const kind: Kind = isIsolir ? 'orange' : !isOnline ? 'rose' : isWeak ? 'weak' : 'emerald';
      out.push({ id: String(c.id || c.username), lat, lng, kind, name: c.name || c.username || '-', username: c.username || '-', address: c.address || '-', rx: c.rx_power || '-' });
    }
    return out;
  }, [rawCustomers, statusFilter]);

  const mapRef = useRef<MapView>(null);
  const [mapType, setMapType] = useState<'hybrid' | 'standard'>('hybrid');
  const fitAll = () => {
    if (!mapRef.current || points.length === 0) return;
    mapRef.current.fitToCoordinates(points.map((p) => ({ latitude: p.lat, longitude: p.lng })), {
      edgePadding: { top: 80, right: 60, bottom: 220, left: 60 }, animated: true,
    });
  };
  useEffect(() => { const tm = setTimeout(fitAll, 400); return () => clearTimeout(tm); }, [points.length]);

  const pct = counts.all ? Math.round((counts.online / counts.all) * 100) : 0;
  const summaryDetail = [
    counts.offline > 0 ? `${counts.offline} pelanggan offline perlu dicek` : 'Tidak ada pelanggan offline',
    counts.isolir > 0 ? `${counts.isolir} terisolir` : '',
    counts.weak_signal > 0 ? `${counts.weak_signal} redamannya buruk (di bawah -25 dBm)` : '',
  ].filter(Boolean).join(', ') + '.';

  return (
    <CyberGlowBackground style={styles.container}>
      <View style={[styles.header, { backgroundColor: isDark ? 'rgba(0, 0, 0, 0.85)' : '#ffffff', borderBottomColor: GOLD_DIVIDER }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }, { color: colors.text }]}>{t('dashboard.customerMap') || 'Peta Pelanggan'}</Text>
        <TouchableOpacity onPress={fetchData} style={[styles.refreshButton, { backgroundColor: colors.goldSoft }]}>
          <RefreshCw size={20} color={colors.gold} />
        </TouchableOpacity>
      </View>

      <View style={{ paddingVertical: 8, paddingHorizontal: 12, backgroundColor: isDark ? '#000000' : colors.background, borderBottomWidth: 1, borderBottomColor: GOLD_DIVIDER }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {[
            { key: 'all', label: `Semua (${counts.all})`, color: palette.brand600 },
            { key: 'online', label: `Online (${counts.online})`, color: palette.success600 },
            { key: 'offline', label: `Offline (${counts.offline})`, color: palette.danger600 },
            { key: 'isolir', label: `Isolir (${counts.isolir})`, color: palette.warning600 },
            { key: 'weak_signal', label: `Redaman Buruk (${counts.weak_signal})`, color: palette.brand800 },
          ].map((item) => {
            const active = statusFilter === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => setStatusFilter(item.key as any)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 8,
                  backgroundColor: active ? item.color : colors.card,
                  borderWidth: 1,
                  borderColor: active ? item.color : (GOLD_BORDER),
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: active ? colors.textOnPrimary : colors.text }}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={[styles.content, { backgroundColor: colors.background }]}>
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={colors.gold} />
            <Text style={[styles.loadingText, { color: colors.gold }, { color: colors.gold }]}>Memuat peta...</Text>
          </View>
        ) : error ? (
          <View style={styles.centerContainer}>
            <AlertCircle size={48} color={palette.danger500} />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={fetchData} style={styles.retryButton}>
              <Text style={styles.retryText}>Coba Lagi</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            <MapView
              ref={mapRef}
              provider={PROVIDER_GOOGLE}
              style={StyleSheet.absoluteFill}
              mapType={mapType}
              onMapReady={fitAll}
              toolbarEnabled={false}
              showsCompass
              initialRegion={{ latitude: points[0]?.lat ?? -8.1894, longitude: points[0]?.lng ?? 111.4852, latitudeDelta: 0.05, longitudeDelta: 0.05 }}
            >
              {points.map((p) => (
                <Marker key={p.id} coordinate={{ latitude: p.lat, longitude: p.lng }} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}
                  onCalloutPress={() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`).catch(() => {})}>
                  <SignalMarker kind={p.kind} />
                  <Callout tooltip={false}>
                    <View style={{ maxWidth: 240, padding: 4 }}>
                      <Text style={{ fontWeight: '700', fontSize: 14, color: '#111' }}>{p.name}</Text>
                      <Text style={{ fontSize: 12, color: '#444', marginTop: 2 }}>PPPoE: {p.username}</Text>
                      <Text style={{ fontSize: 12, color: SIGNAL_COLORS[p.kind], fontWeight: '700', marginTop: 2 }}>{KIND_LABEL[p.kind]}</Text>
                      <Text style={{ fontSize: 12, color: '#444', marginTop: 2 }}>Redaman: {p.rx} dBm</Text>
                      <Text style={{ fontSize: 12, color: '#444', marginTop: 2 }}>Alamat: {p.address}</Text>
                      <Text style={{ fontSize: 12, color: '#8a6a1f', fontWeight: '700', marginTop: 6 }}>Ketuk untuk navigasi Google Maps</Text>
                    </View>
                  </Callout>
                </Marker>
              ))}
            </MapView>

            {/* Ganti tampilan satelit / peta jalan */}
            <TouchableOpacity onPress={() => setMapType((m) => (m === 'hybrid' ? 'standard' : 'hybrid'))}
              style={{ position: 'absolute', top: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: isDark ? 'rgba(0,0,0,0.8)' : 'rgba(255,255,255,0.95)', borderWidth: 1, borderColor: GOLD_BORDER }}>
              <Layers size={16} color={colors.gold} />
              <Text style={{ color: colors.text, fontSize: 12, fontWeight: '700' }}>{mapType === 'hybrid' ? 'Peta jalan' : 'Satelit'}</Text>
            </TouchableOpacity>

            {/* Ringkasan berupa kalimat + legenda ikon sinyal */}
            {counts.all > 0 && (
              <View style={{ position: 'absolute', left: 12, right: 12, bottom: 12, padding: 14, borderRadius: 16, backgroundColor: isDark ? 'rgba(0,0,0,0.88)' : 'rgba(255,253,248,0.95)', borderWidth: 1, borderColor: GOLD_BORDER }}>
                <Text style={{ color: colors.text, fontSize: 14, fontWeight: '700' }}>{counts.all} pelanggan di peta · {pct}% sedang online</Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 4 }}>{summaryDetail}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10, rowGap: 8 }}>
                  {([['emerald', counts.online], ['rose', counts.offline], ['orange', counts.isolir], ['weak', counts.weak_signal]] as [Kind, number][]).map(([k, n]) => (
                    <View key={k} style={{ width: '50%', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <SignalMarker kind={k} size={26} />
                      <Text style={{ color: colors.text, fontSize: 12 }}>{KIND_LABEL[k]} <Text style={{ fontWeight: '700' }}>{n}</Text></Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>
        )}
      </View>
    </CyberGlowBackground>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: GOLD_DIVIDER,
    backgroundColor: '#fff',
  },
  backButton: {
    padding: 4,
    marginRight: 12,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  refreshButton: {
    padding: 8,
    backgroundColor: palette.neutral100,
    borderRadius: 8,
  },
  content: {
    flex: 1,
    backgroundColor: palette.neutral50,
  },
  webview: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: colors.gold,
  },
  errorText: {
    marginTop: 12,
    fontSize: 14,
    color: palette.danger500,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: palette.danger500,
    borderRadius: 6,
  },
  retryText: {
    color: TEXT_ON_PRIMARY,
    fontWeight: '600',
  }
});
