import React from 'react';
import Modal from './SafeModal';
import { StyleSheet, View, Text, Dimensions, Platform, useColorScheme } from 'react-native';
import TouchableOpacity from './TouchableScale';
import { BlurView } from './LiteBlur';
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

import { palette, alpha } from '../theme/palette';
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
    color: palette.success500,
    bgColorLight: alpha(palette.success500, 0.12),
    bgColorDark: alpha(palette.success500, 0.22),
    borderColorLight: alpha(palette.success500, 0.25),
    borderColorDark: alpha(palette.success500, 0.4),
  },
  error: {
    icon: XCircle,
    color: palette.danger500,
    bgColorLight: alpha(palette.danger500, 0.12),
    bgColorDark: alpha(palette.danger500, 0.22),
    borderColorLight: alpha(palette.danger500, 0.25),
    borderColorDark: alpha(palette.danger500, 0.4),
  },
  warning: {
    icon: AlertTriangle,
    color: palette.warning500,
    bgColorLight: alpha(palette.warning500, 0.12),
    bgColorDark: alpha(palette.warning500, 0.22),
    borderColorLight: alpha(palette.warning500, 0.25),
    borderColorDark: alpha(palette.warning500, 0.4),
  },
  info: {
    icon: Info,
    color: palette.brand600,
    bgColorLight: alpha(palette.brand500, 0.12),
    bgColorDark: alpha(palette.brand500, 0.22),
    borderColorLight: alpha(palette.brand500, 0.25),
    borderColorDark: alpha(palette.brand500, 0.4),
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
  const containerBg = isDark ? alpha(palette.neutral900, 0.78) : 'rgba(255, 255, 255, 0.78)';
  const containerBorder = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.65)';
  const titleColor = isDark ? palette.neutral50 : palette.neutral900;
  const messageColor = isDark ? palette.neutral300 : palette.brand700;
  const iconBg = isDark ? config.bgColorDark : config.bgColorLight;
  const iconBorder = isDark ? config.borderColorDark : config.borderColorLight;

  const cancelButtonBg = isDark ? alpha(palette.neutral800, 0.7) : 'rgba(255, 255, 255, 0.75)';
  const cancelButtonBorder = isDark ? 'rgba(255, 255, 255, 0.12)' : alpha(palette.neutral200, 0.8);
  const cancelButtonText = isDark ? palette.brand400 : palette.brand600;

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
              { backgroundColor: isDark ? 'rgba(0, 0, 0, 0.65)' : alpha(palette.neutral900, 0.4) }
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
                    btnBg = palette.danger500;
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
              <X size={18} color={isDark ? palette.brand400 : COLORS.slate[400]} />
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
        shadowOpacity: 0.18,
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
    borderRadius: 6,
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
    borderRadius: 6,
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
