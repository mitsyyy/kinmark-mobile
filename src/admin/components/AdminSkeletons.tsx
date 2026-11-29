import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, View, type DimensionValue, type ViewStyle } from 'react-native';

import { Palette, Radii } from '@/constants/theme';

function usePulseOpacity() {
  const [opacity] = useState(() => new Animated.Value(0.5));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.5,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return opacity;
}

function PulseBox({
  width,
  height,
  radius = Radii.sm,
  style,
}: {
  width: DimensionValue;
  height: number;
  radius?: number;
  style?: ViewStyle;
}) {
  const opacity = usePulseOpacity();
  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor: Palette.recessed,
          opacity,
        },
        style,
      ]}
    />
  );
}

export function AdminOverviewSkeleton() {
  return (
    <View style={styles.stack}>
      <View style={styles.headerBlock}>
        <PulseBox width={150} height={12} />
        <PulseBox width={210} height={24} style={styles.mt6} />
      </View>

      <View style={styles.tileGrid}>
        {[0, 1, 2, 3, 4, 5].map((idx) => (
          <View key={idx} style={styles.tileCard}>
            <PulseBox width={58} height={10} />
            <PulseBox width={40} height={26} style={styles.mt8} />
          </View>
        ))}
      </View>

      <View style={styles.surfaceCard}>
        <PulseBox width={140} height={11} />
        <PulseBox width="100%" height={52} radius={Radii.md} style={styles.mt10} />
        <PulseBox width="100%" height={52} radius={Radii.md} style={styles.mt8} />
      </View>

      <View style={styles.surfaceCard}>
        <PulseBox width={130} height={11} />
        <PulseBox width="90%" height={18} style={styles.mt10} />
        <PulseBox width="75%" height={14} style={styles.mt8} />
      </View>
    </View>
  );
}

export function AdminRecordsSkeleton() {
  return (
    <View style={styles.stack}>
      <View style={styles.headerBlock}>
        <PulseBox width={135} height={11} />
        <PulseBox width={190} height={24} style={styles.mt6} />
      </View>

      <PulseBox width="100%" height={44} radius={Radii.md} />

      <View style={styles.pillRow}>
        {[0, 1, 2, 3].map((idx) => (
          <PulseBox key={idx} width={68} height={30} radius={Radii.pill} />
        ))}
      </View>

      {[0, 1, 2].map((idx) => (
        <View key={idx} style={styles.dossierCard}>
          <PulseBox width="100%" height={160} radius={0} />
          <View style={styles.cardBody}>
            <PulseBox width={130} height={20} />
            <PulseBox width={180} height={13} style={styles.mt6} />
            <PulseBox width="100%" height={46} radius={Radii.md} style={styles.mt10} />
            <View style={styles.btnRow}>
              <PulseBox width="48%" height={36} radius={Radii.md} />
              <PulseBox width="48%" height={36} radius={Radii.md} />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

export function AdminUsersSkeleton() {
  return (
    <View style={styles.stack}>
      <View style={styles.headerBlock}>
        <PulseBox width={145} height={11} />
        <PulseBox width={195} height={24} style={styles.mt6} />
      </View>

      <PulseBox width="100%" height={56} radius={Radii.md} />
      <PulseBox width="100%" height={44} radius={Radii.md} />

      {[0, 1, 2].map((idx) => (
        <View key={idx} style={styles.surfaceCard}>
          <View style={styles.rowBetween}>
            <PulseBox width={90} height={14} />
            <PulseBox width={78} height={22} radius={Radii.stamp} />
          </View>
          <PulseBox width={160} height={20} style={styles.mt8} />
          <PulseBox width="100%" height={42} radius={Radii.md} style={styles.mt10} />
          <View style={[styles.rowBetween, styles.mt10]}>
            <PulseBox width={110} height={14} />
            <PulseBox width={118} height={34} radius={Radii.md} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function AdminProfileSkeleton() {
  return (
    <View style={styles.stack}>
      <View style={styles.surfaceCard}>
        <View style={styles.profileTop}>
          <PulseBox width={56} height={56} radius={Radii.lg} />
          <View style={styles.flex1}>
            <PulseBox width={130} height={12} />
            <PulseBox width={170} height={22} style={styles.mt6} />
            <PulseBox width={150} height={13} style={styles.mt6} />
          </View>
        </View>
        <View style={styles.statsRow}>
          {[0, 1, 2].map((idx) => (
            <PulseBox key={idx} width="31%" height={56} radius={Radii.md} />
          ))}
        </View>
      </View>
      <View style={styles.surfaceCard}>
        <PulseBox width={160} height={14} />
        <PulseBox width="100%" height={44} radius={Radii.md} style={styles.mt10} />
        <PulseBox width="100%" height={44} radius={Radii.md} style={styles.mt8} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 12,
  },
  headerBlock: {
    paddingVertical: 2,
  },
  mt6: { marginTop: 6 },
  mt8: { marginTop: 8 },
  mt10: { marginTop: 10 },
  flex1: { flex: 1 },
  tileGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tileCard: {
    width: '31.5%',
    flexGrow: 1,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 12,
  },
  surfaceCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 14,
  },
  dossierCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    overflow: 'hidden',
  },
  cardBody: {
    padding: 14,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  btnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
});
