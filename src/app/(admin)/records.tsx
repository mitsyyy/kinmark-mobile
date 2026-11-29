import * as Clipboard from 'expo-clipboard';
import {
  AlertTriangle,
  Copy,
  Eye,
  Flag,
  Mail,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAdmin, type RecordsFilter } from '@/admin/AdminContext';
import { AdminHeader } from '@/admin/components/AdminHeader';
import { AdminRecordsSkeleton } from '@/admin/components/AdminSkeletons';
import { DossierStatusStamp } from '@/admin/components/AdminStamps';
import { PetPhotoFrame } from '@/components/kinmark/PetPhotoFrame';
import { ToastBanner } from '@/components/kinmark/ToastBanner';
import { FontFamilies, MaxContentWidth, Palette, Radii, TouchTargetMin } from '@/constants/theme';
import { usePets } from '@/context/PetsContext';
import { deletePet, updatePetFlag, updatePetStatus } from '@/lib/petsService';
import type { PetRecord } from '@/types/pet';

const FILTERS: RecordsFilter[] = ['All', 'Flagged', 'Lost', 'Safe'];

export default function AdminRecordsScreen() {
  const { pets, loading: petsLoading, showToast } = usePets();
  const {
    recordsFilter,
    setRecordsFilter,
    openInspectPet,
    openFlagPet,
    appendAudit,
  } = useAdmin();

  const [queryText, setQueryText] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredPets = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return pets.filter((pet) => {
      if (recordsFilter === 'Flagged' && !pet.flagged) return false;
      if (recordsFilter === 'Lost' && pet.status !== 'lost') return false;
      if (recordsFilter === 'Safe' && pet.status !== 'safe') return false;

      if (!q) return true;
      const haystack = [
        pet.id,
        pet.name,
        pet.breed,
        pet.ownerName,
        pet.ownerEmail,
        pet.ownerPhone,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [pets, recordsFilter, queryText]);

  const handleCopyEmail = async (email: string) => {
    if (!email) return;
    await Clipboard.setStringAsync(email);
    showToast('Email Copied', email);
  };

  const handleToggleStatus = async (pet: PetRecord) => {
    const nextStatus = pet.status === 'lost' ? 'safe' : 'lost';
    setBusyId(pet.id);
    try {
      await updatePetStatus(pet.id, nextStatus);
      appendAudit(
        'STATUS',
        `Marked ${pet.name} (${pet.id.slice(0, 8).toUpperCase()}) as ${nextStatus.toUpperCase()}.`
      );
      showToast('Status Updated', `${pet.name} is now ${nextStatus.toUpperCase()}.`);
    } catch (err) {
      showToast(
        'Update Failed',
        err instanceof Error ? err.message : 'Unable to update pet status.',
        'error'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleClearFlag = async (pet: PetRecord) => {
    setBusyId(pet.id);
    try {
      await updatePetFlag(pet.id, false, '');
      appendAudit('MODERATION', `Cleared flag on ${pet.name} (${pet.id.slice(0, 8).toUpperCase()}).`);
      showToast('Flag Cleared', `${pet.name} returned to normal standing.`);
    } catch (err) {
      showToast(
        'Update Failed',
        err instanceof Error ? err.message : 'Unable to clear flag.',
        'error'
      );
    } finally {
      setBusyId(null);
    }
  };

  const performDelete = async (pet: PetRecord) => {
    setBusyId(pet.id);
    try {
      await deletePet(pet.id);
      appendAudit('DELETE', `Removed pet dossier ${pet.name} (${pet.id.slice(0, 8).toUpperCase()}).`);
      showToast('Dossier Removed', `${pet.name} has been deleted from Firestore.`);
    } catch (err) {
      showToast(
        'Delete Failed',
        err instanceof Error ? err.message : 'Unable to remove this dossier.',
        'error'
      );
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = (pet: PetRecord) => {
    const message = `Permanently remove ${pet.name} (${pet.id.slice(0, 8).toUpperCase()}) from Firestore?`;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(message)) {
        void performDelete(pet);
      }
      return;
    }

    Alert.alert('Remove Pet Dossier', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => void performDelete(pet) },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AdminHeader />
      <ToastBanner />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <View style={styles.container}>
          {petsLoading ? (
            <AdminRecordsSkeleton />
          ) : (
            <>
              <View>
                <Text style={styles.eyebrow}>REGISTRY MODERATION</Text>
                <Text style={styles.pageTitle}>Pet Dossier Records ({filteredPets.length})</Text>
              </View>

              {/* Search Input */}
              <View style={styles.searchWrap}>
                <Search size={16} color={Palette.inkMuted} strokeWidth={2} />
                <TextInput
                  value={queryText}
                  onChangeText={setQueryText}
                  placeholder="Search ID, pet, owner name or email..."
                  placeholderTextColor={Palette.inkMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={styles.searchInput}
                />
                {queryText.length > 0 && (
                  <Pressable onPress={() => setQueryText('')} hitSlop={8}>
                    <X size={15} color={Palette.inkMuted} strokeWidth={2.2} />
                  </Pressable>
                )}
              </View>

              {/* Filter Pills */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.pillRow}>
                {FILTERS.map((filter) => {
                  const active = recordsFilter === filter;
                  return (
                    <Pressable
                      key={filter}
                      onPress={() => setRecordsFilter(filter)}
                      style={[styles.filterPill, active ? styles.filterActive : styles.filterIdle]}>
                      <Text
                        style={[
                          styles.filterText,
                          active ? styles.filterTextActive : styles.filterTextIdle,
                        ]}>
                        {filter}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* Dossier Cards */}
              {filteredPets.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyTitle}>No Matching Dossiers</Text>
                  <Text style={styles.emptySub}>
                    Try clearing the search query or switching to the All filter.
                  </Text>
                </View>
              ) : (
                filteredPets.map((pet) => {
                  const shortId = pet.id.slice(0, 8).toUpperCase();
                  const isBusy = busyId === pet.id;
                  return (
                    <View key={pet.id} style={styles.card}>
                      <PetPhotoFrame photoData={pet.photoData} petName={pet.name} showCropMarks>
                        <View style={styles.stampTopLeft}>
                          <DossierStatusStamp status={pet.status} />
                        </View>
                        <View style={styles.idTopRight}>
                          <Text style={styles.idBadgeText}>{shortId}</Text>
                        </View>
                      </PetPhotoFrame>

                      <View style={styles.cardBody}>
                        <View style={styles.cardHeaderRow}>
                          <View style={styles.flex1}>
                            <Text style={styles.petName}>{pet.name}</Text>
                            <Text style={styles.petMeta} numberOfLines={1}>
                              {pet.breed || 'Unspecified Breed'}
                              {pet.ageSize ? ` · ${pet.ageSize}` : ''}
                            </Text>
                          </View>
                        </View>

                        {/* Recessed Guardian + Account Email Strip */}
                        <View style={styles.guardianStrip}>
                          <Text style={styles.guardianLabel}>GUARDIAN & ACCOUNT EMAIL</Text>
                          <Text style={styles.guardianName}>
                            {pet.ownerName || 'Unknown Guardian'}
                            {pet.ownerPhone ? ` · ${pet.ownerPhone}` : ''}
                          </Text>
                          {Boolean(pet.ownerEmail) && (
                            <View style={styles.emailLine}>
                              <Mail size={12} color={Palette.inkMuted} strokeWidth={2} />
                              <Text style={styles.emailText} numberOfLines={1}>
                                {pet.ownerEmail}
                              </Text>
                              <Pressable
                                onPress={() => handleCopyEmail(pet.ownerEmail)}
                                style={({ pressed }) => [
                                  styles.copyChip,
                                  pressed && styles.pressed,
                                ]}>
                                <Copy size={11} color={Palette.ink} strokeWidth={2.2} />
                                <Text style={styles.copyChipText}>Copy</Text>
                              </Pressable>
                            </View>
                          )}
                        </View>

                        {/* Carmine Flagged Banner */}
                        {pet.flagged && (
                          <View style={styles.flagBanner}>
                            <Flag size={13} color={Palette.lost} strokeWidth={2.3} />
                            <Text style={styles.flagBannerText}>
                              <Text style={styles.flagBannerBold}>FLAGGED: </Text>
                              {pet.flagReason || 'Requires administrator review.'}
                            </Text>
                          </View>
                        )}

                        {/* Action Grid */}
                        <View style={styles.actionGrid}>
                          <Pressable
                            onPress={() => openInspectPet(pet.id)}
                            disabled={isBusy}
                            style={({ pressed }) => [
                              styles.btnBase,
                              styles.btnDark,
                              pressed && styles.pressed,
                            ]}>
                            <Eye size={13} color={Palette.goldOnDark} strokeWidth={2.2} />
                            <Text style={styles.btnDarkText}>Inspect Dossier</Text>
                          </Pressable>

                          {pet.flagged ? (
                            <Pressable
                              onPress={() => handleClearFlag(pet)}
                              disabled={isBusy}
                              style={({ pressed }) => [
                                styles.btnBase,
                                styles.btnOutline,
                                pressed && styles.pressed,
                              ]}>
                              <Flag size={13} color={Palette.ink} strokeWidth={2.1} />
                              <Text style={styles.btnOutlineText}>Clear Flag</Text>
                            </Pressable>
                          ) : (
                            <Pressable
                              onPress={() => openFlagPet(pet.id)}
                              disabled={isBusy}
                              style={({ pressed }) => [
                                styles.btnBase,
                                styles.btnFlagOutline,
                                pressed && styles.pressed,
                              ]}>
                              <Flag size={13} color={Palette.lost} strokeWidth={2.1} />
                              <Text style={styles.btnFlagText}>Flag</Text>
                            </Pressable>
                          )}

                          <Pressable
                            onPress={() => handleToggleStatus(pet)}
                            disabled={isBusy}
                            style={({ pressed }) => [
                              styles.btnBase,
                              styles.btnOutline,
                              pressed && styles.pressed,
                            ]}>
                            {pet.status === 'lost' ? (
                              <ShieldCheck size={13} color={Palette.ink} strokeWidth={2.1} />
                            ) : (
                              <AlertTriangle size={13} color={Palette.lost} strokeWidth={2.1} />
                            )}
                            <Text style={styles.btnOutlineText}>
                              {pet.status === 'lost' ? 'Mark Safe' : 'Mark Lost'}
                            </Text>
                          </Pressable>

                          <Pressable
                            onPress={() => confirmDelete(pet)}
                            disabled={isBusy}
                            style={({ pressed }) => [
                              styles.btnBase,
                              styles.btnDangerOutline,
                              pressed && styles.pressed,
                            ]}>
                            <Trash2 size={13} color={Palette.lost} strokeWidth={2.1} />
                            <Text style={styles.btnFlagText}>Remove</Text>
                          </Pressable>
                        </View>
                      </View>
                    </View>
                  );
                })
              )}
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
    paddingBottom: 28,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: 12,
  },
  flex1: { flex: 1 },
  pressed: { opacity: 0.76 },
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
  searchWrap: {
    minHeight: TouchTargetMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamilies.sansRegular,
    fontSize: 13.5,
    color: Palette.ink,
    paddingVertical: 10,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  filterIdle: {
    backgroundColor: Palette.surface,
    borderColor: Palette.border,
  },
  filterActive: {
    backgroundColor: Palette.ink,
    borderColor: Palette.ink,
  },
  filterText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 12,
  },
  filterTextIdle: {
    color: Palette.inkMuted,
  },
  filterTextActive: {
    color: Palette.goldOnDark,
  },
  emptyCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 24,
    alignItems: 'center',
    gap: 4,
  },
  emptyTitle: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 17,
    color: Palette.ink,
  },
  emptySub: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12.5,
    color: Palette.inkMuted,
    textAlign: 'center',
  },
  card: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    overflow: 'hidden',
  },
  stampTopLeft: {
    position: 'absolute',
    top: 12,
    left: 12,
  },
  idTopRight: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(30, 27, 24, 0.84)',
    borderRadius: Radii.stamp,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  idBadgeText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 0.7,
    color: Palette.surface,
  },
  cardBody: {
    padding: 14,
    gap: 10,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  petName: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 20,
    color: Palette.ink,
  },
  petMeta: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12.5,
    color: Palette.inkMuted,
    marginTop: 2,
  },
  guardianStrip: {
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 10,
    gap: 4,
  },
  guardianLabel: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 9.5,
    letterSpacing: 0.9,
    color: Palette.inkMuted,
  },
  guardianName: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 12.5,
    color: Palette.ink,
  },
  emailLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  emailText: {
    flex: 1,
    fontFamily: FontFamilies.monoRegular,
    fontSize: 11,
    color: Palette.ink,
  },
  copyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  copyChipText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 10.5,
    color: Palette.ink,
  },
  flagBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    backgroundColor: '#FCEEEF',
    borderWidth: 1,
    borderColor: Palette.lost,
    borderRadius: Radii.md,
    padding: 9,
  },
  flagBannerText: {
    flex: 1,
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: Palette.ink,
  },
  flagBannerBold: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10.5,
    color: Palette.lost,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  btnBase: {
    width: '48.5%',
    flexGrow: 1,
    minHeight: 38,
    borderRadius: Radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  btnDark: {
    backgroundColor: Palette.ink,
    borderColor: Palette.ink,
  },
  btnDarkText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 12,
    color: Palette.goldOnDark,
  },
  btnOutline: {
    backgroundColor: Palette.canvas,
    borderColor: Palette.ink,
  },
  btnOutlineText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 12,
    color: Palette.ink,
  },
  btnFlagOutline: {
    backgroundColor: '#FCEEEF',
    borderColor: Palette.lost,
  },
  btnDangerOutline: {
    backgroundColor: Palette.surface,
    borderColor: Palette.lost,
  },
  btnFlagText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 12,
    color: Palette.lost,
  },
});
