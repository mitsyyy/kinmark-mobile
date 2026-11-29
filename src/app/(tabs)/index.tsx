import { router } from 'expo-router';
import {
  AlertTriangle,
  FileText,
  Lock,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Tag,
  X,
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

import { AdminDashboardScreen } from '@/components/kinmark/AdminDashboardScreen';
import { FirebaseSetupCard } from '@/components/kinmark/FirebaseSetupCard';
import { PetPhotoFrame } from '@/components/kinmark/PetPhotoFrame';
import { ProfileAvatarButton } from '@/components/kinmark/ProfileAvatarButton';
import { LedgerPageSkeleton } from '@/components/kinmark/Skeletons';
import { StatusStamp } from '@/components/kinmark/StatusStamp';
import { ToastBanner } from '@/components/kinmark/ToastBanner';
import { FontFamilies, Palette, Radii, TouchTargetMin } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { usePets } from '@/context/PetsContext';
import { updatePetStatus } from '@/lib/petsService';
import type { PetRecord, PetStatus } from '@/types/pet';

type StatusFilter = 'all' | PetStatus;

/**
 * The Ledger tab resolves to a distinct experience per role. `profile` is only non-null once
 * `users/{uid}` has loaded, so a role is never guessed before it is known.
 */
export default function LedgerRoute() {
  const { profile } = useAuth();
  return profile?.role === 'admin' ? <AdminDashboardScreen /> : <UserLedgerScreen />;
}

function UserLedgerScreen() {
  const { pets, loading, error, isConfigured, missingKeys, showToast, retrySubscription } =
    usePets();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const lost = pets.filter((p) => p.status === 'lost').length;
    const safe = pets.length - lost;
    return { total: pets.length, lost, safe };
  }, [pets]);

  const filteredPets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pets.filter((pet) => {
      if (statusFilter !== 'all' && pet.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = `${pet.id} ${pet.name} ${pet.breed} ${pet.colorMarkings} ${pet.ageSize} ${pet.ownerName} ${pet.notes}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [pets, searchQuery, statusFilter]);

  const handleToggleStatus = async (pet: PetRecord) => {
    const nextStatus: PetStatus = pet.status === 'lost' ? 'safe' : 'lost';
    setTogglingId(pet.id);
    try {
      await updatePetStatus(pet.id, nextStatus);
      showToast(
        nextStatus === 'lost' ? 'Marked LOST' : 'Marked SAFE',
        `${pet.name}’s live status updated in Firestore and on their web QR tag.`
      );
    } catch (err) {
      showToast(
        'Update Failed',
        err instanceof Error ? err.message : 'Could not update status.',
        'error'
      );
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* STICKY EDITORIAL MASTHEAD */}
      <View style={styles.header}>
        <View style={styles.brandGroup}>
          <View style={styles.brandMark}>
            <Tag size={15} color={Palette.surface} strokeWidth={2.2} />
          </View>
          <Text style={styles.brandTitle}>Kinmark</Text>
        </View>

        <ProfileAvatarButton />
      </View>

      <ToastBanner />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        {!isConfigured ? (
          <FirebaseSetupCard missingKeys={missingKeys} />
        ) : loading ? (
          <LedgerPageSkeleton />
        ) : (
          <>
            {/* HERO & LIVE TELEMETRY STRIP */}
            <View style={styles.heroCard}>
              <View style={styles.heroEyebrowRow}>
                <View style={styles.eyebrowPill}>
                  <Text style={styles.eyebrowText}>COLLAR &amp; LEDGER · LIVE FIRESTORE</Text>
                </View>
                <Pressable
                  onPress={() => router.push('/(tabs)/add')}
                  style={({ pressed }) => [styles.addInlineBtn, pressed && styles.pressed]}>
                  <Plus size={14} color={Palette.goldOnDark} strokeWidth={2.5} />
                  <Text style={styles.addInlineText}>Register</Text>
                </Pressable>
              </View>

              <Text style={styles.heroTitle}>Every collar tells a way home.</Text>
              <Text style={styles.heroCopy}>
                Manage dog dossiers, toggle Lost or Safe alerts in real time, and print scannable
                HTTPS QR collar tags.
              </Text>

              <View style={styles.statsRow}>
                <View style={styles.statCell}>
                  <Text style={styles.statLabel}>Lost</Text>
                  <Text style={[styles.statValue, styles.statLost]}>{stats.lost}</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={styles.statLabel}>Safe</Text>
                  <Text style={[styles.statValue, styles.statSafe]}>{stats.safe}</Text>
                </View>
                <View style={styles.statCell}>
                  <Text style={styles.statLabel}>Total</Text>
                  <Text style={styles.statValue}>{stats.total}</Text>
                </View>
              </View>
            </View>

            {/* SEARCH & FILTER CARD */}
            {pets.length > 0 && (
              <View style={styles.filterCard}>
                <View style={styles.searchWrap}>
                  <Search size={16} color={Palette.inkMuted} strokeWidth={2} />
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Search name, breed, markings, owner..."
                    placeholderTextColor={Palette.inkMuted}
                    style={styles.searchInput}
                  />
                  {searchQuery.length > 0 && (
                    <Pressable
                      onPress={() => setSearchQuery('')}
                      hitSlop={8}
                      accessibilityLabel="Clear search">
                      <X size={16} color={Palette.inkMuted} strokeWidth={2} />
                    </Pressable>
                  )}
                </View>

                <View style={styles.filterPillsRow}>
                  {(
                    [
                      { id: 'all', label: `All (${stats.total})` },
                      { id: 'lost', label: `Lost (${stats.lost})` },
                      { id: 'safe', label: `Safe (${stats.safe})` },
                    ] as const
                  ).map((pill) => {
                    const active = statusFilter === pill.id;
                    return (
                      <Pressable
                        key={pill.id}
                        onPress={() => setStatusFilter(pill.id)}
                        style={[
                          styles.filterPill,
                          active
                            ? pill.id === 'lost'
                              ? styles.filterPillLost
                              : pill.id === 'safe'
                                ? styles.filterPillSafe
                                : styles.filterPillAll
                            : styles.filterPillIdle,
                        ]}>
                        <Text
                          style={[
                            styles.filterPillText,
                            active ? styles.filterPillTextActive : styles.filterPillTextIdle,
                          ]}>
                          {pill.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}

            {/* LOADING STATE: handled above with <LedgerPageSkeleton /> */}

            {/* ERROR STATE */}
            {!loading && error && (
              <View style={styles.stateCard}>
                <View style={styles.errorIconBox}>
                  <AlertTriangle size={20} color={Palette.surface} strokeWidth={2.2} />
                </View>
                <Text style={styles.stateTitle}>Firestore Sync Error</Text>
                <Text style={styles.stateCopy}>{error}</Text>
                <Pressable
                  onPress={retrySubscription}
                  style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}>
                  <RefreshCw size={15} color={Palette.surface} strokeWidth={2.2} />
                  <Text style={styles.primaryBtnText}>Retry Connection</Text>
                </Pressable>
              </View>
            )}

            {/* EMPTY LEDGER STATE */}
            {!loading && !error && pets.length === 0 && (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIconBox}>
                  <Tag size={22} color={Palette.goldOnDark} strokeWidth={2} />
                </View>
                <Text style={styles.emptyEyebrow}>YOUR DOG LEDGER</Text>
                <Text style={styles.emptyTitle}>No Dogs Registered Yet</Text>
                <Text style={styles.emptyCopy}>
                  Register your first dog to create a live profile, toggle Lost or Safe alerts, and
                  print a scannable QR collar tag.
                </Text>

                <Pressable
                  onPress={() => router.push('/(tabs)/add')}
                  style={({ pressed }) => [styles.emptyActionBtn, pressed && styles.pressed]}>
                  <Plus size={16} color={Palette.goldOnDark} strokeWidth={2.3} />
                  <Text style={styles.emptyActionBtnText}>Register a Dog</Text>
                </Pressable>
              </View>
            )}

            {/* FILTERED EMPTY STATE */}
            {!loading && !error && pets.length > 0 && filteredPets.length === 0 && (
              <View style={styles.stateCard}>
                <Text style={styles.stateTitle}>No Matching Dogs</Text>
                <Text style={styles.stateCopy}>
                  Clear your search query or switch the status filter to view all registered dogs.
                </Text>
                <Pressable
                  onPress={() => {
                    setSearchQuery('');
                    setStatusFilter('all');
                  }}
                  style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}>
                  <Text style={styles.primaryBtnText}>Reset Filters</Text>
                </Pressable>
              </View>
            )}

            {/* LIVE PET DOSSIER FEED */}
            {!loading &&
              !error &&
              filteredPets.map((pet) => {
                const isLost = pet.status === 'lost';
                const shortCode = pet.id.slice(0, 8).toUpperCase();
                const isToggling = togglingId === pet.id;

                return (
                  <View key={pet.id} style={styles.petCard}>
                    <Pressable
                      onPress={() =>
                        router.push({ pathname: '/pet/[id]', params: { id: pet.id } })
                      }>
                      <PetPhotoFrame photoData={pet.photoData} petName={pet.name}>
                        <View style={styles.photoBadgeRow}>
                          <StatusStamp status={pet.status} />
                          <View style={styles.idStamp}>
                            <Text style={styles.idStampText}>{shortCode}</Text>
                          </View>
                        </View>
                      </PetPhotoFrame>
                    </Pressable>

                    <View style={styles.petBody}>
                      <View style={styles.petTitleRow}>
                        <View style={styles.flex}>
                          <Text style={styles.petName}>{pet.name}</Text>
                          <Text style={styles.petBreed}>
                            {pet.breed || 'Breed not specified'}
                          </Text>
                        </View>
                        {pet.ageSize.length > 0 && (
                          <View style={styles.ageChip}>
                            <Text style={styles.ageChipText}>{pet.ageSize}</Text>
                          </View>
                        )}
                      </View>

                      {pet.colorMarkings.length > 0 && (
                        <View style={styles.recessedBox}>
                          <Text style={styles.microLabel}>COLOR &amp; MARKINGS</Text>
                          <Text style={styles.recessedBody} numberOfLines={2}>
                            {pet.colorMarkings}
                          </Text>
                        </View>
                      )}

                      {pet.notes.length > 0 && (
                        <View style={styles.notesPreview}>
                          <FileText size={13} color={Palette.ink} strokeWidth={2} />
                          <Text style={styles.notesPreviewText} numberOfLines={2}>
                            {pet.notes}
                          </Text>
                        </View>
                      )}

                      <View style={styles.ownerRow}>
                        <Text style={styles.ownerText} numberOfLines={1}>
                          Owner: <Text style={styles.ownerBold}>{pet.ownerName}</Text>
                        </Text>
                        {pet.hidePhoneWhenSafe && (
                          <View style={styles.shieldPill}>
                            <Lock size={10} color={Palette.ink} strokeWidth={2.2} />
                            <Text style={styles.shieldPillText}>SHIELDED SAFE</Text>
                          </View>
                        )}
                      </View>

                      {/* 1-TAP LIVE STATUS TOGGLE */}
                      <Pressable
                        onPress={() => handleToggleStatus(pet)}
                        disabled={isToggling}
                        style={({ pressed }) => [
                          styles.statusToggleBtn,
                          isLost ? styles.statusToggleToSafe : styles.statusToggleToLost,
                          (pressed || isToggling) && styles.pressed,
                        ]}>
                        {isToggling ? (
                          <ActivityIndicator
                            size="small"
                            color={isLost ? Palette.ink : Palette.surface}
                          />
                        ) : isLost ? (
                          <ShieldCheck size={15} color={Palette.ink} strokeWidth={2.2} />
                        ) : (
                          <AlertTriangle size={15} color={Palette.surface} strokeWidth={2.2} />
                        )}
                        <Text
                          style={[
                            styles.statusToggleText,
                            isLost ? styles.statusToggleTextSafe : styles.statusToggleTextLost,
                          ]}>
                          {isToggling
                            ? 'Updating Live Status...'
                            : isLost
                              ? 'Mark Safe at Home'
                              : 'Report Lost Now'}
                        </Text>
                      </Pressable>

                      {/* CLEAN TWO-BUTTON ROW */}
                      <View style={styles.cardActionsRow}>
                        <Pressable
                          onPress={() =>
                            router.push({ pathname: '/pet/[id]', params: { id: pet.id } })
                          }
                          style={({ pressed }) => [styles.cardBtnIvory, pressed && styles.pressed]}>
                          <Text style={styles.cardBtnIvoryText}>View Dossier</Text>
                        </Pressable>

                        <Pressable
                          onPress={() =>
                            router.push({
                              pathname: '/(tabs)/qr-studio',
                              params: { petId: pet.id },
                            })
                          }
                          style={({ pressed }) => [styles.cardBtnDark, pressed && styles.pressed]}>
                          <QrCode size={14} color={Palette.goldOnDark} strokeWidth={2.2} />
                          <Text style={styles.cardBtnDarkText}>Collar QR</Text>
                        </Pressable>
                      </View>
                    </View>
                  </View>
                );
              })}
          </>
        )}
      </ScrollView>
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
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandMark: {
    width: 28,
    height: 28,
    borderRadius: Radii.sm,
    backgroundColor: Palette.brass,
    borderWidth: 1,
    borderColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 19,
    color: Palette.ink,
  },
  headerActionBtn: {
    minHeight: 34,
    paddingHorizontal: 10,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerActionText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 11,
    color: Palette.ink,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 28,
    gap: 14,
  },
  heroCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 14,
    gap: 10,
  },
  heroEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  eyebrowPill: {
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.stamp,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  eyebrowText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 9,
    letterSpacing: 0.8,
    color: Palette.inkMuted,
  },
  addInlineBtn: {
    minHeight: 30,
    paddingHorizontal: 10,
    backgroundColor: Palette.ink,
    borderRadius: Radii.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addInlineText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 11,
    color: Palette.surface,
  },
  heroTitle: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 24,
    lineHeight: 28,
    color: Palette.ink,
  },
  heroCopy: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: Palette.inkMuted,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  statCell: {
    flex: 1,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statLabel: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 11,
    color: Palette.inkMuted,
  },
  statValue: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 15,
    color: Palette.ink,
  },
  statLost: {
    color: Palette.lost,
  },
  statSafe: {
    color: Palette.brass,
  },
  filterCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 12,
    gap: 10,
  },
  searchWrap: {
    minHeight: TouchTargetMin,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamilies.sansRegular,
    fontSize: 13,
    color: Palette.ink,
    paddingVertical: 8,
  },
  filterPillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    flex: 1,
    minHeight: 36,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  filterPillAll: {
    backgroundColor: Palette.ink,
    borderColor: Palette.ink,
  },
  filterPillLost: {
    backgroundColor: Palette.lost,
    borderColor: Palette.ink,
  },
  filterPillSafe: {
    backgroundColor: Palette.brass,
    borderColor: Palette.ink,
  },
  filterPillIdle: {
    backgroundColor: Palette.recessed,
    borderColor: Palette.border,
  },
  filterPillText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 12,
  },
  filterPillTextActive: {
    color: Palette.surface,
  },
  filterPillTextIdle: {
    color: Palette.ink,
  },
  stateCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  errorIconBox: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: Palette.lost,
    borderWidth: 1,
    borderColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateTitle: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 19,
    color: Palette.ink,
    textAlign: 'center',
  },
  stateCopy: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: Palette.inkMuted,
    textAlign: 'center',
  },
  primaryBtn: {
    minHeight: TouchTargetMin,
    paddingHorizontal: 18,
    backgroundColor: Palette.ink,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  primaryBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 13,
    color: Palette.surface,
  },
  emptyCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.lg,
    padding: 20,
    alignItems: 'center',
    gap: 10,
  },
  emptyIconBox: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyEyebrow: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 1,
    color: Palette.brass,
  },
  emptyTitle: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 22,
    color: Palette.ink,
    textAlign: 'center',
  },
  emptyCopy: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 13,
    lineHeight: 20,
    color: Palette.inkMuted,
    textAlign: 'center',
  },
  emptyActionBtn: {
    width: '100%',
    minHeight: 46,
    backgroundColor: Palette.ink,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  emptyActionBtnText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 14,
    color: Palette.goldOnDark,
  },
  petCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    overflow: 'hidden',
  },
  photoBadgeRow: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  idStamp: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.stamp,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  idStampText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    color: Palette.ink,
  },
  petBody: {
    padding: 14,
    gap: 10,
  },
  petTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  petName: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 22,
    lineHeight: 26,
    color: Palette.ink,
  },
  petBreed: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 13,
    color: Palette.inkMuted,
    marginTop: 2,
  },
  ageChip: {
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.stamp,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  ageChipText: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 10,
    color: Palette.ink,
  },
  recessedBox: {
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 10,
    gap: 3,
  },
  microLabel: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 9,
    letterSpacing: 0.8,
    color: Palette.inkMuted,
  },
  recessedBody: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12,
    lineHeight: 18,
    color: Palette.ink,
  },
  notesPreview: {
    backgroundColor: Palette.warningBg,
    borderWidth: 1,
    borderColor: Palette.border,
    borderLeftWidth: 3,
    borderLeftColor: Palette.brass,
    borderRadius: Radii.sm,
    padding: 9,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  notesPreviewText: {
    flex: 1,
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: Palette.ink,
  },
  ownerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  ownerText: {
    flex: 1,
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12,
    color: Palette.inkMuted,
  },
  ownerBold: {
    fontFamily: FontFamilies.sansSemiBold,
    color: Palette.ink,
  },
  shieldPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.stamp,
  },
  shieldPillText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 9,
    color: Palette.ink,
  },
  statusToggleBtn: {
    minHeight: TouchTargetMin,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 12,
  },
  statusToggleToLost: {
    backgroundColor: Palette.lost,
  },
  statusToggleToSafe: {
    backgroundColor: Palette.recessed,
  },
  statusToggleText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 13,
  },
  statusToggleTextLost: {
    color: Palette.surface,
  },
  statusToggleTextSafe: {
    color: Palette.ink,
  },
  cardActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  cardBtnIvory: {
    flex: 1,
    minHeight: TouchTargetMin,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBtnIvoryText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 13,
    color: Palette.ink,
  },
  cardBtnDark: {
    flex: 1,
    minHeight: TouchTargetMin,
    backgroundColor: Palette.ink,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  cardBtnDarkText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 13,
    color: Palette.surface,
  },
  pressed: {
    opacity: 0.8,
  },
});
