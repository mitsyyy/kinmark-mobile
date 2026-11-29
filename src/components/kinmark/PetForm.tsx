import {
  AlertTriangle,
  Camera,
  Check,
  ImagePlus,
  Lock,
  ShieldCheck,
  Trash2,
} from 'lucide-react-native';
import React, { useState } from 'react';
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

import { PetPhotoFrame } from '@/components/kinmark/PetPhotoFrame';
import { FontFamilies, Palette, Radii, TouchTargetMin } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { usePets } from '@/context/PetsContext';
import { pickDogPhoto } from '@/lib/imagePipeline';
import { createPet, updatePet } from '@/lib/petsService';
import type { PetFormValues, PetRecord, PetStatus } from '@/types/pet';

interface PetFormProps {
  mode: 'create' | 'edit';
  initialPet?: PetRecord | null;
  onSuccess?: (petId: string, petName: string) => void;
  onCancel?: () => void;
}

const EMPTY_FORM: PetFormValues = {
  name: '',
  breed: '',
  colorMarkings: '',
  ageSize: '',
  photoData: '',
  status: 'safe',
  notes: '',
  ownerName: '',
  ownerPhone: '',
  hidePhoneWhenSafe: false,
};

export function PetForm({ mode, initialPet, onSuccess, onCancel }: PetFormProps) {
  const { firebaseUser, profile } = useAuth();
  const { showToast } = usePets();

  const defaultOwnerName =
    profile ? `${profile.firstName} ${profile.lastName}`.trim() : '';
  const defaultOwnerPhone = profile?.phone?.trim() ?? '';

  const [name, setName] = useState(initialPet?.name ?? EMPTY_FORM.name);
  const [breed, setBreed] = useState(initialPet?.breed ?? EMPTY_FORM.breed);
  const [colorMarkings, setColorMarkings] = useState(
    initialPet?.colorMarkings ?? EMPTY_FORM.colorMarkings
  );
  const [ageSize, setAgeSize] = useState(initialPet?.ageSize ?? EMPTY_FORM.ageSize);
  const [photoData, setPhotoData] = useState(initialPet?.photoData ?? EMPTY_FORM.photoData);
  const [photoSizeKb, setPhotoSizeKb] = useState<number | null>(
    initialPet?.photoData ? Math.round(initialPet.photoData.length / 1024) : null
  );
  const [status, setStatus] = useState<PetStatus>(initialPet?.status ?? 'safe');
  const [notes, setNotes] = useState(initialPet?.notes ?? EMPTY_FORM.notes);
  const [ownerName, setOwnerName] = useState(
    initialPet?.ownerName ?? (mode === 'create' ? defaultOwnerName : EMPTY_FORM.ownerName)
  );
  const [ownerPhone, setOwnerPhone] = useState(
    initialPet?.ownerPhone ?? (mode === 'create' ? defaultOwnerPhone : EMPTY_FORM.ownerPhone)
  );
  const [hidePhoneWhenSafe, setHidePhoneWhenSafe] = useState<boolean>(
    initialPet?.hidePhoneWhenSafe ?? false
  );

  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const resetForm = () => {
    setName('');
    setBreed('');
    setColorMarkings('');
    setAgeSize('');
    setPhotoData('');
    setPhotoSizeKb(null);
    setStatus('safe');
    setNotes('');
    setOwnerName(defaultOwnerName);
    setOwnerPhone(defaultOwnerPhone);
    setHidePhoneWhenSafe(false);
    setFormError(null);
  };

  const handleSelectPhoto = async (source: 'library' | 'camera') => {
    setProcessingPhoto(true);
    setFormError(null);
    const result = await pickDogPhoto(source);
    setProcessingPhoto(false);

    if (result.status === 'canceled') return;

    if (result.status === 'error') {
      showToast('Photo Rejected', result.message, 'error');
      return;
    }

    setPhotoData(result.photoData);
    setPhotoSizeKb(result.sizeKb);
    showToast('Photo Ready', `Compressed to ${result.sizeKb} KB JPEG for Firestore.`);
  };

  const handleRemovePhoto = () => {
    setPhotoData('');
    setPhotoSizeKb(null);
  };

  const handleSubmit = async () => {
    const cleanName = name.trim();
    const cleanOwnerName = ownerName.trim();
    const cleanOwnerPhone = ownerPhone.trim();

    if (!cleanName) {
      setFormError('Please enter your dog’s name.');
      return;
    }
    if (!cleanOwnerName) {
      setFormError('Please enter the owner’s name.');
      return;
    }
    if (!cleanOwnerPhone) {
      setFormError('Please enter an owner phone number for recovery contact.');
      return;
    }

    setFormError(null);
    setSubmitting(true);

    const payload: PetFormValues = {
      name: cleanName,
      breed: breed.trim(),
      colorMarkings: colorMarkings.trim(),
      ageSize: ageSize.trim(),
      photoData: photoData.trim(),
      status,
      notes: notes.trim(),
      ownerName: cleanOwnerName,
      ownerPhone: cleanOwnerPhone,
      hidePhoneWhenSafe: Boolean(hidePhoneWhenSafe),
    };

    try {
      const ownerPayload = {
        uid: firebaseUser?.uid ?? '',
        email: profile?.email ?? firebaseUser?.email ?? '',
      };

      if (mode === 'edit' && initialPet) {
        const shouldBackfillOwner =
          !initialPet.ownerId && Boolean(ownerPayload.uid) && profile?.role !== 'admin';
        await updatePet(
          initialPet.id,
          payload,
          shouldBackfillOwner ? ownerPayload : undefined
        );
        showToast('Profile Updated', `${cleanName}’s collar ledger has been synced to Firestore.`);
        onSuccess?.(initialPet.id, cleanName);
      } else {
        if (!ownerPayload.uid) {
          throw new Error('You must be signed in to register a dog.');
        }
        const newId = await createPet(payload, ownerPayload);
        showToast(
          'Collar Tag Registered',
          `${cleanName} is live in Firestore with a unique scannable QR tag.`
        );
        resetForm();
        onSuccess?.(newId, cleanName);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save dog profile to Firestore.';
      setFormError(msg);
      showToast('Save Failed', msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        {formError && (
          <View style={styles.errorBanner}>
            <AlertTriangle size={16} color={Palette.surface} strokeWidth={2.2} />
            <Text style={styles.errorText}>{formError}</Text>
          </View>
        )}

        {/* PHOTO SECTION */}
        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionEyebrow}>ARCHIVAL DOG PHOTO</Text>
              <Text style={styles.sectionTitle}>Collar Dossier Portrait</Text>
            </View>
            {photoSizeKb !== null && (
              <View style={styles.sizePill}>
                <Text style={styles.sizePillText}>JPEG · {photoSizeKb} KB</Text>
              </View>
            )}
          </View>

          <View style={styles.photoPreviewWrap}>
            <PetPhotoFrame photoData={photoData} petName={name || 'New Dog'} />
            {processingPhoto && (
              <View style={styles.photoLoadingOverlay}>
                <ActivityIndicator color={Palette.goldOnDark} size="small" />
                <Text style={styles.photoLoadingText}>COMPRESSING PHOTO...</Text>
              </View>
            )}
          </View>

          <View style={styles.photoActionsRow}>
            <Pressable
              onPress={() => handleSelectPhoto('library')}
              disabled={processingPhoto || submitting}
              style={({ pressed }) => [
                styles.secondaryBtn,
                styles.flex,
                pressed && styles.pressed,
              ]}>
              <ImagePlus size={16} color={Palette.ink} strokeWidth={2} />
              <Text style={styles.secondaryBtnText}>Choose Photo</Text>
            </Pressable>

            <Pressable
              onPress={() => handleSelectPhoto('camera')}
              disabled={processingPhoto || submitting}
              style={({ pressed }) => [
                styles.secondaryBtn,
                styles.flex,
                pressed && styles.pressed,
              ]}>
              <Camera size={16} color={Palette.ink} strokeWidth={2} />
              <Text style={styles.secondaryBtnText}>Take Photo</Text>
            </Pressable>
          </View>

          {photoData.length > 0 && (
            <Pressable
              onPress={handleRemovePhoto}
              disabled={processingPhoto || submitting}
              style={({ pressed }) => [styles.removePhotoBtn, pressed && styles.pressed]}>
              <Trash2 size={14} color={Palette.lost} strokeWidth={2} />
              <Text style={styles.removePhotoText}>Remove Photo</Text>
            </Pressable>
          )}

          <Text style={styles.helperCopy}>
            Auto-resized to 600px JPEG (under 450 KB) for instant zero-cost Firestore sync.
          </Text>
        </View>

        {/* STATUS SECTION */}
        <View style={styles.card}>
          <Text style={styles.sectionEyebrow}>LIVE RECOVERY STATUS</Text>
          <View style={styles.segmentedRow}>
            <Pressable
              onPress={() => setStatus('safe')}
              style={[
                styles.segmentBtn,
                status === 'safe' ? styles.segmentSafeActive : styles.segmentInactive,
              ]}>
              <ShieldCheck
                size={15}
                color={status === 'safe' ? Palette.surface : Palette.ink}
                strokeWidth={2.2}
              />
              <Text
                style={[
                  styles.segmentText,
                  status === 'safe' ? styles.segmentTextActive : styles.segmentTextInactive,
                ]}>
                Safe at Home
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setStatus('lost')}
              style={[
                styles.segmentBtn,
                status === 'lost' ? styles.segmentLostActive : styles.segmentInactive,
              ]}>
              <AlertTriangle
                size={15}
                color={status === 'lost' ? Palette.surface : Palette.ink}
                strokeWidth={2.2}
              />
              <Text
                style={[
                  styles.segmentText,
                  status === 'lost' ? styles.segmentTextActive : styles.segmentTextInactive,
                ]}>
                Lost Dog
              </Text>
            </Pressable>
          </View>
        </View>

        {/* DOG DETAILS SECTION */}
        <View style={styles.card}>
          <Text style={styles.sectionEyebrow}>DOG IDENTIFICATION</Text>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Dog Name *</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g., Barnaby"
              placeholderTextColor={Palette.inkMuted}
              style={styles.input}
              autoCapitalize="words"
            />
          </View>

          <View style={styles.twoCol}>
            <View style={[styles.fieldGroup, styles.flex]}>
              <Text style={styles.label}>Breed</Text>
              <TextInput
                value={breed}
                onChangeText={setBreed}
                placeholder="e.g., Basset Hound Mix"
                placeholderTextColor={Palette.inkMuted}
                style={styles.input}
                autoCapitalize="words"
              />
            </View>

            <View style={[styles.fieldGroup, styles.flex]}>
              <Text style={styles.label}>Age &amp; Size</Text>
              <TextInput
                value={ageSize}
                onChangeText={setAgeSize}
                placeholder="e.g., 4 yrs · 48 lbs"
                placeholderTextColor={Palette.inkMuted}
                style={styles.input}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Color &amp; Distinctive Markings</Text>
            <TextInput
              value={colorMarkings}
              onChangeText={setColorMarkings}
              placeholder="White ear patch, brass collar, freckled muzzle..."
              placeholderTextColor={Palette.inkMuted}
              style={[styles.input, styles.multilineInput]}
              multiline
              numberOfLines={2}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Medical, Behavioral &amp; Handling Notes</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Allergies, medications, shy around traffic, favorite treats..."
              placeholderTextColor={Palette.inkMuted}
              style={[styles.input, styles.multilineInputLarge]}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>
        </View>

        {/* OWNER & PRIVACY SECTION */}
        <View style={styles.card}>
          <Text style={styles.sectionEyebrow}>OWNER CONTACT &amp; PRIVACY</Text>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Owner Name *</Text>
            <TextInput
              value={ownerName}
              onChangeText={setOwnerName}
              placeholder="e.g., Clara Vance"
              placeholderTextColor={Palette.inkMuted}
              style={styles.input}
              autoCapitalize="words"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Owner Phone *</Text>
            <TextInput
              value={ownerPhone}
              onChangeText={setOwnerPhone}
              placeholder="e.g., +1 (555) 234-8891"
              placeholderTextColor={Palette.inkMuted}
              style={styles.input}
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.privacyRow}>
            <View style={styles.privacyCopy}>
              <View style={styles.privacyTitleRow}>
                <Lock size={14} color={Palette.ink} strokeWidth={2.2} />
                <Text style={styles.privacyTitle}>Hide Phone When Safe</Text>
              </View>
              <Text style={styles.privacySub}>
                {hidePhoneWhenSafe
                  ? 'Phone is hidden on scanned web cards while Safe, and revealed automatically when marked Lost.'
                  : 'Phone number and Call/SMS buttons stay visible whenever the QR tag is scanned.'}
              </Text>
            </View>

            <Pressable
              onPress={() => setHidePhoneWhenSafe((prev) => !prev)}
              accessibilityRole="switch"
              accessibilityState={{ checked: hidePhoneWhenSafe }}
              style={[
                styles.privacyToggle,
                hidePhoneWhenSafe ? styles.privacyToggleOn : styles.privacyToggleOff,
              ]}>
              <Text
                style={[
                  styles.privacyToggleText,
                  hidePhoneWhenSafe ? styles.privacyToggleTextOn : styles.privacyToggleTextOff,
                ]}>
                {hidePhoneWhenSafe ? 'SHIELDED' : 'VISIBLE'}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* SUBMIT ACTIONS */}
        <View style={styles.submitRow}>
          {onCancel && (
            <Pressable
              onPress={onCancel}
              disabled={submitting}
              style={({ pressed }) => [styles.cancelBtn, pressed && styles.pressed]}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </Pressable>
          )}

          <Pressable
            onPress={handleSubmit}
            disabled={submitting || processingPhoto}
            style={({ pressed }) => [
              styles.submitBtn,
              status === 'lost' ? styles.submitBtnLost : styles.submitBtnDark,
              (pressed || submitting) && styles.pressed,
            ]}>
            {submitting ? (
              <ActivityIndicator size="small" color={Palette.surface} />
            ) : (
              <Check size={17} color={Palette.surface} strokeWidth={2.5} />
            )}
            <Text style={styles.submitBtnText}>
              {submitting
                ? 'Saving to Firestore...'
                : mode === 'edit'
                  ? 'Save Changes'
                  : 'Save Dog & Issue QR Tag'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 40,
    gap: 14,
  },
  errorBanner: {
    backgroundColor: Palette.lost,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.md,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  errorText: {
    flex: 1,
    fontFamily: FontFamilies.sansMedium,
    fontSize: 13,
    color: Palette.surface,
  },
  card: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 14,
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionEyebrow: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 0.9,
    color: Palette.inkMuted,
  },
  sectionTitle: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 18,
    color: Palette.ink,
    marginTop: 2,
  },
  sizePill: {
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.stamp,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  sizePillText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    color: Palette.ink,
  },
  photoPreviewWrap: {
    borderRadius: Radii.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Palette.border,
    position: 'relative',
  },
  photoLoadingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(30, 27, 24, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  photoLoadingText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 11,
    letterSpacing: 0.8,
    color: Palette.goldOnDark,
  },
  photoActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    minHeight: TouchTargetMin,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.ink,
    backgroundColor: Palette.recessed,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 12,
  },
  secondaryBtnText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 13,
    color: Palette.ink,
  },
  removePhotoBtn: {
    minHeight: 36,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.lost,
    backgroundColor: Palette.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  removePhotoText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 12,
    color: Palette.lost,
  },
  helperCopy: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 11,
    lineHeight: 16,
    color: Palette.inkMuted,
  },
  segmentedRow: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: TouchTargetMin,
    borderRadius: Radii.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
  },
  segmentSafeActive: {
    backgroundColor: Palette.brass,
    borderColor: Palette.ink,
  },
  segmentLostActive: {
    backgroundColor: Palette.lost,
    borderColor: Palette.ink,
  },
  segmentInactive: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  segmentText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 13,
  },
  segmentTextActive: {
    color: Palette.surface,
  },
  segmentTextInactive: {
    color: Palette.ink,
  },
  fieldGroup: {
    gap: 6,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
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
  multilineInput: {
    minHeight: 72,
    paddingTop: 10,
  },
  multilineInputLarge: {
    minHeight: 88,
    paddingTop: 10,
  },
  privacyRow: {
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  privacyCopy: {
    flex: 1,
    gap: 4,
  },
  privacyTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  privacyTitle: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 13,
    color: Palette.ink,
  },
  privacySub: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 11,
    lineHeight: 16,
    color: Palette.inkMuted,
  },
  privacyToggle: {
    minWidth: 84,
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyToggleOn: {
    backgroundColor: Palette.ink,
  },
  privacyToggleOff: {
    backgroundColor: Palette.surface,
  },
  privacyToggleText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 0.6,
  },
  privacyToggleTextOn: {
    color: Palette.goldOnDark,
  },
  privacyToggleTextOff: {
    color: Palette.ink,
  },
  submitRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  cancelBtn: {
    minHeight: 48,
    paddingHorizontal: 18,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.ink,
    backgroundColor: Palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 14,
    color: Palette.ink,
  },
  submitBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  submitBtnDark: {
    backgroundColor: Palette.ink,
  },
  submitBtnLost: {
    backgroundColor: Palette.lost,
  },
  submitBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 14,
    color: Palette.surface,
  },
  pressed: {
    opacity: 0.8,
  },
});
