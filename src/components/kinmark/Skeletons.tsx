import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Palette, Radii } from '@/constants/theme';

function usePulseOpacity() {
  const [opacity] = useState(() => new Animated.Value(0.55));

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

function SkeletonBlock({
  style,
  pulse,
}: {
  style?: ViewStyle;
  pulse: Animated.Value;
}) {
  return <Animated.View style={[styles.block, style, { opacity: pulse }]} />;
}

/**
 * Shown on app launch while Firebase restores persisted AsyncStorage session.
 */
export function AuthBootstrapSkeleton() {
  const pulse = usePulseOpacity();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={styles.rowCenter}>
          <SkeletonBlock pulse={pulse} style={styles.brandSquare} />
          <SkeletonBlock pulse={pulse} style={{ width: 96, height: 18 }} />
        </View>
        <SkeletonBlock pulse={pulse} style={{ width: 38, height: 38, borderRadius: 999 }} />
      </View>

      <View style={styles.body}>
        <View style={styles.card}>
          <SkeletonBlock pulse={pulse} style={{ width: 130, height: 16 }} />
          <SkeletonBlock pulse={pulse} style={{ width: '78%', height: 28 }} />
          <SkeletonBlock pulse={pulse} style={{ width: '100%', height: 14 }} />
          <SkeletonBlock pulse={pulse} style={{ width: '64%', height: 14 }} />
          <View style={styles.statRow}>
            <SkeletonBlock pulse={pulse} style={styles.statBox} />
            <SkeletonBlock pulse={pulse} style={styles.statBox} />
            <SkeletonBlock pulse={pulse} style={styles.statBox} />
          </View>
        </View>

        <View style={styles.card}>
          <SkeletonBlock pulse={pulse} style={{ width: '100%', height: 160, borderRadius: Radii.md }} />
          <SkeletonBlock pulse={pulse} style={{ width: '52%', height: 22 }} />
          <SkeletonBlock pulse={pulse} style={{ width: '38%', height: 14 }} />
          <SkeletonBlock pulse={pulse} style={{ width: '100%', height: 44, borderRadius: Radii.md }} />
        </View>
      </View>
    </SafeAreaView>
  );
}

/**
 * 3 stacked dog-card skeletons shown while Firestore `onSnapshot` loads initial dogs.
 */
