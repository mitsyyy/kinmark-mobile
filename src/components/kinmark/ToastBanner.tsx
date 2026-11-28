import { AlertTriangle, Check, X } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontFamilies, Palette, Radii } from '@/constants/theme';
import { usePets } from '@/context/PetsContext';

export function ToastBanner() {
  const { toast, clearToast } = usePets();

  if (!toast) return null;

  const isError = toast.tone === 'error';

  return (
    <View style={[styles.container, isError ? styles.containerError : styles.containerDefault]}>
      <View style={[styles.iconWrap, isError ? styles.iconError : styles.iconDefault]}>
        {isError ? (
          <AlertTriangle size={13} color={Palette.lost} strokeWidth={2.3} />
        ) : (
          <Check size={13} color={Palette.ink} strokeWidth={2.5} />
        )}
      </View>

      <View style={styles.textWrap}>
        <Text style={[styles.title, isError ? styles.titleError : styles.titleDefault]}>
          {toast.title}
        </Text>
        <Text style={styles.detail}>{toast.detail}</Text>
      </View>

      <Pressable
        onPress={clearToast}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Dismiss notification"
        style={styles.closeBtn}>
        <X size={15} color={Palette.surface} strokeWidth={2.2} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 14,
    marginTop: 10,
    padding: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.ink,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  containerDefault: {
    backgroundColor: Palette.ink,
  },
  containerError: {
    backgroundColor: Palette.lost,
  },
  iconWrap: {
    width: 22,
    height: 22,
    borderRadius: Radii.stamp,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  iconDefault: {
    backgroundColor: Palette.goldOnDark,
  },
  iconError: {
    backgroundColor: Palette.surface,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 11,
    letterSpacing: 0.5,
  },
  titleDefault: {
    color: Palette.goldOnDark,
  },
  titleError: {
    color: Palette.surface,
  },
  detail: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: Palette.surface,
  },
  closeBtn: {
    padding: 2,
  },
});
