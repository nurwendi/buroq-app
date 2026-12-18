import { goBackSafe } from '../utils/goBackSafe';
import React, { useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import TouchableOpacity from '../components/TouchableScale';
import { Send, Megaphone, Users, User, Info, AlertTriangle, CheckCircle, AlertCircle, UserCog } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useAlert } from '../context/AlertContext';
import GradientHeader from '../components/GradientHeader';
import { resolveUrl } from '../utils/url';
import { COLORS } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import CyberGlowBackground from '../components/CyberGlowBackground';

import { palette, alpha, GOLD_BORDER, TEXT_ON_PRIMARY } from '../theme/palette';
type TargetType = 'all' | 'customers' | 'staff' | 'specific';
type NotificationType = 'info' | 'success' | 'alert' | 'error';

export default function BroadcastScreen({ embedded = false }: { embedded?: boolean } = {}) {
  const { isDark, colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showAlert } = useAlert();

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetType, setTargetType] = useState<TargetType>('customers');
  const [notifType, setNotifType] = useState<NotificationType>('info');
  const [targetUsername, setTargetUsername] = useState('');
  const [loading, setLoading] = useState(false);

  const role = user?.role?.toLowerCase() || 'admin';
  const isSuperadmin = role === 'superadmin';

  const handleSend = async () => {
    if (!title.trim()) {
      showAlert({ title: t('common.error'), message: t('broadcast.titleRequired'), type: 'error' });
      return;
    }
    if (!message.trim()) {
      showAlert({ title: t('common.error'), message: t('broadcast.messageRequired'), type: 'error' });
      return;
    }

    if (targetType === 'specific' && !targetUsername.trim()) {
      showAlert({ title: t('common.error'), message: t('broadcast.usernameRequired'), type: 'error' });
      return;
    }

    setLoading(true);
    try {
      await apiClient.post('/api/notifications', {
        title: title.trim(),
        message: message.trim(),
        type: notifType,
        target: targetType === 'specific' ? null : targetType,
        username: targetType === 'specific' ? targetUsername.trim() : null,
      });
      
      showAlert({ 
        title: t('common.success'), 
        message: t('broadcast.sendSuccess'), 
        type: 'success',
        onConfirm: () => navigation.goBack()
      });
    } catch (error: any) {
      console.error('Failed to send broadcast', error);
      showAlert({ 
        title: t('common.error'), 
        message: error.response?.data?.error || t('broadcast.sendError'), 
        type: 'error' 
      });
    } finally {
      setLoading(false);
    }
  };

  const getTargetOptions = () => {
    const options = [
      { id: 'all', label: t('broadcast.all'), icon: Users, desc: t('broadcast.allDesc') },
      { id: 'customers', label: t('broadcast.customers'), icon: Users, desc: t('broadcast.customersDesc') },
      { id: 'staff', label: t('broadcast.staff'), icon: UserCog, desc: t('broadcast.staffDesc') },
      { id: 'specific', label: t('broadcast.specific'), icon: User, desc: t('broadcast.specificDesc') },
    ];

    // Filter based on role if needed (Web version allows these 3 for Admin/Manager)
    return options;
  };

  return (
    <CyberGlowBackground style={[styles.safeArea, { backgroundColor: 'transparent' }]}>
      {!embedded && (
        <GradientHeader 
          title={t('broadcast.title')}
          role={role.toUpperCase()}
          userAvatar={resolveUrl(user?.avatar)}
          onBackPress={() => goBackSafe(navigation, { name: 'Home', params: { screen: 'DashboardTab' } })}
        />
      )}
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textMuted }, { color: colors.text }]}>{t('broadcast.targetRecipient')}</Text>
            <View style={styles.targetGrid}>
              {getTargetOptions().map((opt) => (
                <TouchableOpacity 
                  key={opt.id}
                  style={[
      styles.targetCard,
      { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: GOLD_BORDER },
      targetType === opt.id && (isDark ? { backgroundColor: alpha(palette.brand500, 0.18), borderColor: palette.brand500 } : styles.targetCardActive)
    ]}
                  onPress={() => setTargetType(opt.id as TargetType)}
                >
                  <opt.icon size={20} color={targetType === opt.id ? COLORS.primary : COLORS.slate[400]} />
                  <Text style={[styles.targetLabel, { color: colors.textSecondary }, { color: isDark ? palette.neutral300 : COLORS.slate[500] }, targetType === opt.id && (isDark ? { color: colors.gold, fontWeight: '800' } : styles.targetLabelActive)]}>{opt.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[styles.hintText, { color: colors.gold }, { color: isDark ? palette.brand400 : COLORS.slate[400] }]}>{getTargetOptions().find(o => o.id === targetType)?.desc}</Text>
          </View>

          {targetType === 'specific' && (
            <View style={styles.section}>
              <Text style={[styles.label, { color: colors.textMuted }, { color: colors.text }]}>{t('broadcast.targetUsername')}</Text>
              <TextInput
                style={[styles.input, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
                placeholder={t('broadcast.usernamePlaceholder')}
                placeholderTextColor={palette.neutral500}
                value={targetUsername}
                onChangeText={setTargetUsername}
                autoCapitalize="none"
              />
            </View>
          )}

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textMuted }, { color: colors.text }]}>{t('broadcast.notifType')}</Text>
            <View style={styles.typeGrid}>
              {[
                { id: 'info', color: colors.gold, icon: Info },
                { id: 'success', color: COLORS.success, icon: CheckCircle },
                { id: 'alert', color: COLORS.warning, icon: AlertTriangle },
                { id: 'error', color: COLORS.error, icon: AlertCircle },
              ].map((t) => (
                <TouchableOpacity 
                  key={t.id}
                  style={[
      styles.typeBtn,
      { backgroundColor: isDark ? alpha(palette.neutral900, 0.72) : '#ffffff', borderColor: GOLD_BORDER },
      notifType === t.id && { borderColor: t.color, backgroundColor: isDark ? t.color + '25' : t.color + '15' }
    ]}
                  onPress={() => setNotifType(t.id as NotificationType)}
                >
                  <View style={[styles.typeDot, { backgroundColor: t.color }]} />
                  <Text style={[styles.typeLabel, { color: colors.gold }, { color: isDark ? palette.brand400 : COLORS.slate[500] }, notifType === t.id && { color: t.color, fontWeight: '800' }]}>
                    {t.id.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textMuted }, { color: colors.text }]}>{t('broadcast.notifTitle')}</Text>
            <TextInput
              style={[styles.input, { color: colors.text }, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
              placeholder={t('broadcast.notifTitlePlaceholder')}
              placeholderTextColor={palette.neutral500}
              value={title}
              onChangeText={setTitle}
            />
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.textMuted }, { color: colors.text }]}>{t('broadcast.messageContent')}</Text>
            <TextInput
              style={[styles.input, { color: colors.text }, styles.textArea, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : palette.neutral50, borderColor: GOLD_BORDER, color: colors.text }]}
              placeholder={t('broadcast.messagePlaceholder')}
              placeholderTextColor={palette.neutral500}
              value={message}
              onChangeText={setMessage}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
            />
          </View>

          <TouchableOpacity 
            style={[
      styles.sendBtn,
      isDark && { backgroundColor: palette.brand500, shadowColor: palette.brand500 },
      (!message.trim() || !title.trim() || loading) && [styles.sendBtnDisabled, isDark && { backgroundColor: 'rgba(255,255,255,0.12)' }]
    ]}
            onPress={handleSend}
            disabled={!message.trim() || !title.trim() || loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <Send size={20} color="#ffffff" />
                <Text style={styles.sendBtnText}>{t('broadcast.sendNow')}</Text>
              </>
            )}
          </TouchableOpacity>
          
        </ScrollView>
      </KeyboardAvoidingView>
    </CyberGlowBackground>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  content: {
    padding: 24,
    paddingBottom: 60,
  },
  section: {
    marginBottom: 28,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textMuted,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginLeft: 4,
  },
  targetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  targetCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: COLORS.white,
    borderRadius: 6,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: GOLD_BORDER,
    gap: 12,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.03,
        shadowRadius: 8,
      },
      android: {
        elevation: 1.5,
      },
    }),
  },
  targetCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  targetLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '700',
  },
  targetLabelActive: {
    color: colors.gold,
  },
  hintText: {
    fontSize: 12,
    color: colors.gold,
    marginTop: 8,
    marginLeft: 8,
    fontWeight: '500',
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  typeBtn: {
    flex: 1,
    minWidth: '22%',
    height: 48,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: palette.neutral100,
    gap: 8,
  },
  typeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  typeLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.gold,
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: palette.neutral50,
    borderRadius: 6,
    padding: 16,
    fontSize: 15,
    borderWidth: 1.2,
    borderColor: GOLD_BORDER,
    color: colors.text,
    fontWeight: '500',
  },
  textArea: {
    height: 140,
    paddingTop: 16,
  },
  sendBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 6,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginTop: 12,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  sendBtnDisabled: {
    backgroundColor: palette.neutral200,
    shadowOpacity: 0,
    elevation: 0,
  },
  sendBtnText: {
    color: TEXT_ON_PRIMARY,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.neutral50,
    padding: 16,
    borderRadius: 6,
    marginTop: 32,
    gap: 12,
    borderWidth: 1,
    borderColor: GOLD_BORDER,
  },
  infoText: {
    fontSize: 12,
    color: colors.gold,
    flex: 1,
    lineHeight: 18,
    fontWeight: '500',
  }
});
