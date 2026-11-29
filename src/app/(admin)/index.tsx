import { router } from 'expo-router';
import {
  Activity,
  AlertTriangle,
  ChevronRight,
  Clock,
  Flag,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAdmin } from '@/admin/AdminContext';
import { AdminHeader } from '@/admin/components/AdminHeader';
import { AdminOverviewSkeleton } from '@/admin/components/AdminSkeletons';
import { DossierStatusStamp } from '@/admin/components/AdminStamps';
import { ToastBanner } from '@/components/kinmark/ToastBanner';
import { FontFamilies, MaxContentWidth, Palette, Radii } from '@/constants/theme';
import { usePets } from '@/context/PetsContext';

export default function AdminOverviewScreen() {
  const { pets, loading: petsLoading, error: petsError, retrySubscription } = usePets();
  const {
    owners,
    usersLoading,
    usersError,
    retryUsersSubscription,
    setRecordsFilter,
    setUsersFilter,
    auditLogs,
    openInspectPet,
  } = useAdmin();

  const isLoading = petsLoading || usersLoading;

  const stats = useMemo(() => {
    const activeLost = pets.filter((p) => p.status === 'lost').length;
    const safeCount = pets.filter((p) => p.status === 'safe').length;
    const flaggedCount = pets.filter((p) => p.flagged).length;
    const pendingOwners = owners.filter((u) => u.accountStatus === 'Pending').length;
    return {
      activeLost,
      safeCount,
      totalDogs: pets.length,
      flaggedCount,
      ownersCount: owners.length,
      pendingOwners,
    };
  }, [pets, owners]);

  const priorityWatchlist = useMemo(
    () => pets.filter((p) => p.status === 'lost' || p.flagged).slice(0, 6),
    [pets]
  );

  const jumpToFlagged = () => {
    setRecordsFilter('Flagged');
    router.navigate('/(admin)/records');
  };

  const jumpToPendingOwners = () => {
    setUsersFilter('Pending');
    router.navigate('/(admin)/users');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AdminHeader />
      <ToastBanner />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          {isLoading ? (
            <AdminOverviewSkeleton />
          ) : (
            <>
              {/* Title Banner */}
              <View style={styles.titleRow}>
                <View style={styles.flex1}>
                  <Text style={styles.eyebrow}>CENTRAL REGISTRY TELEMETRY</Text>
                  <Text style={styles.pageTitle}>Operations Overview</Text>
                </View>
                <View style={styles.livePill}>
                  <View style={styles.liveDot} />
                  <Text style={styles.liveText}>LIVE SYNC</Text>
                </View>
              </View>

              {(petsError || usersError) && (
                <View style={styles.errorBanner}>
                  <AlertTriangle size={16} color={Palette.lost} strokeWidth={2.2} />
                  <Text style={styles.errorText}>{petsError || usersError}</Text>
                  <Pressable
                    onPress={() => {
                      retrySubscription();
                      retryUsersSubscription();
                    }}
                    style={styles.retryBtn}>
                    <RefreshCw size={13} color={Palette.ink} strokeWidth={2.2} />
                    <Text style={styles.retryText}>Retry</Text>
                  </Pressable>
                </View>
              )}

              {/* 6-Tile 3x2 Telemetry Grid */}
              <View style={styles.tileGrid}>
                <Pressable
                  onPress={() => {
                    setRecordsFilter('Lost');
                    router.navigate('/(admin)/records');
                  }}
                  style={({ pressed }) => [
                    styles.tileCard,
                    stats.activeLost > 0 && styles.tileLostHighlight,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={[styles.tileLabel, stats.activeLost > 0 && styles.tileLabelLost]}>
                    ACTIVE LOST
                  </Text>
                  <Text style={[styles.tileValue, stats.activeLost > 0 && styles.tileValueLost]}>
                    {stats.activeLost}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setRecordsFilter('Safe');
                    router.navigate('/(admin)/records');
                  }}
                  style={({ pressed }) => [styles.tileCard, pressed && styles.pressed]}>
                  <Text style={styles.tileLabel}>SAFE</Text>
                  <Text style={styles.tileValue}>{stats.safeCount}</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setRecordsFilter('All');
                    router.navigate('/(admin)/records');
                  }}
                  style={({ pressed }) => [styles.tileCard, pressed && styles.pressed]}>
                  <Text style={styles.tileLabel}>TOTAL DOGS</Text>
                  <Text style={styles.tileValue}>{stats.totalDogs}</Text>
                </Pressable>

                <Pressable
                  onPress={jumpToFlagged}
                  style={({ pressed }) => [
                    styles.tileCard,
                    stats.flaggedCount > 0 && styles.tileWarningHighlight,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.tileLabel}>FLAGGED</Text>
                  <Text style={[styles.tileValue, stats.flaggedCount > 0 && styles.tileValueLost]}>
                    {stats.flaggedCount}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setUsersFilter('All');
                    router.navigate('/(admin)/users');
                  }}
                  style={({ pressed }) => [styles.tileCard, pressed && styles.pressed]}>
                  <Text style={styles.tileLabel}>OWNERS</Text>
                  <Text style={styles.tileValue}>{stats.ownersCount}</Text>
                </Pressable>

                <Pressable
                  onPress={jumpToPendingOwners}
                  style={({ pressed }) => [styles.tileCard, pressed && styles.pressed]}>
                  <Text style={styles.tileLabel}>PENDING</Text>
                  <Text style={styles.tileValue}>{stats.pendingOwners}</Text>
                </Pressable>
              </View>

              {/* Quick-Jump Moderation Queues */}
              <View style={styles.sectionCard}>
                <Text style={styles.sectionEyebrow}>MODERATION QUEUES</Text>
                <Pressable
                  onPress={jumpToFlagged}
                  style={({ pressed }) => [styles.queueRow, pressed && styles.pressed]}>
                  <View style={[styles.queueIcon, styles.queueIconFlag]}>
                    <Flag size={16} color={Palette.lost} strokeWidth={2.2} />
                  </View>
                  <View style={styles.flex1}>
                    <Text style={styles.queueTitle}>Flagged Pet Dossiers</Text>
                    <Text style={styles.queueSub}>
                      {stats.flaggedCount === 0
                        ? 'All collar records are currently in good standing.'
                        : `${stats.flaggedCount} dossier${stats.flaggedCount === 1 ? '' : 's'} awaiting administrator review.`}
                    </Text>
                  </View>
                  <ChevronRight size={16} color={Palette.inkMuted} strokeWidth={2} />
                </Pressable>

                <Pressable
                  onPress={jumpToPendingOwners}
                  style={({ pressed }) => [styles.queueRow, pressed && styles.pressed]}>
                  <View style={[styles.queueIcon, styles.queueIconPending]}>
                    <Users size={16} color={Palette.ink} strokeWidth={2.2} />
                  </View>
                  <View style={styles.flex1}>
                    <Text style={styles.queueTitle}>Pending Owner Accounts</Text>
                    <Text style={styles.queueSub}>
                      {stats.pendingOwners === 0
                        ? 'No unverified owner accounts pending approval.'
                        : `${stats.pendingOwners} account${stats.pendingOwners === 1 ? '' : 's'} awaiting verification review.`}
                    </Text>
                  </View>
                  <ChevronRight size={16} color={Palette.inkMuted} strokeWidth={2} />
                </Pressable>
              </View>

              {/* Priority Watchlist */}
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionEyebrow}>PRIORITY WATCHLIST</Text>
                  <Text style={styles.sectionCount}>
                    {priorityWatchlist.length} ACTIVE
                  </Text>
                </View>

                {priorityWatchlist.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <ShieldCheck size={20} color={Palette.brass} strokeWidth={2} />
                    <Text style={styles.emptyTitle}>All Clear</Text>
                    <Text style={styles.emptySub}>
                      No lost alerts or flagged dossiers require immediate escalation.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.watchList}>
                    {priorityWatchlist.map((pet) => (
                      <Pressable
                        key={pet.id}
                        onPress={() => openInspectPet(pet.id)}
                        style={({ pressed }) => [styles.watchItem, pressed && styles.pressed]}>
                        <View style={styles.flex1}>
                          <View style={styles.watchTop}>
                            <Text style={styles.watchName}>{pet.name}</Text>
                            {pet.flagged && (
                              <View style={styles.miniFlagBadge}>
                                <Flag size={10} color={Palette.lost} strokeWidth={2.3} />
                                <Text style={styles.miniFlagText}>FLAGGED</Text>
                              </View>
                            )}
                          </View>
                          <Text style={styles.watchMeta} numberOfLines={1}>
                            {pet.ownerName || 'Unknown Guardian'} · {pet.ownerEmail || pet.id.slice(0, 8)}
                          </Text>
                        </View>
                        <DossierStatusStamp status={pet.status} />
                        <ChevronRight size={15} color={Palette.inkMuted} strokeWidth={2} />
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>

              {/* Session Audit Activity Ledger */}
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeaderRow}>
                  <View style={styles.auditHeaderLeft}>
                    <Activity size={13} color={Palette.inkMuted} strokeWidth={2.2} />
                    <Text style={styles.sectionEyebrow}>SESSION AUDIT LEDGER</Text>
                  </View>
                  <Text style={styles.sectionCount}>{auditLogs.length} EVENTS</Text>
                </View>

                {auditLogs.length === 0 ? (
                  <View style={styles.emptyAudit}>
                    <Clock size={15} color={Palette.inkMuted} strokeWidth={2} />
                    <Text style={styles.emptyAuditText}>
                      Admin status overrides, flags, account edits, and purges recorded in this session appear here.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.auditList}>
                    {auditLogs.map((entry) => (
                      <View key={entry.id} style={styles.auditRow}>
                        <View style={styles.auditBadge}>
                          <Text style={styles.auditBadgeText}>{entry.category}</Text>
                        </View>
                        <Text style={styles.auditSummary}>{entry.summary}</Text>
                        <Text style={styles.auditTime}>{entry.timestamp}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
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
  pressed: { opacity: 0.78 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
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
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Palette.ink,
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: Radii.pill,
    backgroundColor: Palette.goldOnDark,
  },
  liveText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    letterSpacing: 0.9,
    color: Palette.goldOnDark,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FCEEEF',
    borderWidth: 1,
    borderColor: Palette.lost,
    borderRadius: Radii.md,
    padding: 10,
  },
  errorText: {
    flex: 1,
    fontFamily: FontFamilies.sansMedium,
    fontSize: 12,
    color: Palette.lost,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.ink,
    borderRadius: Radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  retryText: {
    fontFamily: FontFamilies.sansSemiBold,
    fontSize: 11,
    color: Palette.ink,
  },
  tileGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tileCard: {
    width: '31.5%',
    flexGrow: 1,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 12,
    gap: 6,
  },
  tileLostHighlight: {
    backgroundColor: '#FCEEEF',
    borderColor: Palette.lost,
  },
  tileWarningHighlight: {
    backgroundColor: Palette.warningBg,
    borderColor: Palette.brass,
  },
  tileLabel: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 9.5,
    letterSpacing: 0.8,
    color: Palette.inkMuted,
  },
  tileLabelLost: {
    color: Palette.lost,
  },
  tileValue: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 24,
    color: Palette.ink,
  },
  tileValueLost: {
    color: Palette.lost,
  },
  sectionCard: {
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.lg,
    padding: 14,
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  auditHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionEyebrow: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: 10,
    letterSpacing: 1,
    color: Palette.inkMuted,
  },
  sectionCount: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 10,
    color: Palette.ink,
  },
  queueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Palette.canvas,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 11,
  },
  queueIcon: {
    width: 34,
    height: 34,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  queueIconFlag: {
    backgroundColor: '#FCEEEF',
    borderColor: Palette.lost,
  },
  queueIconPending: {
    backgroundColor: Palette.warningBg,
    borderColor: Palette.brass,
  },
  queueTitle: {
    fontFamily: FontFamilies.sansBold,
    fontSize: 13.5,
    color: Palette.ink,
  },
  queueSub: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12,
    color: Palette.inkMuted,
    marginTop: 2,
  },
  emptyBox: {
    alignItems: 'center',
    backgroundColor: Palette.canvas,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 18,
    gap: 4,
  },
  emptyTitle: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 16,
    color: Palette.ink,
    marginTop: 2,
  },
  emptySub: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12,
    color: Palette.inkMuted,
    textAlign: 'center',
  },
  watchList: {
    gap: 8,
  },
  watchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Palette.canvas,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 10,
  },
  watchTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  watchName: {
    fontFamily: FontFamilies.editorialBold,
    fontSize: 15,
    color: Palette.ink,
  },
  miniFlagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FCEEEF',
    borderWidth: 1,
    borderColor: Palette.lost,
    borderRadius: Radii.stamp,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  miniFlagText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 9,
    color: Palette.lost,
  },
  watchMeta: {
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12,
    color: Palette.inkMuted,
    marginTop: 2,
  },
  emptyAudit: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Palette.canvas,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 11,
  },
  emptyAuditText: {
    flex: 1,
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    color: Palette.inkMuted,
  },
  auditList: {
    gap: 8,
  },
  auditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.canvas,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  auditBadge: {
    backgroundColor: Palette.ink,
    borderRadius: Radii.stamp,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  auditBadgeText: {
    fontFamily: FontFamilies.monoBold,
    fontSize: 9,
    color: Palette.goldOnDark,
  },
  auditSummary: {
    flex: 1,
    fontFamily: FontFamilies.sansRegular,
    fontSize: 12,
    color: Palette.ink,
  },
  auditTime: {
    fontFamily: FontFamilies.monoRegular,
    fontSize: 10,
    color: Palette.inkMuted,
  },
});
