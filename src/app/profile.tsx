import { router } from 'expo-router';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  LogOut,
  Mail,
  Phone,
  Shield,
  Tag,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProfileSkeleton } from '@/components/kinmark/Skeletons';
import { ToastBanner } from '@/components/kinmark/ToastBanner';
import { FontFamilies, Palette, Radii, TouchTargetMin } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { usePets } from '@/context/PetsContext';
import { updateUserProfileDetails } from '@/lib/authService';

function ProfileBody({
  profile,
  uid,
  stats,
  onSignOut,
}: {
  profile: NonNullable<ReturnType<typeof useAuth>['profile']>;
  uid: string;
  stats: { totalDogs: number; lostTags: number };
  onSignOut: () => Promise<void>;
}) {
  const { showToast } = usePets();

  const [firstName, setFirstName] = useState(profile.firstName);
  const [lastName, setLastName] = useState(profile.lastName);
  const [phone, setPhone] = useState(profile.phone);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const displayInitial = (firstName.trim() || profile.firstName || 'U').charAt(0).toUpperCase() || 'U';
  const fullName = `${profile.firstName} ${profile.lastName}`.trim() || 'Kinmark User';
  const isAdmin = profile.role === 'admin';

  const handleSaveProfile = async () => {
    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    const cleanPhone = phone.trim();

    if (!cleanFirst) {
      setFormError('First name is required.');
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      await updateUserProfileDetails(uid, {
        firstName: cleanFirst,
        lastName: cleanLast,
        phone: cleanPhone,
      });
      showToast('Profile Updated', 'Your name, phone number, and header avatar updated live.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update profile.';
      setFormError(msg);
      showToast('Update Failed', msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await onSignOut();
      router.replace('/login');
    } catch (err) {
      setSigningOut(false);
      showToast(
        'Sign Out Error',
        err instanceof Error ? err.message : 'Unable to sign out.',
        'error'
      );
    }
  };

  return (
    <>
      {/* IDENTITY CARD WITH 72PX INITIAL AVATAR */}
      <View style={styles.identityCard}>
        <View
          style={[
            styles.largeAvatar,
            isAdmin ? styles.largeAvatarAdmin : styles.largeAvatarMember,
          ]}>
          <Text
            style={[
              styles.largeAvatarText,
              isAdmin ? styles.largeAvatarTextAdmin : styles.largeAvatarTextMember,
            ]}>
            {displayInitial}
          </Text>
        </View>

        <Text style={styles.fullName}>{fullName}</Text>

        <View style={styles.emailRow}>
          <Mail size={13} color={Palette.inkMuted} strokeWidth={2} />
          <Text style={styles.emailText}>{profile.email}</Text>
        </View>

        {profile.phone.length > 0 && (
          <View style={styles.emailRow}>
            <Phone size={13} color={Palette.inkMuted} strokeWidth={2} />
            <Text style={styles.emailText}>{profile.phone}</Text>
          </View>
        )}

        <View style={[styles.rolePill, isAdmin ? styles.rolePillAdmin : styles.rolePillMember]}>
          {isAdmin ? (
            <Shield size={12} color={Palette.goldOnDark} strokeWidth={2.2} />
          ) : (
            <Tag size={12} color={Palette.ink} strokeWidth={2.2} />
          )}
          <Text
            style={[
              styles.rolePillText,
              isAdmin ? styles.roleTextAdmin : styles.roleTextMember,
            ]}>
            {isAdmin ? 'Admin' : 'Member'}
          </Text>
        </View>
      </View>

      {/* LEDGER SUMMARY CARD */}
      <View style={styles.card}>
        <Text style={styles.sectionEyebrow}>
          {isAdmin ? 'GLOBAL REGISTRY SUMMARY' : 'YOUR COLLAR LEDGER SUMMARY'}
        </Text>

        <View style={styles.summaryRow}>
          <View style={styles.summaryCell}>
            <Text style={styles.summaryValue}>{stats.totalDogs}</Text>
            <Text style={styles.summaryLabel}>Registered Dogs</Text>
          </View>

          <View style={styles.summaryCell}>
            <Text style={[styles.summaryValue, styles.summaryLostValue]}>
              {stats.lostTags}
            </Text>
            <Text style={styles.summaryLabel}>Active Lost Tags</Text>
          </View>
        </View>
      </View>

      {/* EDIT PROFILE DETAILS FORM */}
      <View style={styles.card}>
        <Text style={styles.sectionEyebrow}>EDIT PROFILE &amp; DEFAULT CONTACT</Text>

        {formError && (
          <View style={styles.errorBanner}>
            <AlertTriangle size={15} color={Palette.surface} strokeWidth={2.2} />
            <Text style={styles.errorText}>{formError}</Text>
          </View>
        )}

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>First Name *</Text>
          <TextInput
            value={firstName}
            onChangeText={setFirstName}
            placeholder="First name"
            placeholderTextColor={Palette.inkMuted}
            autoCapitalize="words"
            style={styles.input}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Last Name</Text>
          <TextInput
            value={lastName}
            onChangeText={setLastName}
            placeholder="Last name"
            placeholderTextColor={Palette.inkMuted}
            autoCapitalize="words"
            style={styles.input}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Default Owner Phone</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder="e.g., +1 (555) 234-8891"
            placeholderTextColor={Palette.inkMuted}
            keyboardType="phone-pad"
            autoComplete="tel"
            style={styles.input}
          />
        </View>

        <Pressable
          onPress={handleSaveProfile}
          disabled={saving}
          style={({ pressed }) => [
            styles.saveBtn,
            (pressed || saving) && styles.pressed,
          ]}>
          {saving ? (
            <ActivityIndicator size="small" color={Palette.goldOnDark} />
          ) : (
            <Check size={16} color={Palette.goldOnDark} strokeWidth={2.4} />
          )}
          <Text style={styles.saveBtnText}>
            {saving ? 'Saving Profile...' : 'Save Profile'}
          </Text>
        </Pressable>
      </View>

      {/* SIGN OUT CARD */}
      <Pressable
        onPress={handleSignOut}
        disabled={signingOut}
        style={({ pressed }) => [
          styles.signOutBtn,
          (pressed || signingOut) && styles.pressed,
        ]}>
        {signingOut ? (
          <ActivityIndicator size="small" color={Palette.surface} />
        ) : (
          <LogOut size={16} color={Palette.surface} strokeWidth={2.2} />
        )}
        <Text style={styles.signOutBtnText}>
          {signingOut ? 'Signing Out...' : 'Sign Out'}
        </Text>
      </Pressable>
    </>
  );
}

export default function UserProfileScreen() {
  const { firebaseUser, profile, authLoading, signOut } = useAuth();
  const { pets } = usePets();

  const stats = useMemo(() => {
    const lostCount = pets.filter((p) => p.status === 'lost').length;
    return {
      totalDogs: pets.length,
      lostTags: lostCount,
    };
  }, [pets]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          accessibilityLabel="Go back">
          <ArrowLeft size={18} color={Palette.ink} strokeWidth={2.2} />
        </Pressable>

        <Text style={styles.headerTitle}>User Profile</Text>

        <View style={styles.headerSpacer} />
      </View>

      <ToastBanner />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          {authLoading || !profile || !firebaseUser ? (
            <ProfileSkeleton />
          ) : (
            <ProfileBody
              key={`${profile.uid}-${profile.firstName}-${profile.lastName}-${profile.phone}`}
              profile={profile}
              uid={firebaseUser.uid}
              stats={stats}
              onSignOut={signOut}
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Palette.canvas,
  },
  flex: {
    flex: 1,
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
    gap: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FontFamilies.editorialBold,
    fontSize: 18,
    color: Palette.ink,
  },
  headerSpacer: {
    width: 38,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 36,
    gap: 14,
  },
  identityCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  largeAvatar: {
    width: 72,
    height: 72,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  largeAvatarMember: {
    backgroundColor: Palette.recessed,
  },
  largeAvatarAdmin: {
    backgroundColor: Palette.ink,
  },
  largeAvatarText: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 30,
    lineHeight: 34,
  },
  largeAvatarTextMember: {
    color: Palette.ink,
  },
  largeAvatarTextAdmin: {
    color: Palette.goldOnDark,
  },
  fullName: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 22,
    color: Palette.ink,
    textAlign: 'center',
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  emailText: {
    fontFamily: FontFamilies.monoRegular,
    fontSize: 12,
    color: Palette.inkMuted,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.stamp,
    borderWidth: 1,
    borderColor: Palette.ink,
    marginTop: 4,
  },
  rolePillAdmin: {
    backgroundColor: Palette.ink,
  },
  rolePillMember: {
    backgroundColor: Palette.recessed,
  },
  rolePillText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  roleTextAdmin: {
    color: Palette.goldOnDark,
  },
  roleTextMember: {
    color: Palette.ink,
  },
  card: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 16,
    gap: 12,
  },
  sectionEyebrow: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 0.9,
    color: Palette.inkMuted,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  summaryCell: {
    flex: 1,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 12,
    alignItems: 'center',
    gap: 3,
  },
  summaryValue: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 22,
    color: Palette.ink,
  },
  summaryLostValue: {
    color: Palette.lost,
  },
  summaryLabel: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 12,
    color: Palette.inkMuted,
    textAlign: 'center',
  },
  errorBanner: {
    backgroundColor: Palette.lost,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.md,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontFamily: FontFamilies.sansMedium,
    fontSize: 12,
    color: Palette.surface,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 12,
    color: Palette.ink,
  },
  input: {
    minHeight: TouchTargetMin,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: FontFamilies.sansRegular,
    fontSize: 14,
    color: Palette.ink,
  },
  saveBtn: {
    minHeight: TouchTargetMin + 2,
    backgroundColor: Palette.ink,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 14,
    color: Palette.goldOnDark,
  },
  signOutBtn: {
    minHeight: 48,
    backgroundColor: Palette.lost,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  signOutBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 14,
    color: Palette.surface,
  },
  pressed: {
    opacity: 0.8,
  },
});
