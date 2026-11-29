import * as Clipboard from 'expo-clipboard';
import {
  Copy,
  Mail,
  Phone,
  Search,
  Settings2,
  ShieldCheck,
  Tag,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAdmin, type UsersFilter } from '@/admin/AdminContext';
import { AdminHeader } from '@/admin/components/AdminHeader';
import { AdminUsersSkeleton } from '@/admin/components/AdminSkeletons';
import { UserStatusStamp } from '@/admin/components/AdminStamps';
import { ToastBanner } from '@/components/kinmark/ToastBanner';
import { FontFamilies, MaxContentWidth, Palette, Radii, TouchTargetMin } from '@/constants/theme';
import { usePets } from '@/context/PetsContext';

const USER_FILTERS: UsersFilter[] = ['All', 'Verified', 'Pending', 'Suspended'];

export default function AdminUsersScreen() {
  const { pets, loading: petsLoading, showToast } = usePets();
  const {
    owners,
    usersLoading,
    usersFilter,
    setUsersFilter,
    openManageUser,
  } = useAdmin();

  const [queryText, setQueryText] = useState('');

  const isLoading = usersLoading || petsLoading;

  const petCountsByUid = useMemo(() => {
    const map = new Map<string, number>();
    for (const pet of pets) {
      if (pet.ownerId) {
        map.set(pet.ownerId, (map.get(pet.ownerId) ?? 0) + 1);
      }
    }
    return map;
  }, [pets]);

  const filteredOwners = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return owners.filter((owner) => {
      if (usersFilter !== 'All' && owner.accountStatus !== usersFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        owner.uid,
        owner.username,
        owner.firstName,
        owner.lastName,
        owner.email,
        owner.phone,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [owners, usersFilter, queryText]);

  const handleCopyEmail = async (email: string) => {
    if (!email) return;
    await Clipboard.setStringAsync(email);
    showToast('Email Copied', email);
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
          {isLoading ? (
            <AdminUsersSkeleton />
          ) : (
            <>
              <View>
                <Text style={styles.eyebrow}>REGISTERED PET OWNERS</Text>
                <Text style={styles.pageTitle}>User Management ({filteredOwners.length})</Text>
              </View>

              {/* Recessed Zero-Account Finder Policy Note */}
              <View style={styles.policyNote}>
                <ShieldCheck size={16} color={Palette.ink} strokeWidth={2.1} />
                <Text style={styles.policyText}>
                  <Text style={styles.policyBold}>Zero-Account Finder Policy: </Text>
                  Public collar tag finders never create accounts. Only verified pet owners appear in this registry.
                </Text>
              </View>

              {/* Search Input */}
              <View style={styles.searchWrap}>
                <Search size={16} color={Palette.inkMuted} strokeWidth={2} />
                <TextInput
                  value={queryText}
                  onChangeText={setQueryText}
                  placeholder="Search UID, owner name, email, phone..."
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
                {USER_FILTERS.map((filter) => {
                  const active = usersFilter === filter;
                  return (
                    <Pressable
                      key={filter}
                      onPress={() => setUsersFilter(filter)}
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

              {/* Owner Cards */}
              {filteredOwners.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyTitle}>No Matching Owners</Text>
                  <Text style={styles.emptySub}>
                    No registered pet owner accounts match the current filter.
                  </Text>
                </View>
              ) : (
                filteredOwners.map((owner) => {
                  const shortUid = owner.uid.slice(0, 10).toUpperCase();
                  const petCount = petCountsByUid.get(owner.uid) ?? 0;
                  const displayName =
                    `${owner.firstName} ${owner.lastName}`.trim() ||
                    owner.username ||
                    'Unnamed Owner';

                  return (
                    <View key={owner.uid} style={styles.ownerCard}>
                      <View style={styles.cardTopRow}>
                        <View style={styles.idRow}>
                          <Text style={styles.uidText}>{shortUid}</Text>
                          <View style={styles.rolePill}>
                            <Text style={styles.rolePillText}>OWNER</Text>
                          </View>
                        </View>
                        <UserStatusStamp status={owner.accountStatus} />
                      </View>

                      <Text style={styles.ownerName}>{displayName}</Text>

                      {/* Recessed Account Email Strip */}
                      <View style={styles.emailStrip}>
                        <Text style={styles.stripLabel}>REGISTERED ACCOUNT EMAIL</Text>
                        <View style={styles.emailLine}>
                          <Mail size={12} color={Palette.inkMuted} strokeWidth={2} />
                          <Text style={styles.emailText} numberOfLines={1}>
                            {owner.email}
                          </Text>
                          <Pressable
                            onPress={() => handleCopyEmail(owner.email)}
                            style={({ pressed }) => [styles.copyChip, pressed && styles.pressed]}>
                            <Copy size={11} color={Palette.ink} strokeWidth={2.2} />
                            <Text style={styles.copyChipText}>Copy</Text>
                          </Pressable>
                        </View>
                      </View>

                      {/* Footer Meta + Manage Button */}
                      <View style={styles.cardFooter}>
                        <View style={styles.metaCol}>
                          <View style={styles.metaItem}>
                            <Phone size={12} color={Palette.inkMuted} strokeWidth={2} />
                            <Text style={styles.metaText}>{owner.phone || 'No phone on file'}</Text>
                          </View>
                          <View style={styles.metaItem}>
                            <Tag size={12} color={Palette.brass} strokeWidth={2.1} />
                            <Text style={styles.metaText}>
                              {petCount} {petCount === 1 ? 'pet tag' : 'pet tags'}
                            </Text>
                          </View>
                        </View>

                        <Pressable
                          onPress={() => openManageUser(owner.uid)}
                          style={({ pressed }) => [styles.manageBtn, pressed && styles.pressed]}>
                          <Settings2 size={13} color={Palette.goldOnDark} strokeWidth={2.2} />
                          <Text style={styles.manageBtnText}>Manage Account</Text>
                        </Pressable>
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
  policyNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 11,
  },
  policyText: {
    flex: 1,
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: Palette.inkMuted,
  },
  policyBold: {
    fontFamily: FontFamilies.sansBold,
    color: Palette.ink,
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
  filterTextIdle: { color: Palette.inkMuted },
  filterTextActive: { color: Palette.goldOnDark },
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
  ownerCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 14,
    gap: 10,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  idRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  uidText: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 11,
    color: Palette.inkMuted,
  },
  rolePill: {
    backgroundColor: Palette.recessed,
    borderRadius: Radii.stamp,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  rolePillText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 9,
    letterSpacing: 0.7,
    color: Palette.ink,
  },
  ownerName: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 19,
    color: Palette.ink,
  },
  emailStrip: {
    backgroundColor: Palette.recessed,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 10,
    gap: 4,
  },
  stripLabel: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 9.5,
    letterSpacing: 0.9,
    color: Palette.inkMuted,
  },
  emailLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  emailText: {
    flex: 1,
    fontFamily: FontFamilies.monoRegular,
    fontSize: 11.5,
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
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  metaCol: {
    flex: 1,
    gap: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontFamily: FontFamilies.sansMedium,
    fontSize: 12,
    color: Palette.inkMuted,
  },
  manageBtn: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: Radii.md,
    backgroundColor: Palette.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  manageBtnText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 12,
    color: Palette.goldOnDark,
  },
});
