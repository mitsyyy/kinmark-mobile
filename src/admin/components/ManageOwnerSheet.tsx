import {
  CheckCircle2,
  ChevronRight,
  Clock,
  KeyRound,
  Save,
  ShieldBan,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAdmin } from '@/admin/AdminContext';
import { AdminBottomSheet } from '@/admin/components/AdminBottomSheet';
import { DossierStatusStamp } from '@/admin/components/AdminStamps';
import { FontFamilies, Palette, Radii, TouchTargetMin } from '@/constants/theme';
import { usePets } from '@/context/PetsContext';
import { adminUpdateOwnerAccount, sendOwnerPasswordReset } from '@/lib/authService';
import type { AccountStatus, UserProfile } from '@/types/auth';

const ACCOUNT_STATUSES: AccountStatus[] = ['Verified', 'Pending', 'Suspended'];

function ManageOwnerBody({
  owner,
  onClose,
}: {
  owner: UserProfile;
  onClose: () => void;
}) {
  const { appendAudit, openInspectPet } = useAdmin();
  const { pets, showToast } = usePets();

  const [status, setStatus] = useState<AccountStatus>(owner.accountStatus ?? 'Verified');
  const [firstName, setFirstName] = useState(owner.firstName);
  const [lastName, setLastName] = useState(owner.lastName);
  const [phone, setPhone] = useState(owner.phone);
  const [saving, setSaving] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  const linkedPets = useMemo(
    () =>
      pets.filter(
        (p) =>
          p.ownerId === owner.uid ||
          (p.ownerEmail && p.ownerEmail.toLowerCase() === owner.email.toLowerCase())
      ),
    [pets, owner.uid, owner.email]
  );

  const handleSave = async () => {
    setSaving(true);
    try {
      await adminUpdateOwnerAccount(owner.uid, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        accountStatus: status,
      });
      appendAudit(
        'ACCOUNT',
        `Updated owner ${owner.email} (${status}).`
      );
      showToast('Account Saved', `${owner.email} updated in Firestore.`);
      onClose();
    } catch (err) {
      showToast(
        'Save Failed',
        err instanceof Error ? err.message : 'Unable to save owner account.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!owner.email) return;
    setSendingReset(true);
    try {
      await sendOwnerPasswordReset(owner.email);
      appendAudit('SECURITY', `Sent password reset email to ${owner.email}.`);
      showToast('Reset Email Sent', `Password reset link sent to ${owner.email}.`);
    } catch (err) {
      showToast(
        'Reset Failed',
        err instanceof Error ? err.message : 'Unable to send password reset email.',
        'error'
      );
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <View style={styles.body}>
      {/* Account Status Pills */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>ACCOUNT STANDING</Text>
        <View style={styles.statusRow}>
          {ACCOUNT_STATUSES.map((item) => {
            const active = status === item;
            return (
              <Pressable
                key={item}
                onPress={() => setStatus(item)}
                style={[
                  styles.statusPill,
                  active
                    ? item === 'Suspended'
                      ? styles.statusPillDanger
                      : styles.statusPillActive
                    : styles.statusPillIdle,
                ]}>
                {item === 'Verified' && (
                  <CheckCircle2
                    size={13}
                    color={active ? Palette.goldOnDark : Palette.ink}
                    strokeWidth={2.2}
                  />
                )}
                {item === 'Pending' && (
                  <Clock
                    size={13}
                    color={active ? Palette.goldOnDark : Palette.brass}
                    strokeWidth={2.2}
                  />
                )}
                {item === 'Suspended' && (
                  <ShieldBan
                    size={13}
                    color={active ? Palette.surface : Palette.lost}
                    strokeWidth={2.2}
                  />
                )}
                <Text
                  style={[
                    styles.statusPillText,
                    active
                      ? item === 'Suspended'
                        ? styles.statusTextLight
                        : styles.statusTextGold
                      : styles.statusTextDark,
                  ]}>
                  {item}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Editable Owner Profile */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>OWNER PROFILE DETAILS</Text>
        <View style={styles.nameRow}>
          <View style={styles.flex1}>
            <Text style={styles.fieldLabel}>First Name</Text>
            <TextInput
              value={firstName}
              onChangeText={setFirstName}
              placeholder="First name"
              placeholderTextColor={Palette.inkMuted}
              style={styles.input}
            />
          </View>
          <View style={styles.flex1}>
            <Text style={styles.fieldLabel}>Last Name</Text>
            <TextInput
              value={lastName}
              onChangeText={setLastName}
              placeholder="Last name"
              placeholderTextColor={Palette.inkMuted}
              style={styles.input}
            />
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Phone Number</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder="+1 (555) 010-2026"
            placeholderTextColor={Palette.inkMuted}
            keyboardType="phone-pad"
            style={styles.input}
          />
        </View>
      </View>

      {/* Linked Pet Records */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>LINKED PET DOSSIERS ({linkedPets.length})</Text>
        {linkedPets.length === 0 ? (
          <View style={styles.emptyLinked}>
            <Text style={styles.emptyLinkedText}>No pet collar tags registered under this owner yet.</Text>
          </View>
        ) : (
          <View style={styles.linkedList}>
            {linkedPets.map((pet) => (
              <Pressable
                key={pet.id}
                onPress={() => {
                  onClose();
                  openInspectPet(pet.id);
                }}
                style={({ pressed }) => [styles.linkedRow, pressed && styles.pressed]}>
                <View style={styles.flex1}>
                  <Text style={styles.linkedName}>{pet.name}</Text>
                  <Text style={styles.linkedMeta} numberOfLines={1}>
                    {pet.breed || 'Mixed Breed'} · {pet.id.slice(0, 8).toUpperCase()}
                  </Text>
                </View>
                <DossierStatusStamp status={pet.status} />
                <ChevronRight size={15} color={Palette.inkMuted} strokeWidth={2} />
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {/* Save & Password Reset */}
      <View style={styles.actions}>
        <Pressable
          onPress={handleSave}
          disabled={saving}
          style={({ pressed }) => [styles.saveBtn, pressed && styles.pressed]}>
          {saving ? (
            <ActivityIndicator size="small" color={Palette.goldOnDark} />
          ) : (
            <>
              <Save size={15} color={Palette.goldOnDark} strokeWidth={2.2} />
              <Text style={styles.saveBtnText}>Save Account Changes</Text>
            </>
          )}
        </Pressable>

        <Pressable
          onPress={handlePasswordReset}
          disabled={sendingReset}
          style={({ pressed }) => [styles.resetBtn, pressed && styles.pressed]}>
          {sendingReset ? (
            <ActivityIndicator size="small" color={Palette.ink} />
          ) : (
            <>
              <KeyRound size={15} color={Palette.ink} strokeWidth={2.1} />
              <Text style={styles.resetBtnText}>Send Password Reset Email</Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

export function ManageOwnerSheet() {
  const { managingUser, closeManageUser } = useAdmin();

  if (!managingUser) {
    return null;
  }

  const displayName =
    `${managingUser.firstName} ${managingUser.lastName}`.trim() ||
    managingUser.username ||
    managingUser.email;

  return (
    <AdminBottomSheet
      visible={Boolean(managingUser)}
      onClose={closeManageUser}
      eyebrow={`ACCOUNT GOVERNANCE · ${managingUser.uid.slice(0, 10).toUpperCase()}`}
      title={displayName}>
      <ManageOwnerBody key={managingUser.uid} owner={managingUser} onClose={closeManageUser} />
    </AdminBottomSheet>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 16,
  },
  flex1: { flex: 1 },
  pressed: { opacity: 0.78 },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 10,
    letterSpacing: 1,
    color: Palette.inkMuted,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statusPill: {
    flex: 1,
    minHeight: 40,
    borderRadius: Radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 6,
  },
  statusPillIdle: {
    backgroundColor: Palette.canvas,
    borderColor: Palette.border,
  },
  statusPillActive: {
    backgroundColor: Palette.ink,
    borderColor: Palette.ink,
  },
  statusPillDanger: {
    backgroundColor: Palette.lost,
    borderColor: Palette.lost,
  },
  statusPillText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 12,
  },
  statusTextDark: { color: Palette.ink },
  statusTextGold: { color: Palette.goldOnDark },
  statusTextLight: { color: Palette.surface },
  nameRow: {
    flexDirection: 'row',
    gap: 8,
  },
  fieldGroup: {
    gap: 4,
  },
  fieldLabel: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 12,
    color: Palette.inkMuted,
    marginBottom: 4,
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
  emptyLinked: {
    backgroundColor: Palette.canvas,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 12,
  },
  emptyLinkedText: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12.5,
    color: Palette.inkMuted,
  },
  linkedList: {
    gap: 8,
  },
  linkedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Palette.canvas,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 10,
  },
  linkedName: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 15,
    color: Palette.ink,
  },
  linkedMeta: {
    fontFamily: FontFamilies.monoRegular,
    fontSize: 11,
    color: Palette.inkMuted,
    marginTop: 2,
  },
  actions: {
    gap: 8,
  },
  saveBtn: {
    minHeight: TouchTargetMin,
    borderRadius: Radii.md,
    backgroundColor: Palette.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 13.5,
    color: Palette.goldOnDark,
  },
  resetBtn: {
    minHeight: TouchTargetMin,
    borderRadius: Radii.md,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  resetBtnText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 13,
    color: Palette.ink,
  },
});
