import React from 'react';
import { 
  StyleSheet, 
  View, 
  Text, 
  TouchableOpacity, 
  Dimensions, 
  Modal,
  Platform,
  useColorScheme
} from 'react-native';
import { BlurView } from 'expo-blur';
import Animated, { 
  FadeIn, 
  FadeOut, 
  ZoomIn, 
  ZoomOut 
} from 'react-native-reanimated';
import { 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Info,
  X 
} from 'lucide-react-native';
import { COLORS } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

const { width } = Dimensions.get('window');

export type AlertType = 'success' | 'error' | 'warning' | 'info';

export interface AlertButton {
  text: string;
  onPress: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

export interface GlassAlertProps {
  visible: boolean;
  title: string;
  message: string;
  type: AlertType;
  onClose: () => void;
  confirmText?: string;
  onConfirm?: () => void;
  buttons?: AlertButton[];
  theme?: 'light' | 'dark' | 'auto';
}

const TYPE_CONFIG = {
  success: {
    icon: CheckCircle2,
    color: '#10b981',
    bgColorLight: 'rgba(16, 185, 129, 0.12)',
    bgColorDark: 'rgba(16, 185, 129, 0.22)',
    borderColorLight: 'rgba(16, 185, 129, 0.25)',
    borderColorDark: 'rgba(16, 185, 129, 0.4)',
  },
  error: {
    icon: XCircle,
    color: '#ef4444',
    bgColorLight: 'rgba(239, 68, 68, 0.12)',
    bgColorDark: 'rgba(239, 68, 68, 0.22)',
    borderColorLight: 'rgba(239, 68, 68, 0.25)',
    borderColorDark: 'rgba(239, 68, 68, 0.4)',
  },
  warning: {
    icon: AlertTriangle,
    color: '#f59e0b',
    bgColorLight: 'rgba(245, 158, 11, 0.12)',
    bgColorDark: 'rgba(245, 158, 11, 0.22)',
    borderColorLight: 'rgba(245, 158, 11, 0.25)',
    borderColorDark: 'rgba(245, 158, 11, 0.4)',
  },
  info: {
    icon: Info,
    color: '#3b82f6',
    bgColorLight: 'rgba(59, 130, 246, 0.12)',
    bgColorDark: 'rgba(59, 130, 246, 0.22)',
    borderColorLight: 'rgba(59, 130, 246, 0.25)',
    borderColorDark: 'rgba(59, 130, 246, 0.4)',
  },
};

export default function GlassAlert({
  visible,
  title,
  message,
  type,
  onClose,
  confirmText,
  onConfirm,
  buttons,
  theme = 'auto',
}: GlassAlertProps) {
  const systemColorScheme = useColorScheme();
  const { t } = useLanguage();
  if (!visible) return null;

  const isDark = theme === 'auto' ? systemColorScheme === 'dark' : theme === 'dark';
  const config = TYPE_CONFIG[type];
  const Icon = config.icon;

  const handleConfirm = () => {
    onClose();
    if (onConfirm) {
      onConfirm();
    }
  };

  // Glassmorphism styling based on theme
  const blurTint = isDark ? 'dark' : 'light';
  const containerBg = isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(255, 255, 255, 0.78)';
  const containerBorder = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.65)';
  const titleColor = isDark ? '#f8fafc' : '#0f172a';
  const messageColor = isDark ? '#cbd5e1' : '#475569';
  const iconBg = isDark ? config.bgColorDark : config.bgColorLight;
  const iconBorder = isDark ? config.borderColorDark : config.borderColorLight;

  const cancelButtonBg = isDark ? 'rgba(30, 41, 59, 0.7)' : 'rgba(255, 255, 255, 0.75)';
  const cancelButtonBorder = isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(226, 232, 240, 0.8)';
  const cancelButtonText = isDark ? '#94a3b8' : '#64748b';

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        {/* Backdrop blur */}
        <Animated.View 
          entering={FadeIn.duration(250)} 
          exiting={FadeOut.duration(200)}
          style={StyleSheet.absoluteFill}
        >
          <TouchableOpacity 
            style={[
              styles.backdrop,
              { backgroundColor: isDark ? 'rgba(0, 0, 0, 0.65)' : 'rgba(15, 23, 42, 0.4)' }
            ]} 
            activeOpacity={1} 
            onPress={onClose}
          />
        </Animated.View>

