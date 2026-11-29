import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import {
  AlertTriangle,
  Copy,
  Flag,
  Mail,
  Pencil,
  Phone,
  Share2,
  ShieldCheck,
  Trash2,
} from 'lucide-react-native';
import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { useAdmin } from '@/admin/AdminContext';
import { AdminBottomSheet } from '@/admin/components/AdminBottomSheet';
import { DossierStatusStamp } from '@/admin/components/AdminStamps';
import { PetPhotoFrame } from '@/components/kinmark/PetPhotoFrame';
import { FontFamilies, Palette, Radii, TouchTargetMin } from '@/constants/theme';
import { usePets } from '@/context/PetsContext';
import { buildPetTagUrl } from '@/lib/firebase';
import { deletePet, updatePetFlag, updatePetStatus } from '@/lib/petsService';
import { shareQrTagPng, type QrSvgRef } from '@/lib/qrExport';
import type { PetStatus } from '@/types/pet';

export function InspectDossierSheet() {
  const { inspectPet, closeInspectPet, openFlagPet, appendAudit } = useAdmin();
  const { showToast } = usePets();

  const [busyAction, setBusyAction] = useState<'status' | 'flag' | 'delete' | 'share' | null>(null);
  const qrRef = useRef<QrSvgRef | null>(null);

  const tagUrl = useMemo(() => (inspectPet ? buildPetTagUrl(inspectPet.id) : ''), [inspectPet]);

  if (!inspectPet) {
    return null;
  }

  const shortId = inspectPet.id.slice(0, 10).toUpperCase();

  const handleCopyUrl = async () => {
    if (!tagUrl) return;
    await Clipboard.setStringAsync(tagUrl);
    showToast('Tag URL Copied', tagUrl);
  };

  const handleCopyEmail = async () => {
    if (!inspectPet.ownerEmail) return;
    await Clipboard.setStringAsync(inspectPet.ownerEmail);
    showToast('Email Copied', inspectPet.ownerEmail);
  };

  const handleShareQr = async () => {
    setBusyAction('share');
    const result = await shareQrTagPng(qrRef.current, inspectPet.name, inspectPet.id);
    setBusyAction(null);
    if (result.ok) {
      showToast('QR Tag Exported', result.message);
    } else {
      showToast('Export Failed', result.message, 'error');
    }
  };

  const handleSetStatus = async (nextStatus: PetStatus) => {
    if (inspectPet.status === nextStatus) return;
    setBusyAction('status');
    try {
      await updatePetStatus(inspectPet.id, nextStatus);
      appendAudit(
        'STATUS',
        `Set ${inspectPet.name} (${shortId}) status to ${nextStatus.toUpperCase()}.`
      );
      showToast('Status Updated', `${inspectPet.name} is now marked ${nextStatus.toUpperCase()}.`);
    } catch (err) {
      showToast(
        'Update Failed',
        err instanceof Error ? err.message : 'Unable to update pet status.',
        'error'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleClearFlag = async () => {
    setBusyAction('flag');
    try {
      await updatePetFlag(inspectPet.id, false, '');
      appendAudit('MODERATION', `Cleared moderation flag on ${inspectPet.name} (${shortId}).`);
      showToast('Flag Cleared', `${inspectPet.name} returned to normal standing.`);
    } catch (err) {
      showToast(
        'Update Failed',
        err instanceof Error ? err.message : 'Unable to clear moderation flag.',
        'error'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleEditDossier = () => {
    const petId = inspectPet.id;
    closeInspectPet();
    router.push({ pathname: '/pet-form', params: { id: petId } });
  };

  const performDelete = async () => {
    setBusyAction('delete');
    try {
      const petName = inspectPet.name;
      await deletePet(inspectPet.id);
      appendAudit('DELETE', `Purged pet dossier ${petName} (${shortId}) from Firestore.`);
      showToast('Record Purged', `${petName} has been permanently removed.`);
      closeInspectPet();
    } catch (err) {
      showToast(
        'Delete Failed',
        err instanceof Error ? err.message : 'Unable to purge this dossier.',
        'error'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const confirmDelete = () => {
    const message = `Permanently delete ${inspectPet.name} (${shortId}) from Cloud Firestore? This cannot be undone.`;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(message)) {
        void performDelete();
      }
      return;
    }

    Alert.alert('Purge Dossier Record', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Purge Record', style: 'destructive', onPress: () => void performDelete() },
    ]);
  };

  return (
    <AdminBottomSheet
      visible={Boolean(inspectPet)}
      onClose={closeInspectPet}
      eyebrow={`DOSSIER INSPECTION · ${shortId}`}
      title={inspectPet.name}>
      <View style={styles.photoCard}>
        <PetPhotoFrame photoData={inspectPet.photoData} petName={inspectPet.name} showCropMarks>
          <View style={styles.stampOverlay}>
            <DossierStatusStamp status={inspectPet.status} />
          </View>
        </PetPhotoFrame>
      </View>

      {inspectPet.flagged && (
        <View style={styles.flagBanner}>
          <Flag size={14} color={Palette.lost} strokeWidth={2.2} />
          <View style={styles.flex1}>
            <Text style={styles.flagBannerTitle}>FLAGGED FOR MODERATION</Text>
            <Text style={styles.flagBannerReason}>
              {inspectPet.flagReason || 'Requires manual administrator review.'}
            </Text>
          </View>
        </View>
      )}

      {/* Recessed QR Preview Box */}
      <View style={styles.qrSection}>
        <View style={styles.qrWhiteFrame}>
          <QRCode
            value={tagUrl || 'https://kinmark.app'}
            size={112}
            backgroundColor={Palette.qrBg}
            color={Palette.qrFg}
            quietZone={6}
            ecl="M"
            getRef={(ref) => {
              qrRef.current = ref;
            }}
          />
        </View>
        <View style={styles.qrMeta}>
          <Text style={styles.sectionEyebrow}>LIVE PUBLIC TAG URL</Text>
          <Text style={styles.urlText} numberOfLines={2}>
            {tagUrl}
          </Text>
          <View style={styles.qrButtons}>
            <Pressable
              onPress={handleCopyUrl}
              style={({ pressed }) => [styles.smallOutlineBtn, pressed && styles.pressed]}>
              <Copy size={13} color={Palette.ink} strokeWidth={2.1} />
              <Text style={styles.smallOutlineText}>Copy URL</Text>
            </Pressable>
            <Pressable
              onPress={handleShareQr}
              disabled={busyAction === 'share'}
              style={({ pressed }) => [styles.smallDarkBtn, pressed && styles.pressed]}>
              {busyAction === 'share' ? (
                <ActivityIndicator size="small" color={Palette.surface} />
              ) : (
                <>
                  <Share2 size={13} color={Palette.goldOnDark} strokeWidth={2.1} />
                  <Text style={styles.smallDarkText}>Share QR</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </View>

      {/* Dossier Details */}
      <View style={styles.detailCard}>
        <Text style={styles.sectionEyebrow}>IDENTIFICATION & GUARDIAN</Text>
        <View style={styles.detailGrid}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Breed</Text>
            <Text style={styles.detailValue}>{inspectPet.breed || 'Not specified'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Age & Size</Text>
            <Text style={styles.detailValue}>{inspectPet.ageSize || 'Not specified'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Markings</Text>
            <Text style={styles.detailValue}>{inspectPet.colorMarkings || 'None recorded'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Notes</Text>
            <Text style={styles.detailValue}>{inspectPet.notes || 'None recorded'}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.guardianStrip}>
          <View style={styles.guardianLine}>
            <Text style={styles.guardianName}>{inspectPet.ownerName || 'Unknown Guardian'}</Text>
            <View style={styles.phoneChip}>
              <Phone size={12} color={Palette.inkMuted} strokeWidth={2} />
              <Text style={styles.phoneText}>{inspectPet.ownerPhone || 'No phone'}</Text>
            </View>
          </View>
          {Boolean(inspectPet.ownerEmail) && (
            <View style={styles.emailRow}>
              <Mail size={12} color={Palette.inkMuted} strokeWidth={2} />
              <Text style={styles.emailText} numberOfLines={1}>
                {inspectPet.ownerEmail}
              </Text>
              <Pressable onPress={handleCopyEmail} style={styles.copyInlineBtn}>
                <Copy size={11} color={Palette.ink} strokeWidth={2.1} />
                <Text style={styles.copyInlineText}>Copy</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>

      {/* Admin Status Override */}
      <View style={styles.overrideCard}>
        <Text style={styles.sectionEyebrow}>ADMIN STATUS OVERRIDE</Text>
        <View style={styles.overrideRow}>
          <Pressable
            onPress={() => handleSetStatus('lost')}
            disabled={busyAction !== null}
            style={[
              styles.overrideBtn,
              inspectPet.status === 'lost' ? styles.overrideLostActive : styles.overrideIdle,
            ]}>
            <AlertTriangle
              size={14}
              color={inspectPet.status === 'lost' ? Palette.surface : Palette.lost}
              strokeWidth={2.2}
            />
            <Text
              style={[
                styles.overrideText,
                inspectPet.status === 'lost' ? styles.overrideTextLight : styles.overrideTextLost,
              ]}>
              Mark Lost
            </Text>
          </Pressable>
          <Pressable
            onPress={() => handleSetStatus('safe')}
            disabled={busyAction !== null}
            style={[
              styles.overrideBtn,
              inspectPet.status === 'safe' ? styles.overrideSafeActive : styles.overrideIdle,
            ]}>
            <ShieldCheck
              size={14}
              color={inspectPet.status === 'safe' ? Palette.goldOnDark : Palette.ink}
              strokeWidth={2.2}
            />
            <Text
              style={[
                styles.overrideText,
                inspectPet.status === 'safe' ? styles.overrideTextGold : styles.overrideTextDark,
              ]}>
              Mark Safe
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Action Footer */}
      <View style={styles.footerActions}>
        <Pressable
          onPress={handleEditDossier}
          style={({ pressed }) => [styles.actionBtn, styles.editBtn, pressed && styles.pressed]}>
          <Pencil size={14} color={Palette.ink} strokeWidth={2.1} />
          <Text style={styles.editBtnText}>Edit Dossier</Text>
        </Pressable>

        {inspectPet.flagged ? (
          <Pressable
            onPress={handleClearFlag}
            disabled={busyAction !== null}
            style={({ pressed }) => [styles.actionBtn, styles.editBtn, pressed && styles.pressed]}>
            <Flag size={14} color={Palette.ink} strokeWidth={2.1} />
            <Text style={styles.editBtnText}>Clear Flag</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => {
              const id = inspectPet.id;
              closeInspectPet();
              openFlagPet(id);
            }}
            disabled={busyAction !== null}
            style={({ pressed }) => [styles.actionBtn, styles.flagBtn, pressed && styles.pressed]}>
            <Flag size={14} color={Palette.lost} strokeWidth={2.1} />
            <Text style={styles.flagBtnText}>Flag Dossier</Text>
          </Pressable>
        )}
      </View>

      <Pressable
        onPress={confirmDelete}
        disabled={busyAction !== null}
        style={({ pressed }) => [styles.purgeBtn, pressed && styles.pressed]}>
        {busyAction === 'delete' ? (
          <ActivityIndicator size="small" color={Palette.surface} />
        ) : (
          <>
            <Trash2 size={15} color={Palette.surface} strokeWidth={2.2} />
            <Text style={styles.purgeBtnText}>Purge Record Permanently</Text>
          </>
        )}
      </Pressable>
    </AdminBottomSheet>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  pressed: { opacity: 0.78 },
  photoCard: {
    borderRadius: Radii.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Palette.border,
  },
  stampOverlay: {
    position: 'absolute',
    top: 12,
    left: 12,
  },
  flagBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#FCEEEF',
    borderWidth: 1,
    borderColor: Palette.lost,
    borderRadius: Radii.md,
    padding: 10,
  },
  flagBannerTitle: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 0.9,
    color: Palette.lost,
  },
  flagBannerReason: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 12,
    color: Palette.ink,
    marginTop: 2,
  },
  qrSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 12,
  },
  qrWhiteFrame: {
    backgroundColor: Palette.qrBg,
    borderRadius: Radii.md,
    padding: 6,
    borderWidth: 1,
    borderColor: Palette.ink,
  },
  qrMeta: {
    flex: 1,
    gap: 6,
  },
  sectionEyebrow: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 10,
    letterSpacing: 1,
    color: Palette.inkMuted,
  },
  urlText: {
    fontFamily: FontFamilies.monoRegular,
    fontSize: 11,
    color: Palette.ink,
  },
  qrButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  smallOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radii.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.ink,
  },
  smallOutlineText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 11,
    color: Palette.ink,
  },
  smallDarkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radii.md,
    backgroundColor: Palette.ink,
  },
  smallDarkText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 11,
    color: Palette.goldOnDark,
  },
  detailCard: {
    backgroundColor: Palette.canvas,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 12,
    gap: 10,
  },
  detailGrid: {
    gap: 8,
  },
  detailRow: {
    gap: 2,
  },
  detailLabel: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 10,
    color: Palette.inkMuted,
    textTransform: 'uppercase',
  },
  detailValue: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 13,
    color: Palette.ink,
  },
  divider: {
    height: 1,
    backgroundColor: Palette.border,
  },
  guardianStrip: {
    gap: 6,
  },
  guardianLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  guardianName: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 13,
    color: Palette.ink,
    flex: 1,
  },
  phoneChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  phoneText: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 11,
    color: Palette.ink,
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Palette.recessed,
    borderRadius: Radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  emailText: {
    flex: 1,
    fontFamily: FontFamilies.monoRegular,
    fontSize: 11,
    color: Palette.ink,
  },
  copyInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radii.sm,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  copyInlineText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 10,
    color: Palette.ink,
  },
  overrideCard: {
    backgroundColor: Palette.canvas,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 12,
    gap: 8,
  },
  overrideRow: {
    flexDirection: 'row',
    gap: 8,
  },
  overrideBtn: {
    flex: 1,
    minHeight: TouchTargetMin,
    borderRadius: Radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  overrideIdle: {
    backgroundColor: Palette.surface,
    borderColor: Palette.border,
  },
  overrideLostActive: {
    backgroundColor: Palette.lost,
    borderColor: Palette.lost,
  },
  overrideSafeActive: {
    backgroundColor: Palette.ink,
    borderColor: Palette.ink,
  },
  overrideText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 13,
  },
  overrideTextLight: { color: Palette.surface },
  overrideTextLost: { color: Palette.lost },
  overrideTextGold: { color: Palette.goldOnDark },
  overrideTextDark: { color: Palette.ink },
  footerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    minHeight: TouchTargetMin,
    borderRadius: Radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  editBtn: {
    backgroundColor: Palette.recessed,
    borderColor: Palette.ink,
  },
  editBtnText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 13,
    color: Palette.ink,
  },
  flagBtn: {
    backgroundColor: '#FCEEEF',
    borderColor: Palette.lost,
  },
  flagBtnText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 13,
    color: Palette.lost,
  },
  purgeBtn: {
    minHeight: TouchTargetMin,
    borderRadius: Radii.md,
    backgroundColor: Palette.lost,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  purgeBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 13,
    color: Palette.surface,
  },
});
