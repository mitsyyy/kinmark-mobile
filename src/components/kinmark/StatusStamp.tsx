import { ShieldCheck } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FontFamilies, Palette, Radii } from '@/constants/theme';
import type { PetStatus } from '@/types/pet';

interface StatusStampProps {
  status: PetStatus;
  size?: 'sm' | 'lg';
}

export function StatusStamp({ status, size = 'sm' }: StatusStampProps) {
  const isLost = status === 'lost';
  const isLarge = size === 'lg';

  return (
    <View
      style={[
        styles.badge,
        isLarge ? styles.badgeLg : styles.badgeSm,
        isLost ? styles.lostBg : styles.safeBg,
      ]}>
      {isLost ? (
        <View style={styles.lostDot} />
      ) : (
        <ShieldCheck size={isLarge ? 13 : 11} color={Palette.ink} strokeWidth={2.2} />
      )}
      <Text
        style={[
          styles.label,
          isLarge ? styles.labelLg : styles.labelSm,
          isLost ? styles.lostText : styles.safeText,
        ]}>
        {isLost ? 'LOST' : 'SAFE'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.stamp,
    alignSelf: 'flex-start',
  },
  badgeSm: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeLg: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  lostBg: {
    backgroundColor: Palette.lost,
  },
  safeBg: {
    backgroundColor: Palette.recessed,
  },
  lostDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
    backgroundColor: Palette.surface,
  },
  label: {
    fontFamily: FontFamilies.monoBold,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  labelSm: {
    fontSize: 10,
  },
  labelLg: {
    fontSize: 11,
  },
  lostText: {
    color: Palette.surface,
  },
  safeText: {
    color: Palette.ink,
  },
});
