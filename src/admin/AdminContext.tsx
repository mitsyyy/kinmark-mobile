import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { useAuth } from '@/context/AuthContext';
import { usePets } from '@/context/PetsContext';
import { subscribeToUsers } from '@/lib/authService';
import type { AccountStatus, UserProfile } from '@/types/auth';
import type { PetRecord } from '@/types/pet';

export type RecordsFilter = 'All' | 'Flagged' | 'Lost' | 'Safe';
export type UsersFilter = 'All' | AccountStatus;
export type AuditCategory = 'MODERATION' | 'STATUS' | 'ACCOUNT' | 'DELETE' | 'SECURITY';

export interface AdminAuditEntry {
  id: string;
  category: AuditCategory;
  summary: string;
  timestamp: string;
}

interface UsersFeed {
  key: string | null;
  users: UserProfile[];
  error: string | null;
  ready: boolean;
}

const EMPTY_USERS: UserProfile[] = [];
const SERVER_WAIT_TIMEOUT_MS = 15000;

interface AdminContextValue {
  users: UserProfile[];
  owners: UserProfile[];
  usersLoading: boolean;
  usersError: string | null;
  retryUsersSubscription: () => void;

  recordsFilter: RecordsFilter;
  setRecordsFilter: (filter: RecordsFilter) => void;
  usersFilter: UsersFilter;
  setUsersFilter: (filter: UsersFilter) => void;

  auditLogs: AdminAuditEntry[];
  appendAudit: (category: AuditCategory, summary: string) => void;

  inspectPet: PetRecord | null;
  openInspectPet: (petId: string) => void;
  closeInspectPet: () => void;

  flaggingPet: PetRecord | null;
  openFlagPet: (petId: string) => void;
  closeFlagPet: () => void;

  managingUser: UserProfile | null;
  openManageUser: (uid: string) => void;
  closeManageUser: () => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

function formatClockStamp(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const { firebaseUser, profile, authLoading, profileLoading } = useAuth();
  const { pets } = usePets();

  const [feed, setFeed] = useState<UsersFeed>({
    key: null,
    users: EMPTY_USERS,
    error: null,
    ready: false,
  });
  const [subscriptionVersion, setSubscriptionVersion] = useState(0);

  const [recordsFilter, setRecordsFilter] = useState<RecordsFilter>('All');
  const [usersFilter, setUsersFilter] = useState<UsersFilter>('All');
  const [auditLogs, setAuditLogs] = useState<AdminAuditEntry[]>([]);

  const [inspectPetId, setInspectPetId] = useState<string | null>(null);
  const [flaggingPetId, setFlaggingPetId] = useState<string | null>(null);
  const [managingUserId, setManagingUserId] = useState<string | null>(null);

  const activeUid = firebaseUser?.uid ?? null;
  const isAdmin = profile?.role === 'admin';
  const expectedKey =
    !authLoading && !profileLoading && activeUid && isAdmin
      ? `${activeUid}:${subscriptionVersion}`
      : null;

  useEffect(() => {
    if (!expectedKey) {
      return;
    }

    let settled = false;
    const fallbackTimer = setTimeout(() => {
      if (!settled) {
        settled = true;
        setFeed((prev) =>
          prev.key === expectedKey ? prev : { key: expectedKey, users: EMPTY_USERS, error: null, ready: true }
        );
      }
    }, SERVER_WAIT_TIMEOUT_MS);

    const unsubscribe = subscribeToUsers(
      (nextUsers) => {
        settled = true;
        clearTimeout(fallbackTimer);
        setFeed({
          key: expectedKey,
          users: nextUsers,
          error: null,
          ready: true,
        });
      },
      (err) => {
        settled = true;
        clearTimeout(fallbackTimer);
        setFeed({
          key: expectedKey,
          users: EMPTY_USERS,
          error: err.message || 'Unable to load registered accounts from Firestore.',
          ready: true,
        });
      }
    );

    return () => {
      clearTimeout(fallbackTimer);
      unsubscribe();
    };
  }, [expectedKey]);

  const retryUsersSubscription = useCallback(() => {
    setSubscriptionVersion((v) => v + 1);
  }, []);

  const appendAudit = useCallback((category: AuditCategory, summary: string) => {
    const now = new Date();
    const entry: AdminAuditEntry = {
      id: `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
      category,
      summary,
      timestamp: formatClockStamp(now),
    };
    setAuditLogs((prev) => [entry, ...prev].slice(0, 30));
  }, []);

  const isFeedCurrent = expectedKey !== null && feed.key === expectedKey;
  const users = isFeedCurrent ? feed.users : EMPTY_USERS;
  const usersLoading =
    authLoading || profileLoading || (expectedKey !== null && (!isFeedCurrent || !feed.ready));
  const usersError = isFeedCurrent ? feed.error : null;

  const owners = useMemo(() => users.filter((u) => u.role !== 'admin'), [users]);

  const inspectPet = useMemo(
    () => (inspectPetId ? pets.find((p) => p.id === inspectPetId) ?? null : null),
    [inspectPetId, pets]
  );

  const flaggingPet = useMemo(
    () => (flaggingPetId ? pets.find((p) => p.id === flaggingPetId) ?? null : null),
    [flaggingPetId, pets]
  );

  const managingUser = useMemo(
    () => (managingUserId ? users.find((u) => u.uid === managingUserId) ?? null : null),
    [managingUserId, users]
  );

  const openInspectPet = useCallback((petId: string) => {
    setInspectPetId(petId);
  }, []);

  const closeInspectPet = useCallback(() => {
    setInspectPetId(null);
  }, []);

  const openFlagPet = useCallback((petId: string) => {
    setFlaggingPetId(petId);
  }, []);

  const closeFlagPet = useCallback(() => {
    setFlaggingPetId(null);
  }, []);

  const openManageUser = useCallback((uid: string) => {
    setManagingUserId(uid);
  }, []);

  const closeManageUser = useCallback(() => {
    setManagingUserId(null);
  }, []);

  const value = useMemo<AdminContextValue>(
    () => ({
      users,
      owners,
      usersLoading,
      usersError,
      retryUsersSubscription,
      recordsFilter,
      setRecordsFilter,
      usersFilter,
      setUsersFilter,
      auditLogs,
      appendAudit,
      inspectPet,
      openInspectPet,
      closeInspectPet,
      flaggingPet,
      openFlagPet,
      closeFlagPet,
      managingUser,
      openManageUser,
      closeManageUser,
    }),
    [
      users,
      owners,
      usersLoading,
      usersError,
      retryUsersSubscription,
      recordsFilter,
      usersFilter,
      auditLogs,
      appendAudit,
      inspectPet,
      openInspectPet,
      closeInspectPet,
      flaggingPet,
      openFlagPet,
      closeFlagPet,
      managingUser,
      openManageUser,
      closeManageUser,
    ]
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error('useAdmin must be used inside AdminProvider');
  }
  return ctx;
}
