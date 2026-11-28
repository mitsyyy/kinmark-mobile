import { router } from 'expo-router';
import { Shield } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontFamilies, Palette, Radii } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';

export function ProfileAvatarButton({ hideAdminPill = false }: { hideAdminPill?: boolean }) {
  const { profile, firebaseUser } = useAuth();

  const rawFirst =
    profile?.firstName ||
    firebaseUser?.displayName?.split(' ')[0] ||
    firebaseUser?.email?.split('@')[0] ||
    'U';

  const initial = rawFirst.trim().charAt(0).toUpperCase() || 'U';
  const isAdmin = profile?.role === 'admin';

  return (
    <View style={styles.wrap}>
      {isAdmin && !hideAdminPill && (
        <View style={styles.adminPill}>
          <Shield size={10} color={Palette.goldOnDark} strokeWidth={2.4} />
          <Text style={styles.adminPillText}>Admin</Text>
        </View>
      )}

      <Pressable
        onPress={() => router.push('/profile')}
        accessibilityRole="button"
        accessibilityLabel="Open User Profile"
        style={({ pressed }) => [
          styles.avatarBtn,
          isAdmin ? styles.avatarAdmin : styles.avatarMember,
          pressed && styles.pressed,
        ]}>
        <Text
          style={[
            styles.initialText,
            isAdmin ? styles.initialTextAdmin : styles.initialTextMember,
          ]}>
          {initial}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  adminPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: Palette.ink,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.stamp,
  },
  adminPillText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 0.4,
    color: Palette.goldOnDark,
  },
  avatarBtn: {
    width: 38,
    height: 38,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarMember: {
    backgroundColor: Palette.recessed,
  },
  avatarAdmin: {
    backgroundColor: Palette.ink,
  },
  initialText: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 17,
    lineHeight: 20,
  },
  initialTextMember: {
    color: Palette.ink,
  },
  initialTextAdmin: {
    color: Palette.goldOnDark,
  },
  pressed: {
    opacity: 0.8,
  },
});
