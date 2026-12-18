import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  TextInput, 
  ActivityIndicator, 
  KeyboardAvoidingView, 
  Platform, 
  ImageBackground, 
  Dimensions, 
  Image, 
  Animated, 
  StatusBar 
} from 'react-native';
import { BlurView } from '../components/LiteBlur';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { User, Lock, Eye, EyeOff, Settings } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Reanimated, { SlideInDown } from 'react-native-reanimated';
import { CONFIG } from '../api/config';
import { updateApiBaseUrl } from '../api/client';
import { resolveUrl } from '../utils/url';
import CyberGlowBackground from '../components/CyberGlowBackground';
import AnimatedPressable from '../components/AnimatedPressable';

import { palette, alpha, GOLD_BORDER, TEXT_ON_PRIMARY } from '../theme/palette';
import { markAppReady } from '../utils/appReady';
const { width, height } = Dimensions.get('window');

export default function LoginScreen() {
  // Layar login tidak memuat data: langsung tutup skeleton pembuka
  useEffect(() => { markAppReady(); }, []);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showServerSetting, setShowServerSetting] = useState(false);
  const [serverUrl, setServerUrl] = useState(CONFIG.API_BASE_URL);
  const [logoUrl, setLogoUrl] = useState('https://raw.githubusercontent.com/nurwendi/buroqmanager/master/public/logo.png');
  const [loginBgUrl, setLoginBgUrl] = useState('');

  // Animation values
  const fadeAnim = useState(new Animated.Value(0))[0];
  const slideAnim = useState(new Animated.Value(40))[0];

  const { login } = useAuth();
  const { t } = useLanguage();
  const { isDark, colors } = useTheme();
  const darkCard = isDark || Boolean(loginBgUrl);

  useEffect(() => {
    loadServerUrl();
    
    // Start entrance animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      })
    ]).start();
  }, []);

  const loadServerUrl = async () => {
    const savedUrl = await AsyncStorage.getItem(CONFIG.SERVER_URL_KEY);
    const currentUrl = savedUrl || CONFIG.API_BASE_URL;
    
    setServerUrl(currentUrl);
    updateApiBaseUrl(currentUrl);
    
    try {
      const res = await fetch(`${currentUrl}/api/app-settings`);
      const data = await res.json();
      if (data.logoUrl) setLogoUrl(resolveUrl(data.logoUrl));
      if (data.loginBgUrl) {
        // Foto acak hitam-putih (Picsum): ukuran potret + parameter waktu agar berbeda setiap dibuka
        const isRandom = String(data.loginBgUrl).startsWith('/api/random-wallpaper');
        setLoginBgUrl(isRandom
          ? resolveUrl(`/api/random-wallpaper?w=1080&h=1920&t=${Date.now()}`)
          : resolveUrl(data.loginBgUrl));
      }
    } catch (e) {
      console.log('Failed to fetch app settings gracefully');
    }
  };

  const handleLogin = async () => {
    if (!username || !password) {
      setError(t('login.loginRequired'));
      return;
    }

    setLoading(true);
    setError('');

    try {
      let finalUrl = serverUrl.trim();
      if (!finalUrl.startsWith('http')) {
        finalUrl = `http://${finalUrl}`;
      }
      if (finalUrl !== CONFIG.API_BASE_URL) {
        await AsyncStorage.setItem(CONFIG.SERVER_URL_KEY, finalUrl);
        updateApiBaseUrl(finalUrl);
      }

      await login(username.trim(), password);
    } catch (err: any) {
      console.error('Login error', err);
      let msg = t('login.invalidCredentials');
      
      if (err.message && err.message.includes('Network Error')) {
        msg = `${t('login.networkError')} (${serverUrl})`;
      } else if (err.response) {
        msg = err.response.data?.error || err.response.data?.message || `${t('login.serverError')} (${err.response.status})`;
      }
      
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <CyberGlowBackground>
      <StatusBar barStyle={darkCard ? "light-content" : "dark-content"} translucent backgroundColor="transparent" />
      
      {loginBgUrl ? (
        <View style={StyleSheet.absoluteFill}>
          <ImageBackground
            source={{ uri: loginBgUrl }}
            style={styles.backgroundImage}
            resizeMode="cover"
          >
            <View style={styles.darkOverlay} />
          </ImageBackground>
        </View>
      ) : null}

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <View style={styles.content}>
          <Animated.View 
            style={[
              { 
                width: '100%',
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }]
              }
            ]}
          >
            <View style={[styles.formCard, !darkCard && { backgroundColor: '#ffffff', borderColor: GOLD_BORDER, shadowColor: palette.brand600, shadowOpacity: 0.12 }]}>
              <View style={styles.header}>
                <Image 
                  source={{ uri: logoUrl }} 
                  style={styles.logo}
                  resizeMode="contain"
                />
              </View>

              <View style={[styles.inputContainer, !darkCard && { backgroundColor: palette.neutral50, borderColor: GOLD_BORDER }]}>
                <View style={[styles.iconWrapper, !darkCard && { backgroundColor: palette.neutral100 }]}>
                  <User size={18} color={darkCard ? palette.brand500 : palette.brand600} />
                </View>
                <TextInput
                  style={[styles.input, !darkCard && { color: colors.text }]}
                  placeholder={t('login.usernamePlaceholder')}
                  placeholderTextColor={darkCard ? "rgba(255, 255, 255, 0.45)" : palette.brand400}
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                  keyboardAppearance={darkCard ? "dark" : "light"}
                />
              </View>

              <View style={[styles.inputContainer, !darkCard && { backgroundColor: palette.neutral50, borderColor: GOLD_BORDER }]}>
                <View style={[styles.iconWrapper, !darkCard && { backgroundColor: palette.neutral100 }]}>
                  <Lock size={18} color={darkCard ? palette.brand600 : palette.brand600} />
                </View>
                <TextInput
                  style={[styles.input, !darkCard && { color: colors.text }]}
                  placeholder={t('login.passwordPlaceholder')}
                  placeholderTextColor={darkCard ? "rgba(255, 255, 255, 0.45)" : palette.brand400}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  keyboardAppearance={darkCard ? "dark" : "light"}
                />
                <AnimatedPressable onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                  {showPassword ? 
                    <EyeOff size={18} color={darkCard ? palette.neutral300 : palette.brand600} /> : 
                    <Eye size={18} color={darkCard ? palette.neutral300 : palette.brand600} />
                  }
                </AnimatedPressable>
              </View>

              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <AnimatedPressable 
                onPress={handleLogin}
                disabled={loading}
                style={{ marginTop: 10 }}
              >
                <LinearGradient
                  colors={darkCard ? [palette.brand500, palette.brand600] : [palette.brand600, palette.brand700]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.loginGradient, !darkCard && { shadowColor: palette.brand600 }]}
                >
                  {loading ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text style={styles.loginButtonText}>{t('login.signIn').toUpperCase()}</Text>
                  )}
                </LinearGradient>
              </AnimatedPressable>

              <AnimatedPressable 
                onPress={() => setShowServerSetting(!showServerSetting)}
                style={styles.settingsToggle}
              >
                <Settings size={15} color={darkCard ? "rgba(255, 255, 255, 0.6)" : palette.brand600} />
                <Text style={[styles.settingsText, !darkCard && { color: colors.gold }]}>
                  {showServerSetting ? t('login.closeServerSettings') : t('login.serverSettings')}
                </Text>
              </AnimatedPressable>

              {showServerSetting && (
                <Reanimated.View 
                  entering={SlideInDown.duration(300)}
                  style={[styles.serverBox, !darkCard && { backgroundColor: palette.neutral50, borderColor: GOLD_BORDER }]}
                >
                  <TextInput
                    style={[styles.serverInput, !darkCard && { color: colors.text }]}
                    placeholder={t('login.serverUrlPlaceholder')}
                    placeholderTextColor={darkCard ? "rgba(255, 255, 255, 0.4)" : palette.brand400}
                    value={serverUrl}
                    onChangeText={setServerUrl}
                    autoCapitalize="none"
                    keyboardType="url"
                    keyboardAppearance={darkCard ? "dark" : "light"}
                  />
                </Reanimated.View>
              )}
            </View>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </CyberGlowBackground>
  );
}

