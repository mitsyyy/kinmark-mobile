import { AlertTriangle } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { FontFamilies, Palette, Radii, TouchTargetMin } from '@/constants/theme';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  loading = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.headerRow}>
            <View style={styles.iconBox}>
              <AlertTriangle size={18} color={Palette.surface} strokeWidth={2.2} />
            </View>
            <View style={styles.headerCopy}>
              <Text style={styles.eyebrow}>CONFIRM ACTION</Text>
              <Text style={styles.title}>{title}</Text>
            </View>
          </View>

          <Text style={styles.message}>{message}</Text>

          <View style={styles.actions}>
            <Pressable
              onPress={onCancel}
              disabled={loading}
              style={({ pressed }) => [styles.btn, styles.cancelBtn, pressed && styles.pressed]}>
              <Text style={styles.cancelText}>{cancelLabel}</Text>
            </Pressable>

            <Pressable
              onPress={onConfirm}
              disabled={loading}
              style={({ pressed }) => [
                styles.btn,
                styles.confirmBtn,
                (pressed || loading) && styles.pressed,
              ]}>
              <Text style={styles.confirmText}>{loading ? 'Deleting...' : confirmLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(30, 27, 24, 0.6)',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    backgroundColor: Palette.surface,
    borderWidth: 1.5,
    borderColor: Palette.ink,
    borderRadius: Radii.lg,
    padding: 18,
    gap: 14,
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    backgroundColor: Palette.lost,
    borderWidth: 1,
    borderColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: {
    flex: 1,
  },
  eyebrow: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 0.9,
    color: Palette.lost,
  },
  title: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 19,
    color: Palette.ink,
    marginTop: 2,
  },
  message: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 13,
    lineHeight: 20,
    color: Palette.inkMuted,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  btn: {
    flex: 1,
    minHeight: TouchTargetMin,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  cancelBtn: {
    backgroundColor: Palette.recessed,
  },
  confirmBtn: {
    backgroundColor: Palette.lost,
  },
  cancelText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 13,
    color: Palette.ink,
  },
  confirmText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 13,
    color: Palette.surface,
  },
  pressed: {
    opacity: 0.8,
  },
});