        {/* Alert Container */}
        <Animated.View 
          entering={ZoomIn.duration(350).springify()} 
          exiting={ZoomOut.duration(200)}
          style={[
            styles.alertWrapper,
            { borderColor: containerBorder }
          ]}
        >
          <BlurView intensity={Platform.OS === 'ios' ? 90 : 80} tint={blurTint} style={[styles.alertContainer, { backgroundColor: containerBg }]}>
            {/* Top subtle highlight reflection */}
            <View style={[styles.glassReflection, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.4)' }]} />

            <View style={[styles.iconBox, { backgroundColor: iconBg, borderColor: iconBorder }]}>
              <Icon size={34} color={config.color} />
            </View>

            <Text style={[styles.title, { color: titleColor }]}>{title}</Text>
            <Text style={[styles.message, { color: messageColor }]}>{message}</Text>

            <View style={[styles.buttonContainer, buttons && buttons.length > 2 && { flexDirection: 'column' }]}>
              {buttons ? (
                buttons.map((btn, idx) => {
                  const isCancel = btn.style === 'cancel';
                  const isDestructive = btn.style === 'destructive';
                  
                  let btnBg = config.color;
                  let btnBorder = 'transparent';
                  let btnTextColor = '#ffffff';

                  if (isCancel) {
                    btnBg = cancelButtonBg;
                    btnBorder = cancelButtonBorder;
                    btnTextColor = cancelButtonText;
                  } else if (isDestructive) {
                    btnBg = '#ef4444';
                  }

                  return (
                    <TouchableOpacity 
                      key={idx}
                      style={[
                        styles.confirmButton, 
                        { backgroundColor: btnBg, borderColor: btnBorder, borderWidth: isCancel ? 1 : 0 },
                        buttons.length > 2 && { width: '100%', marginBottom: 8 }
                      ]} 
                      onPress={() => {
                        onClose();
                        btn.onPress();
                      }}
                      activeOpacity={0.85}
                    >
                      <Text style={[styles.confirmButtonText, { color: btnTextColor }]}>
                        {btn.text}
                      </Text>
                    </TouchableOpacity>
                  );
                })
              ) : onConfirm ? (
                <>
                  <TouchableOpacity 
                    style={[styles.cancelButton, { backgroundColor: cancelButtonBg, borderColor: cancelButtonBorder }]} 
                    onPress={onClose}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.cancelButtonText, { color: cancelButtonText }]}>{t('common.cancel')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.confirmButton, { backgroundColor: config.color }]} 
                    onPress={handleConfirm}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.confirmButtonText}>{confirmText || 'OK'}</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <TouchableOpacity 
                  style={[styles.confirmButton, { backgroundColor: config.color, width: '100%' }]} 
                  onPress={onClose}
                  activeOpacity={0.85}
                >
                  <Text style={styles.confirmButtonText}>{t('common.confirm')}</Text>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity 
              style={[styles.closeIcon, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)' }]} 
              onPress={onClose}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={18} color={isDark ? '#94a3b8' : COLORS.slate[400]} />
            </TouchableOpacity>
          </BlurView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdrop: {
    flex: 1,
  },
  alertWrapper: {
    width: width * 0.86,
    maxWidth: 400,
    borderRadius: 28,
    borderWidth: 1,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.35,
        shadowRadius: 24,
      },
      android: {
        elevation: 12,
      },
    }),
  },
  alertContainer: {
    padding: 24,
    paddingTop: 30,
    alignItems: 'center',
  },
  glassReflection: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
  },
  iconBox: {
    width: 68,
    height: 68,
    borderRadius: 34,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
    borderWidth: 1.5,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  message: {
    fontSize: 14.5,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  confirmButton: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  confirmButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  cancelButton: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  closeIcon: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
