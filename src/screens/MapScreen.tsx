import React, { useState, useEffect, useMemo } from 'react';
import { View, StyleSheet, Text, Platform, ActivityIndicator, ScrollView, Linking } from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { ArrowLeft, RefreshCw, AlertCircle } from 'lucide-react-native';
import { WebView } from 'react-native-webview';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLanguage } from '../context/LanguageContext';
import { customerService } from '../services/customerService';
import { pppoeService } from '../services/pppoeService';
import apiClient from '../api/client';
import { COLORS } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import CyberGlowBackground from '../components/CyberGlowBackground';

import { palette, GOLD_BORDER, GOLD_DIVIDER, TEXT_ON_PRIMARY } from '../theme/palette';
const escapeHtml = (value: any): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/`/g, '&#96;')
    .replace(/\$/g, '&#36;')
    .replace(/\\/g, '&#92;');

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

  const mapHtml = useMemo(() => {
    const markers: string[] = [];
    let centerLat = -6.200000;
    let centerLng = 106.816666;

    for (const c of rawCustomers) {
      if (!c?.coordinates) continue;
      const parts = String(c.coordinates).split(',');
      if (parts.length !== 2) continue;
      const lat = parseFloat(parts[0].trim());
      const lng = parseFloat(parts[1].trim());
      if (isNaN(lat) || isNaN(lng)) continue;

      const isOnline = Boolean(c.isOnline);
      const isIsolir = Boolean(c.isIsolir || c.disabled);
      const isWeak = c.rx_power !== null && c.rx_power !== undefined && c.rx_power !== '-' && parseFloat(c.rx_power) < -25;

      if (statusFilter === 'online' && (isIsolir || !isOnline)) continue;
      if (statusFilter === 'offline' && (isIsolir || isOnline)) continue;
      if (statusFilter === 'isolir' && !isIsolir) continue;
      if (statusFilter === 'weak_signal' && !isWeak) continue;

      let statusColor = 'emerald';
      let statusText = 'Aktif';
      let colorClass = 'fill-emerald-500';
      let badgeClass = 'bg-green-100 text-green-700';

      if (isIsolir) {
        statusColor = 'orange';
        statusText = 'Isolir';
        colorClass = 'fill-orange-500';
        badgeClass = 'bg-orange-100 text-orange-700';
      } else if (!isOnline) {
        statusColor = 'rose';
        statusText = 'Offline';
        colorClass = 'fill-rose-500';
        badgeClass = 'bg-red-100 text-red-700';
      }

      const safeName = escapeHtml(c.name || '-');
      const safeUser = escapeHtml(c.username || '-');
      const safeAddr = escapeHtml(c.address || '-');
      const safeRx = escapeHtml(c.rx_power || '-');

      const markerHtml = `
        <div class="relative flex items-center justify-center w-10 h-10 -mt-8 -ml-5">
          ${statusColor === 'emerald' ? '<div class="absolute w-8 h-8 bg-emerald-400 rounded-full animate-ping opacity-30"></div>' : ''}
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="36" height="36" class="text-white ${colorClass} filter drop-shadow">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" stroke="currentColor" stroke-width="1.5"/>
          </svg>
        </div>
      `;

      const popupHtml = `
        <div class="popup-container">
          <h3>${safeName}</h3>
          <div class="popup-content">
            <p><strong>PPPoE:</strong> ${safeUser}</p>
            <p><strong>Status:</strong> <span class="px-2 py-0.5 rounded text-xs font-bold ${badgeClass}">${statusText}</span></p>
            <p><strong>Redaman:</strong> ${safeRx} dBm</p>
            <p><strong>Alamat:</strong> ${safeAddr}</p>
            <a href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}" style="display:inline-block;margin-top:8px;padding:6px 10px;background:#2563eb;color:#fff;border-radius:6px;text-decoration:none;font-weight:bold;font-size:11px;">Buka Google Maps</a>
          </div>
        </div>
      `;

      markers.push(`
        var customIcon = L.divIcon({
          className: 'custom-leaflet-marker-wrapper',
          html: ${JSON.stringify(markerHtml)},
          iconSize: [40, 40],
          iconAnchor: [20, 40],
          popupAnchor: [0, -40]
        });
        var marker = L.marker([${lat}, ${lng}], {icon: customIcon}).bindPopup(${JSON.stringify(popupHtml)});
        markersGroup.addLayer(marker);
      `);
      centerLat = lat;
      centerLng = lng;
    }

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet.markercluster@1.4.1/dist/MarkerCluster.css" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet.markercluster@1.4.1/dist/MarkerCluster.Default.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <script src="https://unpkg.com/leaflet.markercluster@1.4.1/dist/leaflet.markercluster.js"></script>
        <script src="https://cdn.tailwindcss.com"></script>
        <style>
          body { padding: 0; margin: 0; }
          #map { height: 100vh; width: 100vw; }
          .custom-leaflet-marker-wrapper { background: transparent; border: none; }
          .leaflet-popup-content { margin: 12px 16px !important; }
          .popup-container h3 { font-weight: bold; font-size: 14px; margin: 0 0 4px 0; padding-bottom: 4px; border-bottom: 1px solid #e2e8f0; }
          .popup-content { font-size: 12px; margin-top: 8px; }
          .popup-content p { margin: 4px 0; }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          var map = L.map('map').setView([${centerLat}, ${centerLng}], 13);
          var osm=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'});var sat=L.layerGroup([L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Citra © Esri'}),L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxZoom:19})]);osm.addTo(map);L.control.layers({'Peta':osm,'Satelit':sat},null,{position:'topright'}).addTo(map);
          var markersGroup = L.markerClusterGroup();
          ${markers.join('\n')}
          map.addLayer(markersGroup);
          if (markersGroup.getLayers().length > 0) {
            map.fitBounds(markersGroup.getBounds(), { padding: [30, 30], maxZoom: 16 });
          }
        </script>
      </body>
      </html>
    `;
  }, [rawCustomers, statusFilter]);

  return (
    <CyberGlowBackground style={styles.container}>
      <View style={[styles.header, { backgroundColor: isDark ? 'rgba(0, 0, 0, 0.85)' : '#ffffff', borderBottomColor: GOLD_DIVIDER }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <ArrowLeft size={24} color={isDark ? "#ffffff" : "#0f172a"} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }, { color: colors.text }]}>{t('dashboard.customerMap') || 'Peta Pelanggan'}</Text>
        <TouchableOpacity onPress={fetchData} style={[styles.refreshButton, { backgroundColor: isDark ? 'rgba(59, 130, 246, 0.18)' : '#eff6ff' }]}>
          <RefreshCw size={20} color="#3b82f6" />
        </TouchableOpacity>
      </View>

      <View style={{ paddingVertical: 8, paddingHorizontal: 12, backgroundColor: isDark ? 'rgba(16, 20, 38, 0.7)' : '#f8fafc', borderBottomWidth: 1, borderBottomColor: GOLD_DIVIDER }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {[
            { key: 'all', label: `Semua (${counts.all})`, color: '#3b82f6' },
            { key: 'online', label: `Online (${counts.online})`, color: '#10b981' },
            { key: 'offline', label: `Offline (${counts.offline})`, color: '#ef4444' },
            { key: 'isolir', label: `Isolir (${counts.isolir})`, color: '#f97316' },
            { key: 'weak_signal', label: `Redaman Buruk (${counts.weak_signal})`, color: colors.gold },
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
                  backgroundColor: active ? item.color : (isDark ? 'rgba(255,255,255,0.08)' : '#ffffff'),
                  borderWidth: 1,
                  borderColor: active ? item.color : (GOLD_BORDER),
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#ffffff' : (isDark ? palette.neutral200 : palette.brand900) }}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={[styles.content, { backgroundColor: isDark ? palette.neutral900 : palette.neutral50 }]}>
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
          <WebView
            source={{ html: mapHtml, baseUrl: 'https://bbs.buroqnet.id' }}
            mixedContentMode="always"
            style={styles.webview}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            originWhitelist={['*']}
            onShouldStartLoadWithRequest={(req) => {
              if (req.url && req.url.includes('google.com/maps')) {
                Linking.openURL(req.url).catch(() => {});
                return false;
              }
              return true;
            }}
          />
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