const styles = StyleSheet.create({
  backgroundImage: {
    width: width,
    height: height,
    flex: 1,
  },
  darkOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: alpha(palette.neutral950, 0.65),
  },
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logo: {
    width: 220,
    height: 120,
  },
  formCard: {
    width: '100%',
    padding: 26,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    backgroundColor: alpha(palette.neutral950, 0.78),
    ...Platform.select({
      ios: {
        shadowColor: palette.brand600,
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: GOLD_BORDER,
    borderRadius: 8,
    height: 58,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  iconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: alpha(palette.brand500, 0.15),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: TEXT_ON_PRIMARY,
    height: '100%',
    fontWeight: '600',
  },
  eyeIcon: {
    padding: 8,
  },
  errorBox: {
    backgroundColor: alpha(palette.danger500, 0.15),
    padding: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: alpha(palette.danger500, 0.3),
    marginBottom: 14,
  },
  errorText: {
    color: palette.danger400,
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '700',
    lineHeight: 18,
  },
  loginGradient: {
    height: 56,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: palette.brand600,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 6,
  },
  loginButtonText: {
    color: TEXT_ON_PRIMARY,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  settingsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
    gap: 8,
  },
  settingsText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  serverBox: {
    marginTop: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 8,
    padding: 4,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
  },
  serverInput: {
    borderRadius: 6,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 13,
    color: TEXT_ON_PRIMARY,
  }
});
