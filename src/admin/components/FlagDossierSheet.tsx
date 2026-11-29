import { Flag } from 'lucide-react-native';
import React, { useState } from 'react';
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
import { FontFamilies, Palette, Radii, TouchTargetMin } from '@/constants/theme';
import { usePets } from '@/context/PetsContext';
import { updatePetFlag } from '@/lib/petsService';
import type { PetRecord } from '@/types/pet';

const FLAG_PRESETS = [
  'Duplicate intake report',
  'Unverified guardian contact details',
  'Incomplete identifying marks / photo mismatch',
] as const;

function FlagFormBody({
  pet,
  onDone,
}: {
  pet: PetRecord;
  onDone: () => void;
}) {
  const { appendAudit } = useAdmin();
  const { showToast } = usePets();
  const [reason, setReason] = useState(pet.flagReason || FLAG_PRESETS[0]);
  const [submitting, setSubmitting] = useState(false);

  const handleApply = async () => {
    const trimmed = reason.trim();
    if (!trimmed) {
      showToast('Reason Required', 'Enter or select a moderation reason before flagging.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await updatePetFlag(pet.id, true, trimmed);
      appendAudit(
        'MODERATION',
        `Flagged ${pet.name} (${pet.id.slice(0, 8).toUpperCase()}): ${trimmed}`
      );
      showToast('Dossier Flagged', `${pet.name} has been queued for moderation review.`);
      onDone();
    } catch (err) {
      showToast(
        'Flag Failed',
        err instanceof Error ? err.message : 'Unable to apply moderation flag.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.body}>
      <Text style={styles.introText}>
        Select a standard moderation preset or write a custom review note for{' '}
        <Text style={styles.bold}>{pet.name}</Text>.
      </Text>

      <View style={styles.presetList}>
        {FLAG_PRESETS.map((preset) => {
          const active = reason.trim() === preset;
          return (
            <Pressable
              key={preset}
              onPress={() => setReason(preset)}
              style={[styles.presetChip, active ? styles.presetActive : styles.presetIdle]}>
              <Text style={[styles.presetText, active ? styles.presetTextActive : styles.presetTextIdle]}>
                {preset}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>MODERATION NOTE</Text>
        <TextInput
          value={reason}
          onChangeText={setReason}
          placeholder="Describe why this dossier requires review..."
          placeholderTextColor={Palette.inkMuted}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
          style={styles.textarea}
        />
      </View>

      <Pressable
        onPress={handleApply}
        disabled={submitting}
        style={({ pressed }) => [styles.submitBtn, pressed && styles.pressed]}>
        {submitting ? (
          <ActivityIndicator size="small" color={Palette.surface} />
        ) : (
          <>
            <Flag size={15} color={Palette.surface} strokeWidth={2.2} />
            <Text style={styles.submitText}>Apply Moderation Flag</Text>
          </>
        )}
      </Pressable>
    </View>
  );
}

export function FlagDossierSheet() {
  const { flaggingPet, closeFlagPet } = useAdmin();

  if (!flaggingPet) {
    return null;
  }

  return (
    <AdminBottomSheet
      visible={Boolean(flaggingPet)}
      onClose={closeFlagPet}
      eyebrow={`MODERATION QUEUE · ${flaggingPet.id.slice(0, 10).toUpperCase()}`}
      title={`Flag ${flaggingPet.name}`}>
      <FlagFormBody key={flaggingPet.id} pet={flaggingPet} onDone={closeFlagPet} />
    </AdminBottomSheet>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 14,
  },
  introText: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: Palette.inkMuted,
  },
  bold: {
    fontFamily: FontFamilies.sansBold,
    color: Palette.ink,
  },
  presetList: {
    gap: 8,
  },
  presetChip: {
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  presetIdle: {
    backgroundColor: Palette.canvas,
    borderColor: Palette.border,
  },
  presetActive: {
    backgroundColor: Palette.ink,
    borderColor: Palette.ink,
  },
  presetText: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 12.5,
  },
  presetTextIdle: {
    color: Palette.ink,
  },
  presetTextActive: {
    color: Palette.goldOnDark,
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 10,
    letterSpacing: 1,
    color: Palette.inkMuted,
  },
  textarea: {
    minHeight: 86,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: FontFamilies.sansRegular,
    fontSize: 13.5,
    color: Palette.ink,
  },
  submitBtn: {
    minHeight: TouchTargetMin,
    borderRadius: Radii.md,
    backgroundColor: Palette.lost,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 13.5,
    color: Palette.surface,
  },
  pressed: {
    opacity: 0.78,
  },
});
