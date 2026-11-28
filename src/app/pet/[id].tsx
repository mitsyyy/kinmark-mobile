import { router, useLocalSearchParams } from 'expo-router';
import {
  AlertTriangle,
  ArrowLeft,
  Edit3,
  FileText,
  Lock,
  Phone,
  QrCode,
  ShieldCheck,
  Trash2,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConfirmDialog } from '@/components/kinmark/ConfirmDialog';
import { PetPhotoFrame } from '@/components/kinmark/PetPhotoFrame';
import { StatusStamp } from '@/components/kinmark/StatusStamp';
import { ToastBanner } from '@/components/kinmark/ToastBanner';
import { FontFamilies, Palette, Radii, TouchTargetMin } from '@/constants/theme';
import { usePets } from '@/context/PetsContext';
import { deletePet, updatePetStatus } from '@/lib/petsService';
import type { PetStatus } from '@/types/pet';

export default function PetDossierScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { pets, showToast } = usePets();

  const pet = useMemo(() => pets.find((p) => p.id === id) ?? null, [pets, id]);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSetStatus = async (nextStatus: PetStatus) => {
    if (!pet || pet.status === nextStatus) return;
    setUpdatingStatus(true);
    try {
      await updatePetStatus(pet.id, nextStatus);
      showToast(
        nextStatus === 'lost' ? 'Status: LOST' : 'Status: SAFE',
        `${pet.name}’s web collar card has been updated live.`
      );
    } catch (err) {
      showToast(
        'Status Update Failed',
        err instanceof Error ? err.message : 'Unable to update Firestore.',
        'error'
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pet) return;
    setDeleting(true);
    try {
      const deletedName = pet.name;
      await deletePet(pet.id);
      setConfirmDeleteOpen(false);
      showToast('Record Deleted', `${deletedName} was removed from Firestore.`);
      router.replace('/(tabs)');
    } catch (err) {
      showToast(
        'Delete Failed',
        err instanceof Error ? err.message : 'Unable to delete pet record.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.iconHeaderBtn, pressed && styles.pressed]}
          accessibilityLabel="Go back">
          <ArrowLeft size={18} color={Palette.ink} strokeWidth={2.2} />
        </Pressable>

        <Text style={styles.headerTitle} numberOfLines={1}>
          {pet ? `${pet.name} · Dossier` : 'Pet Dossier'}
        </Text>

        {pet ? (
          <Pressable
            onPress={() => router.push({ pathname: '/pet-form', params: { id: pet.id } })}
            style={({ pressed }) => [styles.iconHeaderBtn, pressed && styles.pressed]}
            accessibilityLabel="Edit pet profile">
            <Edit3 size={17} color={Palette.ink} strokeWidth={2.2} />
          </Pressable>
        ) : (
          <View style={styles.headerSpacer} />
        )}
      </View>

      <ToastBanner />

      {!pet ? (
        <View style={styles.missingWrap}>
          <View style={styles.card}>
            <Text style={styles.missingTitle}>Dog Profile Not Found</Text>
            <Text style={styles.missingCopy}>
              This record may have been deleted from Firestore.
            </Text>
            <Pressable
              onPress={() => router.replace('/(tabs)')}
              style={({ pressed }) => [styles.darkBtn, pressed && styles.pressed]}>
              <Text style={styles.darkBtnText}>Return to Ledger</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          {/* HIGH-CONTRAST STATUS BANNER */}
          <View
            style={[
              styles.statusBanner,
              pet.status === 'lost' ? styles.statusBannerLost : styles.statusBannerSafe,
            ]}>
            <View
              style={[
                styles.statusIconBox,
                pet.status === 'lost' ? styles.statusIconLost : styles.statusIconSafe,
              ]}>
              {pet.status === 'lost' ? (
                <AlertTriangle size={19} color={Palette.lost} strokeWidth={2.2} />
              ) : (
                <ShieldCheck size={19} color={Palette.surface} strokeWidth={2.2} />
              )}
            </View>
            <View style={styles.flex}>
              <Text
                style={[
                  styles.bannerEyebrow,
                  pet.status === 'lost' ? styles.bannerTextLight : styles.bannerTextMuted,
                ]}>
                ID · {pet.id.slice(0, 8).toUpperCase()}
              </Text>
              <Text
                style={[
                  styles.bannerHeadline,
                  pet.status === 'lost' ? styles.bannerTextLight : styles.bannerTextDark,
                ]}>
                {pet.status === 'lost' ? 'LOST DOG — NEEDS HELP' : 'SAFE AT HOME'}
              </Text>
            </View>
          </View>

          {/* LIVE STATUS SEGMENTED TOGGLE */}
          <View style={styles.card}>
            <View style={styles.segmentHeader}>
              <Text style={styles.microLabel}>LIVE STATUS TOGGLE</Text>
              {updatingStatus && <ActivityIndicator size="small" color={Palette.ink} />}
            </View>
            <View style={styles.segmentedRow}>
              <Pressable
                onPress={() => handleSetStatus('safe')}
                disabled={updatingStatus}
                style={[
                  styles.segmentBtn,
                  pet.status === 'safe' ? styles.segmentSafeActive : styles.segmentIdle,
                ]}>
                <ShieldCheck
                  size={15}
                  color={pet.status === 'safe' ? Palette.surface : Palette.ink}
                  strokeWidth={2.2}
                />
                <Text
                  style={[
                    styles.segmentText,
                    pet.status === 'safe' ? styles.segmentTextActive : styles.segmentTextIdle,
                  ]}>
                  Safe
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleSetStatus('lost')}
                disabled={updatingStatus}
                style={[
                  styles.segmentBtn,
                  pet.status === 'lost' ? styles.segmentLostActive : styles.segmentIdle,
                ]}>
                <AlertTriangle
                  size={15}
                  color={pet.status === 'lost' ? Palette.surface : Palette.ink}
                  strokeWidth={2.2}
                />
                <Text
                  style={[
                    styles.segmentText,
                    pet.status === 'lost' ? styles.segmentTextActive : styles.segmentTextIdle,
                  ]}>
                  Lost
                </Text>
              </Pressable>
            </View>
          </View>

          {/* ARCHIVAL DOSSIER CARD */}
          <View style={styles.dossierCard}>
            <PetPhotoFrame photoData={pet.photoData} petName={pet.name}>
              <View style={styles.photoOverlay}>
                <StatusStamp status={pet.status} size="lg" />
              </View>
            </PetPhotoFrame>

            <View style={styles.dossierBody}>
              <View style={styles.nameRow}>
                <View style={styles.flex}>
                  <Text style={styles.petName}>{pet.name}</Text>
                  <Text style={styles.petBreed}>{pet.breed || 'Breed not specified'}</Text>
                </View>
                {pet.ageSize.length > 0 && (
                  <View style={styles.agePill}>
                    <Text style={styles.agePillText}>{pet.ageSize}</Text>
                  </View>
                )}
              </View>

              <View style={styles.recessedBox}>
                <Text style={styles.microLabel}>COLOR &amp; DISTINCTIVE MARKINGS</Text>
                <Text style={styles.detailCopy}>
                  {pet.colorMarkings || 'No markings recorded.'}
                </Text>
              </View>

              {pet.notes.length > 0 && (
                <View style={styles.notesCallout}>
                  <View style={styles.notesTitleRow}>
                    <FileText size={14} color={Palette.ink} strokeWidth={2.2} />
                    <Text style={styles.notesTitle}>CARE, MEDICAL &amp; HANDLING NOTES</Text>
                  </View>
                  <Text style={styles.detailCopy}>{pet.notes}</Text>
                </View>
              )}
            </View>
          </View>

          {/* OWNER & PRIVACY CARD */}
          <View style={styles.card}>
            <Text style={styles.microLabel}>OWNER CONTACT ON QR TAG</Text>
            <View style={styles.ownerDetailRow}>
              <View style={styles.flex}>
                <Text style={styles.ownerName}>{pet.ownerName}</Text>
                <View style={styles.phoneRow}>
                  <Phone size={13} color={Palette.inkMuted} strokeWidth={2} />
                  <Text style={styles.ownerPhone}>{pet.ownerPhone}</Text>
                </View>
              </View>
            </View>

            <View style={styles.privacyNotice}>
              <Lock size={14} color={Palette.ink} strokeWidth={2.2} />
              <Text style={styles.privacyNoticeText}>
                {pet.hidePhoneWhenSafe
                  ? 'Privacy Shield ON: phone number is hidden on the web scan page while Safe, and shown immediately if marked Lost.'
                  : 'Privacy Shield OFF: phone number and Call/SMS buttons are shown whenever the QR tag is scanned.'}
              </Text>
            </View>
          </View>

          {/* ACTION BUTTONS */}
          <View style={styles.actionsStack}>
            <Pressable
              onPress={() =>
                router.push({ pathname: '/(tabs)/qr-studio', params: { petId: pet.id } })
              }
              style={({ pressed }) => [styles.darkBtn, pressed && styles.pressed]}>
              <QrCode size={17} color={Palette.goldOnDark} strokeWidth={2.2} />
              <Text style={styles.darkBtnText}>Open Printable Collar QR Tag</Text>
            </Pressable>

            <Pressable
              onPress={() => router.push({ pathname: '/pet-form', params: { id: pet.id } })}
              style={({ pressed }) => [styles.ivoryBtn, pressed && styles.pressed]}>
              <Edit3 size={16} color={Palette.ink} strokeWidth={2.2} />
              <Text style={styles.ivoryBtnText}>Edit Dog Profile</Text>
            </Pressable>

            <Pressable
              onPress={() => setConfirmDeleteOpen(true)}
              style={({ pressed }) => [styles.deleteBtn, pressed && styles.pressed]}>
              <Trash2 size={16} color={Palette.lost} strokeWidth={2.2} />
              <Text style={styles.deleteBtnText}>Delete Profile</Text>
            </Pressable>
          </View>
        </ScrollView>
      )}

      <ConfirmDialog
        visible={confirmDeleteOpen}
        title={`Delete ${pet?.name ?? 'Dog'}?`}
        message="This permanently deletes the dog's Firestore record and immediately deactivates any printed collar QR tags linked to this ID."
        confirmLabel="Delete Forever"
        loading={deleting}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
      />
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
  iconHeaderBtn: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 38,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FontFamilies.editorialBold,
    fontSize: 18,
    color: Palette.ink,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 32,
    gap: 14,
  },
  missingWrap: {
    padding: 14,
  },
  missingTitle: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 20,
    color: Palette.ink,
  },
  missingCopy: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 13,
    color: Palette.inkMuted,
  },
  statusBanner: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.ink,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusBannerLost: {
    backgroundColor: Palette.lost,
  },
  statusBannerSafe: {
    backgroundColor: Palette.recessed,
  },
  statusIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusIconLost: {
    backgroundColor: Palette.surface,
  },
  statusIconSafe: {
    backgroundColor: Palette.brass,
  },
  bannerEyebrow: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  bannerHeadline: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 19,
    marginTop: 2,
  },
  bannerTextLight: {
    color: Palette.surface,
  },
  bannerTextDark: {
    color: Palette.ink,
  },
  bannerTextMuted: {
    color: Palette.inkMuted,
  },
  card: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 14,
    gap: 10,
  },
  segmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  microLabel: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 0.8,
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
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segmentSafeActive: {
    backgroundColor: Palette.brass,
    borderColor: Palette.ink,
  },
  segmentLostActive: {
    backgroundColor: Palette.lost,
    borderColor: Palette.ink,
  },
  segmentIdle: {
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
  segmentTextIdle: {
    color: Palette.ink,
  },
  dossierCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    overflow: 'hidden',
  },
  photoOverlay: {
    position: 'absolute',
    bottom: 12,
    left: 12,
  },
  dossierBody: {
    padding: 14,
    gap: 12,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  petName: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 26,
    color: Palette.ink,
    lineHeight: 30,
  },
  petBreed: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 14,
    color: Palette.inkMuted,
    marginTop: 2,
  },
  agePill: {
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.stamp,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  agePillText: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 11,
    color: Palette.ink,
  },
  recessedBox: {
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 12,
    gap: 4,
  },
  detailCopy: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    color: Palette.ink,
  },
  notesCallout: {
    backgroundColor: Palette.warningBg,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderLeftWidth: 4,
    borderLeftColor: Palette.brass,
    borderRadius: Radii.md,
    padding: 12,
    gap: 6,
  },
  notesTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  notesTitle: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: Palette.ink,
  },
  ownerDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ownerName: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 20,
    color: Palette.ink,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  ownerPhone: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 13,
    color: Palette.ink,
  },
  privacyNotice: {
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 11,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  privacyNoticeText: {
    flex: 1,
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12,
    lineHeight: 18,
    color: Palette.inkMuted,
  },
  actionsStack: {
    gap: 10,
  },
  darkBtn: {
    minHeight: 48,
    backgroundColor: Palette.ink,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  darkBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 14,
    color: Palette.goldOnDark,
  },
  ivoryBtn: {
    minHeight: 46,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ivoryBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 14,
    color: Palette.ink,
  },
  deleteBtn: {
    minHeight: 46,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.lost,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  deleteBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 14,
    color: Palette.lost,
  },
  pressed: {
    opacity: 0.8,
  },
});
