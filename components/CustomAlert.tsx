import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Modal from 'react-native-modal';
import { FontAwesome6 } from '@expo/vector-icons';

export type AlertType = 'success' | 'error' | 'warning' | 'info';

export interface AlertButton {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

interface Props {
  visible: boolean;
  type?: AlertType;
  title: string;
  message: string;
  buttons?: AlertButton[];
  onClose: () => void;
}

const CONFIG: Record<AlertType, { icon: string; ring: string; titleColor: string }> = {
  success: { icon: 'circle-check',        ring: '#22c55e', titleColor: '#1a6b3c' },
  error:   { icon: 'circle-xmark',        ring: '#e74c3c', titleColor: '#c0392b' },
  warning: { icon: 'triangle-exclamation',ring: '#f59e0b', titleColor: '#b5830a' },
  info:    { icon: 'circle-info',         ring: '#3b82f6', titleColor: '#1e3a8a' },
};

export default function CustomAlert({
  visible, type = 'info', title, message, buttons, onClose,
}: Props) {
  const cfg = CONFIG[type];
  const btns: AlertButton[] = buttons?.length ? buttons : [{ text: 'OK' }];

  return (
    <Modal
      isVisible={visible}
      onBackdropPress={onClose}
      animationIn="zoomIn"
      animationOut="zoomOut"
      animationInTiming={280}
      animationOutTiming={220}
      backdropOpacity={0.65}
      style={{ justifyContent: 'center', marginHorizontal: 22 }}
      useNativeDriverForBackdrop
    >
      <View style={styles.card}>

        {/* ── Gold dot band ── */}
        <View style={styles.topBand}>
          {[...Array(14)].map((_, i) => <View key={i} style={styles.bandDot} />)}
        </View>

        {/* ── Icon ring ── */}
        <View style={[styles.iconOuter, { borderColor: cfg.ring + '35' }]}>
          <View style={[styles.iconMiddle, { backgroundColor: cfg.ring + '18' }]}>
            <View style={[styles.iconInner, { backgroundColor: cfg.ring }]}>
              <FontAwesome6 name={cfg.icon as any} size={28} color="#fff" />
            </View>
          </View>
        </View>

        {/* ── Title ── */}
        <Text style={[styles.title, { color: cfg.titleColor }]}>{title}</Text>

        {/* ── Ornament divider ── */}
        <View style={styles.ornRow}>
          <View style={styles.ornLine} />
          <Text style={styles.ornChar}>❖</Text>
          <View style={styles.ornLine} />
        </View>

        {/* ── Message ── */}
        <Text style={styles.message}>{message}</Text>

        {/* ── Buttons ── */}
        <View style={[styles.btnRow, btns.length > 1 && { gap: 10 }]}>
          {btns.map((btn, i) => {
            const isCancel  = btn.style === 'cancel';
            const isDanger  = btn.style === 'destructive';
            const isPrimary = !isCancel && !isDanger;
            return (
              <TouchableOpacity
                key={i}
                style={[
                  styles.btn,
                  isCancel  && styles.btnCancel,
                  isDanger  && styles.btnDanger,
                  isPrimary && { backgroundColor: cfg.ring },
                  btns.length > 1 && { flex: 1 },
                ]}
                onPress={() => { btn.onPress?.(); onClose(); }}
                activeOpacity={0.82}
              >
                <Text style={[
                  styles.btnText,
                  isCancel && styles.btnTextCancel,
                  isDanger && styles.btnTextDanger,
                ]}>
                  {btn.text}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── Lotus footer ── */}
        <View style={styles.footer}>
          <View style={styles.footerLine} />
          <Text style={styles.lotus}>🪷</Text>
          <View style={styles.footerLine} />
        </View>

      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(192,160,96,0.25)',
    shadowColor: '#7b1c1c',
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 12,
  },

  topBand: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    gap: 5, paddingVertical: 9, backgroundColor: '#7b1c1c',
  },
  bandDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#ffd700', opacity: 0.7 },

  iconOuter: {
    alignSelf: 'center', marginTop: 24, marginBottom: 4,
    width: 88, height: 88, borderRadius: 44,
    borderWidth: 2, justifyContent: 'center', alignItems: 'center',
  },
  iconMiddle: {
    width: 72, height: 72, borderRadius: 36,
    justifyContent: 'center', alignItems: 'center',
  },
  iconInner: {
    width: 56, height: 56, borderRadius: 28,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 6, elevation: 4,
  },

  title: {
    textAlign: 'center', fontSize: 18, fontWeight: '800',
    fontFamily: 'serif', letterSpacing: 0.5,
    marginTop: 14, marginHorizontal: 20,
  },

  ornRow: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 24, marginTop: 10, marginBottom: 8,
  },
  ornLine: { flex: 1, height: 1, backgroundColor: '#e8d5b0' },
  ornChar: { color: '#d4aa70', fontSize: 14, marginHorizontal: 10 },

  message: {
    textAlign: 'center', fontSize: 14, color: '#5a3e1b',
    lineHeight: 21, marginHorizontal: 24, marginBottom: 22,
  },

  btnRow: {
    flexDirection: 'row', marginHorizontal: 20, marginBottom: 6,
  },
  btn: {
    flex: 1, borderRadius: 14, paddingVertical: 14,
    alignItems: 'center', justifyContent: 'center',
    elevation: 3, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4,
  },
  btnCancel: {
    backgroundColor: '#f5ead0',
    borderWidth: 1.5, borderColor: '#e8d5b0',
    elevation: 0,
  },
  btnDanger: {
    backgroundColor: '#c0392b',
  },
  btnText: {
    color: '#fff', fontSize: 14, fontWeight: '800',
    letterSpacing: 0.8, textTransform: 'uppercase', fontFamily: 'serif',
  },
  btnTextCancel: { color: '#7b5c2e' },
  btnTextDanger: { color: '#fff' },

  footer: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 20, marginTop: 10, marginBottom: 16,
  },
  footerLine: { flex: 1, height: 1, backgroundColor: '#f0e0c0' },
  lotus: { fontSize: 18, marginHorizontal: 10 },
});
