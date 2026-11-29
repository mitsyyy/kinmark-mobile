import { router } from 'expo-router';
import { QrCode } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontFamilies, Palette, Radii } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';

export function AdminHeader() {
  const { profile, firebaseUser } = useAuth();

  const initial = (
    profile?.firstName?.[0] ||
    profile?.email?.[0] ||
    firebaseUser?.email?.[0] ||
    'A'
  ).toUpperCase();

  return (
    <View style={styles.header}>
      <Pressable
        onPress={() => router.navigate('/(admin)')}
        style={styles.brandRow}
        accessibilityRole="button"
        accessibilityLabel="Kinmark Admin Overview">
        <View style={styles.brandMark}>
          <QrCode size={16} color={Palette.surface} strokeWidth={2.2} />
        </View>
        <Text style={styles.brandTitle}>Kinmark</Text>
      </Pressable>

      <View style={styles.rightCluster}>
        <View style={styles.adminPill}>
          <Text style={styles.adminPillText}>ADMIN</Text>
        </View>
        <Pressable
          onPress={() => router.navigate('/(admin)/profile')}
          style={({ pressed }) => [styles.avatarButton, pressed && styles.avatarPressed]}
          accessibilityRole="button"
          accessibilityLabel="Open Admin Profile">
          <Text style={styles.avatarText}>{initial}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 52,
    paddingHorizontal: 14,
    backgroundColor: Palette.canvas,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandMark: {
    width: 30,
    height: 30,
    borderRadius: Radii.md,
    backgroundColor: Palette.lost,
    borderWidth: 1,
    borderColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 18,
    color: Palette.ink,
    letterSpacing: -0.3,
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  adminPill: {
    backgroundColor: Palette.ink,
    borderRadius: Radii.stamp,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  adminPillText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 1.1,
    color: Palette.goldOnDark,
  },
  avatarButton: {
    width: 34,
    height: 34,
    borderRadius: Radii.pill,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarPressed: {
    opacity: 0.78,
  },
  avatarText: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 14,
    color: Palette.ink,
  },
});
