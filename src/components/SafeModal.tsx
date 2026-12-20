import React from 'react';
import { Modal, ModalProps, View, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Pengganti Modal bawaan: isi modal tidak lagi tertutup tombol navigasi Android
 * (Back/Home/Recent, mode 3 tombol) maupun garis gestur di bawah layar.
 * Area di bawah diberi jarak setinggi navigasi sistem; latar gelap modal tetap penuh.
 */
export default function SafeModal({ children, ...props }: ModalProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal statusBarTranslucent navigationBarTranslucent {...props}>
      <View style={[styles.fill, { paddingBottom: Platform.OS === 'android' ? insets.bottom : 0 }]}>
        {children}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
