import { onAuthStateChanged, type User } from 'firebase/auth';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

import { ensureUserProfile, signOutUser, subscribeToUserProfile } from '@/lib/authService';
import { auth, isFirebaseConfigured, missingFirebaseKeys } from '@/lib/firebase';
import type { PendingSignupData, UserProfile } from '@/types/auth';

interface AuthContextValue {
  firebaseUser: User | null;
  /** Always the profile of `firebaseUser` (never a stale previous account), or null while loading. */
  profile: UserProfile | null;
  /** True until Firebase has restored (or ruled out) a persisted session. */
  authLoading: boolean;
  /** True while a signed-in user's `users/{uid}` document (and role) is still resolving. */
  profileLoading: boolean;
  isConfigured: boolean;
  missingKeys: string[];
  pendingSignup: PendingSignupData | null;
  setPendingSignup: (data: PendingSignupData | null) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [rawProfile, setRawProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isFirebaseConfigured);
  const [pendingSignup, setPendingSignup] = useState<PendingSignupData | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      return;
    }

    const firebaseAuth = auth;
    let profileUnsub: (() => void) | null = null;
    let active = true;

    const authUnsub = onAuthStateChanged(firebaseAuth, (nextUser) => {
      if (profileUnsub) {
        profileUnsub();
        profileUnsub = null;
      }

      if (!active) return;

      if (!nextUser) {
        setFirebaseUser(null);
        setRawProfile(null);
        setAuthLoading(false);
        return;
      }

      // The user is known immediately, but the role is NOT: `profile` stays null (and
      // `profileLoading` true) until `users/{uid}` has been read from Firestore.
      setFirebaseUser(nextUser);
      setAuthLoading(false);

      ensureUserProfile(nextUser)
        .then((ensured) => {
          if (active && firebaseAuth.currentUser?.uid === nextUser.uid) {
            setRawProfile(ensured);
          }
        })
        .catch(() => {
          // Firestore unreachable or blocked by rules: resolve with a minimal identity so the
          // UI never hangs forever. The live listener below corrects it once data arrives.
          if (active && firebaseAuth.currentUser?.uid === nextUser.uid) {
            const email = (nextUser.email ?? '').toLowerCase();
            const prefix = email.includes('@') ? email.split('@')[0] : 'member';
            setRawProfile({
              uid: nextUser.uid,
              username: prefix,
              firstName: nextUser.displayName?.split(' ')[0] || prefix,
              lastName: '',
              phone: '',
              email,
              role: email === 'admin@kinmark.app' ? 'admin' : 'user',
              accountStatus: nextUser.emailVerified ? 'Verified' : 'Pending',
              emailVerified: nextUser.emailVerified,
              createdAt: null,
            });
          }
        })
        .finally(() => {
          if (!active || firebaseAuth.currentUser?.uid !== nextUser.uid) return;
          profileUnsub = subscribeToUserProfile(
            nextUser.uid,
            (liveProfile) => {
              if (active && liveProfile) {
                setRawProfile(liveProfile);
              }
            },
            () => {
              // Keep the ensured profile if the snapshot listener errors.
            }
          );
        });
    });

    return () => {
      active = false;
      authUnsub();
      if (profileUnsub) {
        profileUnsub();
      }
    };
  }, []);

  const handleSignOut = useCallback(async () => {
    setPendingSignup(null);
    setRawProfile(null);
    setFirebaseUser(null);
    await signOutUser();
  }, []);

  const profile =
    firebaseUser && rawProfile && rawProfile.uid === firebaseUser.uid ? rawProfile : null;
  const profileLoading = Boolean(firebaseUser) && !profile;

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        authLoading,
        profileLoading,
        isConfigured: isFirebaseConfigured,
        missingKeys: missingFirebaseKeys,
        pendingSignup,
        setPendingSignup,
        signOut: handleSignOut,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
