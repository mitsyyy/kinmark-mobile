import { router } from 'expo-router';
import {
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  ShieldCheck,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAdmin } from '@/admin/AdminContext';
import { AdminHeader } from '@/admin/components/AdminHeader';
import { AdminProfileSkeleton } from '@/admin/components/AdminSkeletons';
import { ToastBanner } from '@/components/kinmark/ToastBanner';
import { FontFamilies, MaxContentWidth, Palette, Radii, TouchTargetMin } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { usePets } from '@/context/PetsContext';
import { changeCurrentUserPassword } from '@/lib/authService';

export default function AdminProfileScreen() {
  const { profile, firebaseUser, authLoading, profileLoading, signOut } = useAuth();
  const { pets, showToast } = usePets();
  const { owners, appendAudit } = useAdmin();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const isLoading = authLoading || profileLoading || !profile;

  const activeLostCount = useMemo(
    () => pets.filter((p) => p.status === 'lost').length,
    [pets]
  );

  const handleUpdatePassword = async () => {
    if (!currentPassword.trim()) {
      showToast('Current Password Required', 'Enter your current password to verify.', 'error');
      return;
    }
    if (newPassword.length < 6) {
      showToast('Password Too Short', 'New password must be at least 6 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Passwords Do Not Match', 'Re-enter the new password identically.', 'error');
      return;
    }

    setUpdatingPassword(true);
    try {
      await changeCurrentUserPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      appendAudit('SECURITY', 'Updated administrator account password.');
      showToast('Password Updated', 'Your administrator password has been changed.');
    } catch (err) {
      showToast(
        'Password Update Failed',
        err instanceof Error ? err.message : 'Unable to update password.',
        'error'
      );
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      router.replace('/login');
    } catch (err) {
      showToast(
        'Sign Out Failed',
        err instanceof Error ? err.message : 'Unable to sign out right now.',
        'error'
      );
      setSigningOut(false);
    }
  };

  const displayName =
    `${profile?.firstName ?? ''} ${profile?.lastName ?? ''}`.trim() ||
    profile?.username ||
    'System Administrator';
  const email = profile?.email || firebaseUser?.email || '';
  const initial = (profile?.firstName?.[0] || email[0] || 'A').toUpperCase();
  const shortUid = (profile?.uid || firebaseUser?.uid || '').slice(0, 10).toUpperCase();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AdminHeader />
      <ToastBanner />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <View style={styles.container}>
          {isLoading ? (
            <AdminProfileSkeleton />
          ) : (
            <>
              <View>
                <Text style={styles.eyebrow}>ADMINISTRATOR CREDENTIALS</Text>
                <Text style={styles.pageTitle}>Admin Profile</Text>
              </View>

              {/* Monogram Crest + Stats Card */}
              <View style={styles.card}>
                <View style={styles.profileTop}>
                  <View style={styles.monogramCrest}>
                    <Text style={styles.monogramText}>{initial}</Text>
                  </View>
                  <View style={styles.flex1}>
                    <View style={styles.badgeRow}>
                      <View style={styles.adminStamp}>
                        <ShieldCheck size={11} color={Palette.goldOnDark} strokeWidth={2.2} />
                        <Text style={styles.adminStampText}>SYSTEM ADMINISTRATOR</Text>
                      </View>
                    </View>
                    <Text style={styles.adminName}>{displayName}</Text>
                    <Text style={styles.adminEmail} numberOfLines={1}>
                      {email}
                    </Text>
                  </View>
                </View>

                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>PET OWNERS</Text>
                    <Text style={styles.statValue}>{owners.length}</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>ACTIVE LOST</Text>
                    <Text
                      style={[
                        styles.statValue,
                        activeLostCount > 0 && styles.statValueLost,
                      ]}>
                      {activeLostCount}
                    </Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>TOTAL DOGS</Text>
                    <Text style={styles.statValue}>{pets.length}</Text>
                  </View>
                </View>
              </View>

              {/* Active Credentials Summary */}
              <View style={styles.card}>
                <Text style={styles.sectionEyebrow}>ACTIVE CREDENTIALS</Text>
                <View style={styles.credRow}>
                  <Text style={styles.credLabel}>Admin UID</Text>
                  <Text style={styles.credValue}>{shortUid}</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.credRow}>
                  <Text style={styles.credLabel}>Account Email</Text>
                  <Text style={styles.credValue}>{email}</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.credRow}>
                  <Text style={styles.credLabel}>Role</Text>
                  <Text style={styles.credValue}>ADMIN (FULL REGISTRY)</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.credRow}>
                  <Text style={styles.credLabel}>Phone</Text>
                  <Text style={styles.credValue}>{profile.phone || 'Not set'}</Text>
                </View>
              </View>

              {/* Change Admin Password */}
              <View style={styles.card}>
                <View style={styles.sectionHeaderRow}>
                  <View style={styles.rowGap}>
                    <KeyRound size={14} color={Palette.ink} strokeWidth={2.1} />
                    <Text style={styles.sectionEyebrow}>CHANGE ADMIN PASSWORD</Text>
                  </View>
                  <Pressable
                    onPress={() => setShowPasswords((v) => !v)}
                    style={styles.toggleVisibility}>
                    {showPasswords ? (
                      <EyeOff size={15} color={Palette.inkMuted} strokeWidth={2} />
                    ) : (
                      <Eye size={15} color={Palette.inkMuted} strokeWidth={2} />
                    )}
                    <Text style={styles.toggleText}>{showPasswords ? 'Hide' : 'Show'}</Text>
                  </Pressable>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Current Password</Text>
                  <TextInput
                    value={currentPassword}
                    onChangeText={setCurrentPassword}
                    secureTextEntry={!showPasswords}
                    placeholder="Enter current password"
                    placeholderTextColor={Palette.inkMuted}
                    style={styles.input}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>New Password</Text>
                  <TextInput
                    value={newPassword}
                    onChangeText={setNewPassword}
                    secureTextEntry={!showPasswords}
                    placeholder="Minimum 6 characters"
                    placeholderTextColor={Palette.inkMuted}
                    style={styles.input}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Confirm New Password</Text>
                  <TextInput
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showPasswords}
                    placeholder="Re-enter new password"
                    placeholderTextColor={Palette.inkMuted}
                    style={styles.input}
                  />
                </View>

                <Pressable
                  onPress={handleUpdatePassword}
                  disabled={updatingPassword}
                  style={({ pressed }) => [styles.updateBtn, pressed && styles.pressed]}>
                  {updatingPassword ? (
                    <ActivityIndicator size="small" color={Palette.goldOnDark} />
                  ) : (
                    <Text style={styles.updateBtnText}>Update Admin Password</Text>
                  )}
                </Pressable>
              </View>

              {/* Prominent Carmine Sign Out */}
              <Pressable
                onPress={handleSignOut}
                disabled={signingOut}
                style={({ pressed }) => [styles.signOutBtn, pressed && styles.pressed]}>
                {signingOut ? (
                  <ActivityIndicator size="small" color={Palette.surface} />
                ) : (
                  <>
                    <LogOut size={16} color={Palette.surface} strokeWidth={2.2} />
                    <Text style={styles.signOutText}>Sign Out of Admin Console</Text>
                  </>
                )}
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.canvas,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 32,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: 12,
  },
  flex1: { flex: 1 },
  pressed: { opacity: 0.78 },
  eyebrow: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 10,
    letterSpacing: 1.1,
    color: Palette.inkMuted,
  },
  pageTitle: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 24,
    color: Palette.ink,
    marginTop: 2,
  },
  card: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 14,
    gap: 12,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  monogramCrest: {
    width: 56,
    height: 56,
    borderRadius: Radii.lg,
    backgroundColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Palette.ink,
  },
  monogramText: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 24,
    color: Palette.goldOnDark,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  adminStamp: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Palette.ink,
    borderRadius: Radii.stamp,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  adminStampText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 9.5,
    letterSpacing: 0.8,
    color: Palette.goldOnDark,
  },
  adminName: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 20,
    color: Palette.ink,
    marginTop: 4,
  },
  adminEmail: {
    fontFamily: FontFamilies.monoRegular,
    fontSize: 12,
    color: Palette.inkMuted,
    marginTop: 1,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statBox: {
    flex: 1,
    backgroundColor: Palette.canvas,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 10,
    alignItems: 'center',
    gap: 2,
  },
  statLabel: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 9,
    letterSpacing: 0.7,
    color: Palette.inkMuted,
  },
  statValue: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 20,
    color: Palette.ink,
  },
  statValueLost: {
    color: Palette.lost,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowGap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionEyebrow: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 10,
    letterSpacing: 1,
    color: Palette.inkMuted,
  },
  credRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  credLabel: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 12.5,
    color: Palette.inkMuted,
  },
  credValue: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 12,
    color: Palette.ink,
    flexShrink: 1,
    textAlign: 'right',
  },
  divider: {
    height: 1,
    backgroundColor: Palette.border,
  },
  toggleVisibility: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  toggleText: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 12,
    color: Palette.inkMuted,
  },
  fieldGroup: {
    gap: 4,
  },
  fieldLabel: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 12,
    color: Palette.inkMuted,
  },
  input: {
    minHeight: TouchTargetMin,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    fontFamily: FontFamilies.sansRegular,
    fontSize: 14,
    color: Palette.ink,
  },
  updateBtn: {
    minHeight: TouchTargetMin,
    borderRadius: Radii.md,
    backgroundColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  updateBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 13.5,
    color: Palette.goldOnDark,
  },
  signOutBtn: {
    minHeight: TouchTargetMin + 4,
    borderRadius: Radii.md,
    backgroundColor: Palette.lost,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  signOutText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 14,
    color: Palette.surface,
  },
});
