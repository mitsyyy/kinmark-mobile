import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

import { useAuth } from '@/context/AuthContext';
import { isFirebaseConfigured, missingFirebaseKeys } from '@/lib/firebase';
import { subscribeToPets } from '@/lib/petsService';
import type { PetRecord } from '@/types/pet';

export interface ToastMessage {
  title: string;
  detail: string;
  tone?: 'default' | 'error';
}

interface PetsContextValue {
  pets: PetRecord[];
  /**
   * True while auth, the user profile (role) OR the first server-confirmed pets snapshot is
   * still pending. UI must render a skeleton — never an empty state — while this is true.
   */
  loading: boolean;
  error: string | null;
  isConfigured: boolean;
  missingKeys: string[];
  toast: ToastMessage | null;
  showToast: (title: string, detail: string, tone?: 'default' | 'error') => void;
  clearToast: () => void;
  retrySubscription: () => void;
}

interface PetsFeed {
  key: string | null;
  pets: PetRecord[];
  error: string | null;
  ready: boolean;
}

const EMPTY_PETS: PetRecord[] = [];
const SERVER_WAIT_TIMEOUT_MS = 15000;

const PetsContext = createContext<PetsContextValue | null>(null);

export function PetsProvider({ children }: { children: React.ReactNode }) {
  const { firebaseUser, profile, authLoading, profileLoading } = useAuth();
  const [feed, setFeed] = useState<PetsFeed>({ key: null, pets: EMPTY_PETS, error: null, ready: false });
  const [subscriptionVersion, setSubscriptionVersion] = useState(0);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (title: string, detail: string, tone: 'default' | 'error' = 'default') => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToast({ title, detail, tone });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, 3800);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const activeUid = firebaseUser?.uid ?? null;
  const activeRole = profile?.role ?? null;

  // A subscription only exists once the signed-in user AND their role are both known.
  const subKey =
    isFirebaseConfigured && activeUid && activeRole
      ? `${activeUid}:${activeRole}:${subscriptionVersion}`
      : null;

  useEffect(() => {
    if (!subKey || !activeUid || !activeRole) {
      Promise.resolve().then(() => {
        setFeed({ key: null, pets: EMPTY_PETS, error: null, ready: false });
      });
      return;
    }

    let unsubscribe: (() => void) | null = null;

    const timeout = setTimeout(() => {
      setFeed((prev) =>
        prev.key === subKey && prev.ready
          ? prev
          : {
              key: subKey,
              pets: EMPTY_PETS,
              error:
                'Still waiting for Firestore to respond. Check your connection and retry.',
              ready: true,
            }
      );
    }, SERVER_WAIT_TIMEOUT_MS);

    try {
      unsubscribe = subscribeToPets(
        { uid: activeUid, role: activeRole },
        (nextPets) => {
          clearTimeout(timeout);
          setFeed({ key: subKey, pets: nextPets, error: null, ready: true });
        },
        (err) => {
          clearTimeout(timeout);
          setFeed({
            key: subKey,
            pets: EMPTY_PETS,
            error:
              err.message ||
              'Unable to connect to Firestore. Verify your Firebase config and security rules.',
            ready: true,
          });
        }
      );
    } catch (err) {
      clearTimeout(timeout);
      const message =
        err instanceof Error ? err.message : 'Unable to initialize Firestore listener.';
      Promise.resolve().then(() => {
        setFeed({ key: subKey, pets: EMPTY_PETS, error: message, ready: true });
      });
    }

    return () => {
      clearTimeout(timeout);
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [subKey, activeUid, activeRole]);

  const retrySubscription = useCallback(() => {
    if (!isFirebaseConfigured) return;
    setSubscriptionVersion((v) => v + 1);
  }, []);

  const feedIsCurrent = subKey !== null && feed.key === subKey;
  const petsLoading = subKey !== null && !(feedIsCurrent && feed.ready);
  const loading = authLoading || profileLoading || petsLoading;

  return (
    <PetsContext.Provider
      value={{
        pets: feedIsCurrent ? feed.pets : EMPTY_PETS,
        loading,
        error: feedIsCurrent ? feed.error : null,
        isConfigured: isFirebaseConfigured,
        missingKeys: missingFirebaseKeys,
        toast,
        showToast,
        clearToast,
        retrySubscription,
      }}>
      {children}
    </PetsContext.Provider>
  );
}

export function usePets(): PetsContextValue {
  const ctx = useContext(PetsContext);
  if (!ctx) {
    throw new Error('usePets must be used inside PetsProvider');
  }
  return ctx;
}
