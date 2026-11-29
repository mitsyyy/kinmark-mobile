import { router } from 'expo-router';
import {
  AlertTriangle,
  Edit3,
  QrCode,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Tag,
  Trash2,
  User,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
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

import { ConfirmDialog } from '@/components/kinmark/ConfirmDialog';
import { FirebaseSetupCard } from '@/components/kinmark/FirebaseSetupCard';
import { PetPhotoFrame } from '@/components/kinmark/PetPhotoFrame';
import { ProfileAvatarButton } from '@/components/kinmark/ProfileAvatarButton';
import { AdminPageSkeleton, LedgerSkeleton } from '@/components/kinmark/Skeletons';
import { StatusStamp } from '@/components/kinmark/StatusStamp';
import { ToastBanner } from '@/components/kinmark/ToastBanner';
import { FontFamilies, Palette, Radii, TouchTargetMin } from '@/constants/theme';
import { usePets } from '@/context/PetsContext';
import { subscribeToUsers } from '@/lib/authService';
import { deletePet, updatePetStatus } from '@/lib/petsService';
import type { UserProfile } from '@/types/auth';
import type { PetRecord, PetStatus } from '@/types/pet';

type AdminFilter = 'all' | 'lost' | 'safe' | 'users';

interface UsersFeed {
  users: UserProfile[];
  ready: boolean;
  error: string | null;
}

const FILTER_TABS: { id: AdminFilter; label: string }[] = [
  { id: 'all', label: 'All Dogs' },
  { id: 'lost', label: 'Lost Alerts' },
  { id: 'safe', label: 'Safe' },
  { id: 'users', label: 'Users' },
];

export function AdminDashboardScreen() {
  const { pets, loading, error, isConfigured, missingKeys, showToast, retrySubscription } =
    usePets();

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<AdminFilter>('all');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PetRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [usersFeed, setUsersFeed] = useState<UsersFeed>({ users: [], ready: false, error: null });

  useEffect(() => {
    if (!isConfigured) return;

    let unsubscribe: (() => void) | null = null;
    try {
      unsubscribe = subscribeToUsers(
        (users) => setUsersFeed({ users, ready: true, error: null }),
        (err) =>
          setUsersFeed({
            users: [],
            ready: true,
            error: err.message || 'Unable to load registered users.',
          })
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load registered users.';
      Promise.resolve().then(() => setUsersFeed({ users: [], ready: true, error: message }));
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [isConfigured]);

  const stats = useMemo(() => {
    const lost = pets.filter((p) => p.status === 'lost').length;
    return { total: pets.length, lost, safe: pets.length - lost };
  }, [pets]);

  const filteredPets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pets.filter((pet) => {
      if (filter === 'lost' && pet.status !== 'lost') return false;
      if (filter === 'safe' && pet.status !== 'safe') return false;
      if (!q) return true;
      const haystack =
        `${pet.id} ${pet.name} ${pet.breed} ${pet.colorMarkings} ${pet.ownerName} ${pet.ownerEmail}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [pets, searchQuery, filter]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return usersFeed.users;
    return usersFeed.users.filter((u) =>
      `${u.firstName} ${u.lastName} ${u.email} ${u.username} ${u.role}`.toLowerCase().includes(q)
    );
  }, [usersFeed.users, searchQuery]);

  const handleToggleStatus = async (pet: PetRecord) => {
    const nextStatus: PetStatus = pet.status === 'lost' ? 'safe' : 'lost';
    setTogglingId(pet.id);
    try {
      await updatePetStatus(pet.id, nextStatus);
      showToast(
        nextStatus === 'lost' ? 'Marked LOST' : 'Marked SAFE',
        `${pet.name}’s live status updated for its owner and web QR tag.`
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

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deletePet(deleteTarget.id);
      showToast('Record Deleted', `${deleteTarget.name} was removed from Firestore.`);
      setDeleteTarget(null);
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

  const metricValue = (value: number | string) => (loading ? '–' : value);
  const isUsersTab = filter === 'users';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* ADMIN HEADER: brand + ADMIN badge left, initial avatar right */}
      <View style={styles.header}>
        <View style={styles.brandGroup}>
          <View style={styles.brandMark}>
            <Tag size={15} color={Palette.surface} strokeWidth={2.2} />
          </View>
          <Text style={styles.brandTitle}>Kinmark</Text>
          <View style={styles.adminBadge}>
            <Shield size={10} color={Palette.goldOnDark} strokeWidth={2.4} />
            <Text style={styles.adminBadgeText}>ADMIN</Text>
          </View>
        </View>

        <ProfileAvatarButton hideAdminPill />
      </View>

      <ToastBanner />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        {!isConfigured ? (
          <FirebaseSetupCard missingKeys={missingKeys} />
        ) : loading ? (
          <AdminPageSkeleton />
        ) : (
          <>
            {/* ADMIN OVERVIEW CARD */}
            <View style={styles.card}>
              <View style={styles.eyebrowPill}>
                <Text style={styles.eyebrowText}>ADMIN REGISTRY · SYSTEM OVERVIEW</Text>
              </View>
              <Text style={styles.title}>System &amp; Recovery Oversight</Text>

              <View style={styles.metricsRow}>
                <View style={styles.metricCell}>
                  <Text style={styles.metricValue}>{metricValue(stats.total)}</Text>
                  <Text style={styles.metricLabel}>Total Dogs</Text>
                </View>
                <View style={styles.metricCell}>
                  <Text style={[styles.metricValue, styles.metricLost]}>
                    {metricValue(stats.lost)}
                  </Text>
                  <Text style={styles.metricLabel}>Active Lost</Text>
                </View>
                <View style={styles.metricCell}>
                  <Text style={[styles.metricValue, styles.metricSafe]}>
                    {metricValue(stats.safe)}
                  </Text>
                  <Text style={styles.metricLabel}>Safe</Text>
                </View>
                <View style={styles.metricCell}>
                  <Text style={styles.metricValue}>
                    {usersFeed.ready ? usersFeed.users.length : '–'}
                  </Text>
                  <Text style={styles.metricLabel}>Users</Text>
                </View>
              </View>
            </View>

            {/* SEARCH & FILTER CONTROLS */}
            <View style={styles.card}>
              <View style={styles.searchWrap}>
                <Search size={16} color={Palette.inkMuted} strokeWidth={2} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder={
                    isUsersTab
                      ? 'Search user name, email, or role...'
                      : 'Search dog, breed, owner, email, or ID...'
                  }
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

              <View style={styles.tabsRow}>
                {FILTER_TABS.map((tab) => {
                  const active = filter === tab.id;
                  return (
                    <Pressable
                      key={tab.id}
                      onPress={() => setFilter(tab.id)}
                      style={[styles.tabBtn, active ? styles.tabBtnActive : styles.tabBtnIdle]}>
                      <Text
                        style={[styles.tabText, active ? styles.tabTextActive : styles.tabTextIdle]}
                        numberOfLines={1}>
                        {tab.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* ERROR STATE */}
            {error && (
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

            {/* USERS TAB */}
            {isUsersTab && (
              <>
                {!usersFeed.ready ? (
                  <LedgerSkeleton />
                ) : usersFeed.error ? (
                  <View style={styles.stateCard}>
                    <Text style={styles.stateTitle}>Unable to Load Users</Text>
                    <Text style={styles.stateCopy}>{usersFeed.error}</Text>
                  </View>
                ) : filteredUsers.length === 0 ? (
                  <View style={styles.stateCard}>
                    <Text style={styles.stateTitle}>No Matching Users</Text>
                    <Text style={styles.stateCopy}>Clear your search to view all accounts.</Text>
                  </View>
                ) : (
                  filteredUsers.map((u) => {
                    const initial = (u.firstName.trim().charAt(0) || 'U').toUpperCase();
                    const isAdminUser = u.role === 'admin';
                    const fullName = `${u.firstName} ${u.lastName}`.trim() || u.username;
                    return (
                      <View key={u.uid} style={styles.userCard}>
                        <View
                          style={[
                            styles.userAvatar,
                            isAdminUser ? styles.userAvatarAdmin : styles.userAvatarMember,
                          ]}>
                          <Text
                            style={[
                              styles.userAvatarText,
                              isAdminUser ? styles.userAvatarTextAdmin : styles.userAvatarTextMember,
                            ]}>
                            {initial}
                          </Text>
                        </View>

                        <View style={styles.flex}>
                          <Text style={styles.userName} numberOfLines={1}>
                            {fullName}
                          </Text>
                          <Text style={styles.userEmail} numberOfLines={1}>
                            {u.email || 'No email on file'}
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.roleBadge,
                            isAdminUser ? styles.roleBadgeAdmin : styles.roleBadgeUser,
                          ]}>
                          <Text
                            style={[
                              styles.roleBadgeText,
                              isAdminUser ? styles.roleBadgeTextAdmin : styles.roleBadgeTextUser,
                            ]}>
                            {isAdminUser ? 'Admin' : 'User'}
                          </Text>
                        </View>
                      </View>
                    );
                  })
                )}
              </>
            )}

            {/* DOGS TABS */}
            {!isUsersTab && !error && pets.length === 0 && (
              <View style={styles.stateCard}>
                <Text style={styles.stateTitle}>No Dogs in the Registry</Text>
                <Text style={styles.stateCopy}>
                  No member has registered a dog yet. Records appear here live as soon as they are
                  created.
                </Text>
              </View>
            )}

            {!isUsersTab && !error && pets.length > 0 && filteredPets.length === 0 && (
              <View style={styles.stateCard}>
                <Text style={styles.stateTitle}>No Matching Dogs</Text>
                <Text style={styles.stateCopy}>
                  Clear your search or switch the filter to view every registered dog.
                </Text>
                <Pressable
                  onPress={() => {
                    setSearchQuery('');
                    setFilter('all');
                  }}
                  style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}>
                  <Text style={styles.primaryBtnText}>Reset Filters</Text>
                </Pressable>
              </View>
            )}

            {!isUsersTab &&
              !error &&
              filteredPets.map((pet) => {
                const isLost = pet.status === 'lost';
                const isToggling = togglingId === pet.id;
                const ownerLabel = pet.ownerName || 'Unknown owner';
                const ownerEmail = pet.ownerEmail || 'Legacy record · unassigned';

                return (
                  <View key={pet.id} style={styles.petCard}>
                    <View style={styles.petTopRow}>
                      <Pressable
                        onPress={() => router.push({ pathname: '/pet/[id]', params: { id: pet.id } })}
                        accessibilityLabel={`Open ${pet.name} dossier`}>
                        <PetPhotoFrame
                          photoData={pet.photoData}
                          petName={pet.name}
                          showCropMarks={false}
                          style={styles.petThumb}
                        />
                      </Pressable>

                      <View style={styles.flex}>
                        <View style={styles.petNameRow}>
                          <Text style={styles.petName} numberOfLines={1}>
                            {pet.name}
                          </Text>
                          <StatusStamp status={pet.status} />
                        </View>
                        <Text style={styles.petBreed} numberOfLines={1}>
                          {pet.breed || 'Breed not specified'}
                        </Text>
                        {pet.colorMarkings.length > 0 && (
                          <Text style={styles.petMarkings} numberOfLines={2}>
                            {pet.colorMarkings}
                          </Text>
                        )}
                        <Text style={styles.petId}>ID · {pet.id.slice(0, 8).toUpperCase()}</Text>
                      </View>
                    </View>

                    {/* OWNER ATTRIBUTION ROW */}
                    <View style={styles.ownerRow}>
                      <User size={13} color={Palette.inkMuted} strokeWidth={2.2} />
                      <Text style={styles.ownerText} numberOfLines={2}>
                        Owner: <Text style={styles.ownerBold}>{ownerLabel}</Text> · {ownerEmail}
                      </Text>
                    </View>

                    {/* ADMIN ACTIONS */}
                    <Pressable
                      onPress={() => handleToggleStatus(pet)}
                      disabled={isToggling}
                      style={({ pressed }) => [
                        styles.toggleBtn,
                        isLost ? styles.toggleToSafe : styles.toggleToLost,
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
                          styles.toggleText,
                          isLost ? styles.toggleTextSafe : styles.toggleTextLost,
                        ]}>
                        {isToggling
                          ? 'Updating Live Status...'
                          : isLost
                            ? 'Toggle to Safe'
                            : 'Toggle to Lost'}
                      </Text>
                    </Pressable>

                    <View style={styles.actionsRow}>
                      <Pressable
                        onPress={() =>
                          router.push({ pathname: '/(tabs)/qr-studio', params: { petId: pet.id } })
                        }
                        style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}>
                        <QrCode size={14} color={Palette.ink} strokeWidth={2.2} />
                        <Text style={styles.actionText}>View Tag QR</Text>
                      </Pressable>

                      <Pressable
                        onPress={() =>
                          router.push({ pathname: '/pet-form', params: { id: pet.id } })
                        }
                        style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}>
                        <Edit3 size={14} color={Palette.ink} strokeWidth={2.2} />
                        <Text style={styles.actionText}>Edit</Text>
                      </Pressable>

                      <Pressable
                        onPress={() => setDeleteTarget(pet)}
                        style={({ pressed }) => [
                          styles.actionBtn,
                          styles.actionBtnDanger,
                          pressed && styles.pressed,
                        ]}>
                        <Trash2 size={14} color={Palette.lost} strokeWidth={2.2} />
                        <Text style={[styles.actionText, styles.actionTextDanger]}>Delete</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
          </>
        )}
      </ScrollView>

      <ConfirmDialog
        visible={deleteTarget !== null}
        title={`Delete ${deleteTarget?.name ?? 'Dog'}?`}
        message="This permanently deletes the dog's Firestore record and immediately deactivates any printed collar QR tag linked to this ID. The owner will lose this dog from their ledger."
        confirmLabel="Delete Forever"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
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
  adminBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    backgroundColor: Palette.ink,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.stamp,
  },
  adminBadgeText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: Palette.goldOnDark,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 28,
    gap: 14,
  },
  card: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 14,
    gap: 10,
  },
  eyebrowPill: {
    alignSelf: 'flex-start',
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
  title: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 24,
    lineHeight: 28,
    color: Palette.ink,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  metricCell: {
    flex: 1,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 2,
  },
  metricValue: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 17,
    color: Palette.ink,
  },
  metricLost: {
    color: Palette.lost,
  },
  metricSafe: {
    color: Palette.brass,
  },
  metricLabel: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 10,
    color: Palette.inkMuted,
    textAlign: 'center',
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
  tabsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  tabBtnActive: {
    backgroundColor: Palette.ink,
    borderColor: Palette.ink,
  },
  tabBtnIdle: {
    backgroundColor: Palette.recessed,
    borderColor: Palette.border,
  },
  tabText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 11,
  },
  tabTextActive: {
    color: Palette.surface,
  },
  tabTextIdle: {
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
  userCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  userAvatar: {
    width: 42,
    height: 42,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarMember: {
    backgroundColor: Palette.recessed,
  },
  userAvatarAdmin: {
    backgroundColor: Palette.ink,
  },
  userAvatarText: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 18,
    lineHeight: 22,
  },
  userAvatarTextMember: {
    color: Palette.ink,
  },
  userAvatarTextAdmin: {
    color: Palette.goldOnDark,
  },
  userName: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 14,
    color: Palette.ink,
  },
  userEmail: {
    fontFamily: FontFamilies.monoRegular,
    fontSize: 11,
    color: Palette.inkMuted,
    marginTop: 2,
  },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.stamp,
    borderWidth: 1,
    borderColor: Palette.ink,
  },
  roleBadgeAdmin: {
    backgroundColor: Palette.ink,
  },
  roleBadgeUser: {
    backgroundColor: Palette.recessed,
  },
  roleBadgeText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  roleBadgeTextAdmin: {
    color: Palette.goldOnDark,
  },
  roleBadgeTextUser: {
    color: Palette.ink,
  },
  petCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 12,
    gap: 10,
  },
  petTopRow: {
    flexDirection: 'row',
    gap: 12,
  },
  petThumb: {
    width: 104,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  petNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  petName: {
    flex: 1,
    fontFamily: FontFamilies.editorialBold,
    fontSize: 19,
    color: Palette.ink,
  },
  petBreed: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 12,
    color: Palette.inkMuted,
    marginTop: 2,
  },
  petMarkings: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 11,
    lineHeight: 16,
    color: Palette.ink,
    marginTop: 4,
  },
  petId: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    color: Palette.brass,
    marginTop: 4,
  },
  ownerRow: {
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ownerText: {
    flex: 1,
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: Palette.inkMuted,
  },
  ownerBold: {
    fontFamily: FontFamilies.sansSemiBold,
    color: Palette.ink,
  },
  toggleBtn: {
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
  toggleToLost: {
    backgroundColor: Palette.lost,
  },
  toggleToSafe: {
    backgroundColor: Palette.recessed,
  },
  toggleText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 13,
  },
  toggleTextLost: {
    color: Palette.surface,
  },
  toggleTextSafe: {
    color: Palette.ink,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    minHeight: TouchTargetMin,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  actionBtnDanger: {
    borderColor: Palette.lost,
  },
  actionText: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 11,
    color: Palette.ink,
  },
  actionTextDanger: {
    color: Palette.lost,
  },
  pressed: {
    opacity: 0.8,
  },
});