export function LedgerSkeleton() {
  const pulse = usePulseOpacity();

  return (
    <View style={styles.stack}>
      {[0, 1, 2].map((index) => (
        <View key={index} style={styles.card}>
          <View style={styles.ledgerRow}>
            <SkeletonBlock pulse={pulse} style={styles.thumbBox} />
            <View style={styles.ledgerMeta}>
              <SkeletonBlock pulse={pulse} style={{ width: '62%', height: 20 }} />
              <SkeletonBlock pulse={pulse} style={{ width: '48%', height: 13 }} />
              <View style={styles.pillRow}>
                <SkeletonBlock pulse={pulse} style={{ width: 64, height: 22, borderRadius: Radii.stamp }} />
                <SkeletonBlock pulse={pulse} style={{ width: 78, height: 22, borderRadius: Radii.stamp }} />
              </View>
            </View>
          </View>
          <SkeletonBlock pulse={pulse} style={{ width: '100%', height: 40, borderRadius: Radii.md }} />
          <View style={styles.pillRow}>
            <SkeletonBlock pulse={pulse} style={{ flex: 1, height: 42, borderRadius: Radii.md }} />
            <SkeletonBlock pulse={pulse} style={{ flex: 1, height: 42, borderRadius: Radii.md }} />
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Full Ledger page skeleton: hero card with Lost / Safe / Total stat boxes + 3 dog cards.
 */
export function LedgerPageSkeleton() {
  const pulse = usePulseOpacity();

  return (
    <View style={styles.stack}>
      <View style={styles.card}>
        <View style={styles.pillRow}>
          <SkeletonBlock pulse={pulse} style={{ width: 190, height: 18, borderRadius: Radii.stamp }} />
        </View>
        <SkeletonBlock pulse={pulse} style={{ width: '82%', height: 26 }} />
        <SkeletonBlock pulse={pulse} style={{ width: '56%', height: 26 }} />
        <SkeletonBlock pulse={pulse} style={{ width: '100%', height: 13 }} />
        <SkeletonBlock pulse={pulse} style={{ width: '70%', height: 13 }} />
        <View style={styles.statRow}>
          <SkeletonBlock pulse={pulse} style={styles.statBox} />
          <SkeletonBlock pulse={pulse} style={styles.statBox} />
          <SkeletonBlock pulse={pulse} style={styles.statBox} />
        </View>
      </View>

      <LedgerSkeleton />
    </View>
  );
}

/**
 * Admin Console skeleton: overview card with 4 metric boxes, filter tabs, then dog cards.
 */
export function AdminPageSkeleton() {
  const pulse = usePulseOpacity();

  return (
    <View style={styles.stack}>
      <View style={styles.card}>
        <SkeletonBlock pulse={pulse} style={{ width: 210, height: 18, borderRadius: Radii.stamp }} />
        <SkeletonBlock pulse={pulse} style={{ width: '78%', height: 26 }} />
        <View style={styles.statRow}>
          <SkeletonBlock pulse={pulse} style={styles.statBox} />
          <SkeletonBlock pulse={pulse} style={styles.statBox} />
          <SkeletonBlock pulse={pulse} style={styles.statBox} />
          <SkeletonBlock pulse={pulse} style={styles.statBox} />
        </View>
      </View>

      <View style={styles.card}>
        <SkeletonBlock pulse={pulse} style={{ width: '100%', height: 44, borderRadius: Radii.md }} />
        <View style={styles.pillRow}>
          <SkeletonBlock pulse={pulse} style={{ flex: 1, height: 36, borderRadius: Radii.md }} />
          <SkeletonBlock pulse={pulse} style={{ flex: 1, height: 36, borderRadius: Radii.md }} />
          <SkeletonBlock pulse={pulse} style={{ flex: 1, height: 36, borderRadius: Radii.md }} />
          <SkeletonBlock pulse={pulse} style={{ flex: 1, height: 36, borderRadius: Radii.md }} />
        </View>
      </View>

      <LedgerSkeleton />
    </View>
  );
}

/**
 * Tag QR studio skeleton shown while initial pet list resolves.
 */
export function QrStudioSkeleton() {
  const pulse = usePulseOpacity();

  return (
    <View style={styles.stack}>
      <View style={styles.pillRow}>
        <SkeletonBlock pulse={pulse} style={{ width: 112, height: 36, borderRadius: Radii.md }} />
        <SkeletonBlock pulse={pulse} style={{ width: 112, height: 36, borderRadius: Radii.md }} />
      </View>

      <View style={[styles.card, styles.qrCardCenter]}>
        <SkeletonBlock pulse={pulse} style={{ width: 220, height: 280, borderRadius: Radii.tagOuter }} />
      </View>

      <SkeletonBlock pulse={pulse} style={{ width: '100%', height: 50, borderRadius: Radii.md }} />

      <View style={styles.card}>
        <SkeletonBlock pulse={pulse} style={{ width: 180, height: 12 }} />
        <SkeletonBlock pulse={pulse} style={{ width: '100%', height: 42, borderRadius: Radii.md }} />
      </View>
    </View>
  );
}

/**
 * User Profile skeleton shown while user profile details load.
 */
export function ProfileSkeleton() {
  const pulse = usePulseOpacity();

  return (
    <View style={styles.stack}>
      <View style={[styles.card, styles.qrCardCenter]}>
        <SkeletonBlock pulse={pulse} style={{ width: 72, height: 72, borderRadius: 999 }} />
        <SkeletonBlock pulse={pulse} style={{ width: 160, height: 22 }} />
        <SkeletonBlock pulse={pulse} style={{ width: 200, height: 14 }} />
        <SkeletonBlock pulse={pulse} style={{ width: 84, height: 24, borderRadius: Radii.stamp }} />
      </View>

      <View style={styles.card}>
        <SkeletonBlock pulse={pulse} style={{ width: 140, height: 12 }} />
        <View style={styles.statRow}>
          <SkeletonBlock pulse={pulse} style={styles.statBox} />
          <SkeletonBlock pulse={pulse} style={styles.statBox} />
        </View>
      </View>

      <View style={styles.card}>
        <SkeletonBlock pulse={pulse} style={{ width: 120, height: 12 }} />
        <SkeletonBlock pulse={pulse} style={{ width: '100%', height: 44, borderRadius: Radii.md }} />
        <SkeletonBlock pulse={pulse} style={{ width: '100%', height: 44, borderRadius: Radii.md }} />
        <SkeletonBlock pulse={pulse} style={{ width: '100%', height: 46, borderRadius: Radii.md }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.canvas,
  },
  header: {
    height: 54,
    backgroundColor: Palette.surface,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandSquare: {
    width: 28,
    height: 28,
    borderRadius: Radii.sm,
  },
  body: {
    padding: 14,
    gap: 14,
  },
  stack: {
    gap: 14,
  },
  card: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 14,
    gap: 12,
  },
  qrCardCenter: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  statRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 6,
  },
  statBox: {
    flex: 1,
    height: 44,
    borderRadius: Radii.md,
  },
  ledgerRow: {
    flexDirection: 'row',
    gap: 12,
  },
  thumbBox: {
    width: 88,
    height: 82,
    borderRadius: Radii.md,
  },
  ledgerMeta: {
    flex: 1,
    gap: 8,
    justifyContent: 'center',
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  block: {
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.sm,
  },
});
