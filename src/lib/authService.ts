import * as Crypto from 'expo-crypto';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';

import { auth, db, getWebApiBaseUrl } from '@/lib/firebase';
import type { AccountStatus, UserProfile, UserRole } from '@/types/auth';

const USERS_COLLECTION = 'users';
const EMAIL_VERIFICATIONS_COLLECTION = 'email_verifications';
const OTP_EXPIRY_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const DEFAULT_ACCOUNTS = {
  'user@kinmark.app': {
    password: 'user123',
    username: 'user',
    firstName: 'User',
    lastName: '',
    phone: '+1 (555) 010-2026',
    role: 'user' as UserRole,
  },
  'admin@kinmark.app': {
    password: 'admin123',
    username: 'admin',
    firstName: 'Admin',
    lastName: '',
    phone: '+1 (555) 010-4400',
    role: 'admin' as UserRole,
  },
} as const;

function requireAuthAndDb() {
  if (!auth || !db) {
    throw new Error(
      'Firebase is not configured. Add your EXPO_PUBLIC_FIREBASE_* keys to kinmark-mobile/.env.'
    );
  }
  return { auth, db };
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asRole(value: unknown): UserRole {
  return value === 'admin' ? 'admin' : 'user';
}

function asAccountStatus(value: unknown, emailVerified: boolean): AccountStatus {
  if (value === 'Verified' || value === 'Pending' || value === 'Suspended') {
    return value;
  }
  return emailVerified ? 'Verified' : 'Pending';
}

function asTimestamp(value: unknown): Timestamp | null {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    return value as Timestamp;
  }
  return null;
}

export function mapDocToUserProfile(uid: string, data: DocumentData | undefined): UserProfile {
  const email = asString(data?.email, '');
  const emailPrefix = email.includes('@') ? email.split('@')[0] : 'member';
  const firstName = asString(data?.firstName, '').trim() || emailPrefix;
  const emailVerified = Boolean(data?.emailVerified);

  return {
    uid,
    username: asString(data?.username, emailPrefix).toLowerCase(),
    firstName,
    lastName: asString(data?.lastName, ''),
    phone: asString(data?.phone, ''),
    email,
    role: asRole(data?.role),
    accountStatus: asAccountStatus(data?.accountStatus, emailVerified),
    emailVerified,
    createdAt: asTimestamp(data?.createdAt),
  };
}

/**
 * Resolves login identifier ("user" -> "user@kinmark.app", "admin" -> "admin@kinmark.app",
 * or standard email address).
 */
export function resolveLoginIdentifier(identifier: string): string {
  const clean = identifier.trim().toLowerCase();
  if (clean === 'user') return 'user@kinmark.app';
  if (clean === 'admin') return 'admin@kinmark.app';
  return clean;
}

export function formatAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address or username ("user" / "admin").';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect username/email or password. Please try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase. Check your internet connection.';
    case 'auth/configuration-not-found':
      return 'Firebase Authentication is not enabled yet. In Firebase Console, open Build -> Authentication -> Get started, then enable Email/Password.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is disabled in Firebase Console. Enable it under Build -> Authentication -> Sign-in method.';
    case 'auth/invalid-api-key':
      return 'Invalid Firebase API key in kinmark-mobile/.env. Verify EXPO_PUBLIC_FIREBASE_API_KEY and restart Expo with npx expo start -c.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

type ProfileOverrides = {
  username?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  role?: UserRole;
  emailVerified?: boolean;
};

/**
 * Sign-up names must be known before Firebase fires `onAuthStateChanged` (which also calls
 * `ensureUserProfile`). Registering them by email avoids racing a nameless profile document.
 */
const pendingProfileOverrides = new Map<string, ProfileOverrides>();
const profileInflight = new Map<string, Promise<UserProfile>>();

export function registerPendingProfileOverrides(email: string, overrides: ProfileOverrides): void {
  pendingProfileOverrides.set(email.trim().toLowerCase(), overrides);
}

/**
 * Guarantees `users/{uid}` exists (deduplicated per uid so the auth listener and the sign-in
 * handler never write twice) and that the built-in default accounts always carry their role.
 */
export function ensureUserProfile(
  firebaseUser: User,
  overrides?: ProfileOverrides
): Promise<UserProfile> {
  const inflight = profileInflight.get(firebaseUser.uid);
  if (inflight) return inflight;

  const promise = ensureUserProfileInternal(firebaseUser, overrides).finally(() => {
    profileInflight.delete(firebaseUser.uid);
    if (firebaseUser.email) {
      pendingProfileOverrides.delete(firebaseUser.email.trim().toLowerCase());
    }
  });
  profileInflight.set(firebaseUser.uid, promise);
  return promise;
}

async function ensureUserProfileInternal(
  firebaseUser: User,
  explicitOverrides?: ProfileOverrides
): Promise<UserProfile> {
  const { db: firestore } = requireAuthAndDb();
  const userRef = doc(firestore, USERS_COLLECTION, firebaseUser.uid);
  const email = (firebaseUser.email ?? '').trim().toLowerCase();
  const emailPrefix = email.includes('@') ? email.split('@')[0] : 'member';
  const overrides: ProfileOverrides = {
    ...pendingProfileOverrides.get(email),
    ...explicitOverrides,
  };

  const presetForEmail =
    email in DEFAULT_ACCOUNTS
      ? DEFAULT_ACCOUNTS[email as keyof typeof DEFAULT_ACCOUNTS]
      : undefined;

  const existing = await getDoc(userRef);

  if (existing.exists()) {
    const data = existing.data() ?? {};

    // Default `admin` / `user` accounts must never resolve to a mismatched role or missing phone.
    if (
      presetForEmail &&
      (data.role !== presetForEmail.role ||
        !asString(data.firstName).trim() ||
        !asString(data.phone).trim())
    ) {
      const patch = {
        uid: firebaseUser.uid,
        username: asString(data.username).trim() || presetForEmail.username,
        firstName: asString(data.firstName).trim() || presetForEmail.firstName,
        lastName: asString(data.lastName, presetForEmail.lastName),
        phone: asString(data.phone).trim() || presetForEmail.phone,
        email,
        role: presetForEmail.role,
        emailVerified: true,
      };
      await setDoc(userRef, patch, { merge: true });
      return mapDocToUserProfile(firebaseUser.uid, { ...data, ...patch });
    }

    return mapDocToUserProfile(firebaseUser.uid, data);
  }

  const defaultPreset =
    email in DEFAULT_ACCOUNTS
      ? DEFAULT_ACCOUNTS[email as keyof typeof DEFAULT_ACCOUNTS]
      : undefined;

  const displayNameParts = (firebaseUser.displayName ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const firstName =
    overrides?.firstName?.trim() ||
    defaultPreset?.firstName ||
    displayNameParts[0] ||
    emailPrefix;

  const lastName =
    overrides?.lastName?.trim() ??
    defaultPreset?.lastName ??
    (displayNameParts.length > 1 ? displayNameParts.slice(1).join(' ') : '');

  const phone = overrides?.phone?.trim() ?? defaultPreset?.phone ?? '';

  const username = (
    overrides?.username?.trim() ||
    defaultPreset?.username ||
    emailPrefix
  ).toLowerCase();

  const role: UserRole = overrides?.role ?? defaultPreset?.role ?? 'user';
  const emailVerified = Boolean(overrides?.emailVerified ?? firebaseUser.emailVerified);

  await setDoc(userRef, {
    uid: firebaseUser.uid,
    username,
    firstName,
    lastName,
    phone,
    email,
    role,
    accountStatus: emailVerified ? 'Verified' : 'Pending',
    emailVerified,
    createdAt: serverTimestamp(),
  });

  return {
    uid: firebaseUser.uid,
    username,
    firstName,
    lastName,
    phone,
    email,
    role,
    accountStatus: emailVerified ? 'Verified' : 'Pending',
    emailVerified,
    createdAt: null,
  };
}

/**
 * Signs in with username ("user" / "admin") or email.
 * Auto-bootstraps default user/admin accounts on a fresh Firebase project when using
 * user/user123 or admin/admin123.
 */
export async function signInWithIdentifier(identifier: string, password: string): Promise<UserProfile> {
  const { auth: firebaseAuth } = requireAuthAndDb();
  const resolvedEmail = resolveLoginIdentifier(identifier);

  if (!resolvedEmail || !password) {
    throw new Error('Enter your username or email and password.');
  }

  try {
    const credential = await signInWithEmailAndPassword(firebaseAuth, resolvedEmail, password);
    return await ensureUserProfile(credential.user);
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
    const isMissingOrInvalid =
      code === 'auth/user-not-found' || code === 'auth/invalid-credential';

    const defaultAccount =
      resolvedEmail in DEFAULT_ACCOUNTS
        ? DEFAULT_ACCOUNTS[resolvedEmail as keyof typeof DEFAULT_ACCOUNTS]
        : undefined;

    if (isMissingOrInvalid && defaultAccount && password === defaultAccount.password) {
      try {
        const created = await createUserWithEmailAndPassword(
          firebaseAuth,
          resolvedEmail,
          password
        );
        await updateProfile(created.user, { displayName: defaultAccount.firstName }).catch(() => { });
        return await ensureUserProfile(created.user, {
          username: defaultAccount.username,
          firstName: defaultAccount.firstName,
          lastName: defaultAccount.lastName,
          role: defaultAccount.role,
          emailVerified: true,
        });
      } catch (bootstrapErr) {
        const bootstrapCode =
          bootstrapErr && typeof bootstrapErr === 'object' && 'code' in bootstrapErr
            ? String((bootstrapErr as { code: unknown }).code)
            : '';

        if (bootstrapCode === 'auth/email-already-in-use') {
          throw new Error(formatAuthError(err));
        }
        throw new Error(formatAuthError(bootstrapErr));
      }
    }

    throw new Error(formatAuthError(err));
  }
}

function generateSixDigitOtp(): string {
  const bytes = Crypto.getRandomValues(new Uint32Array(1));
  const num = 100000 + (bytes[0] % 900000);
  return String(num);
}

function generateHexSalt(): string {
  const bytes = Crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function hashOtp(salt: string, code: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${code}`);
}

/**
 * Generates a 6-digit OTP, stores its salted SHA-256 hash in Firestore `email_verifications/{email}`,
 * and triggers kinmark-web's `/api/send-verification-code` Vercel serverless function.
 */
export async function requestEmailVerificationCode(params: {
  firstName: string;
  lastName: string;
  email: string;
}): Promise<void> {
  const { db: firestore } = requireAuthAndDb();
  const normalizedEmail = params.email.trim().toLowerCase();

  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Please enter a valid email address.');
  }

  const code = generateSixDigitOtp();
  const salt = generateHexSalt();
  const codeHash = await hashOtp(salt, code);
  const expiresAt = Timestamp.fromMillis(Date.now() + OTP_EXPIRY_MS);

  const verificationRef = doc(firestore, EMAIL_VERIFICATIONS_COLLECTION, normalizedEmail);
  await setDoc(verificationRef, {
    email: normalizedEmail,
    codeHash,
    salt,
    expiresAt,
    attempts: 0,
    createdAt: serverTimestamp(),
  });

  const apiBase = getWebApiBaseUrl();
  const endpoint = `${apiBase}/api/send-verification-code`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: normalizedEmail,
        code,
        firstName: params.firstName.trim(),
      }),
    });
  } catch {
    throw new Error(
      `Could not reach ${endpoint}. Ensure kinmark-web is deployed and EXPO_PUBLIC_WEB_BASE_URL is set in kinmark-mobile/.env.`
    );
  }

  if (!response.ok) {
    let serverMessage = `Email verification service returned HTTP ${response.status}.`;
    try {
      const json = (await response.json()) as { error?: string };
      if (json?.error) serverMessage = json.error;
    } catch {
      // Ignore JSON parse fallback
    }
    throw new Error(serverMessage);
  }
}

/**
 * Verifies the 6-digit OTP against Firestore `email_verifications/{email}`, creates the Firebase
 * Auth account + `users/{uid}` document, and deletes the used OTP record.
 */
export async function verifyEmailCodeAndCreateAccount(params: {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  password: string;
  code: string;
}): Promise<UserProfile> {
  const { auth: firebaseAuth, db: firestore } = requireAuthAndDb();
  const normalizedEmail = params.email.trim().toLowerCase();
  const cleanCode = params.code.trim();

  if (!/^\d{6}$/.test(cleanCode)) {
    throw new Error('Enter the 6-digit numeric code sent to your email.');
  }

  const verificationRef = doc(firestore, EMAIL_VERIFICATIONS_COLLECTION, normalizedEmail);
  const snap = await getDoc(verificationRef);

  if (!snap.exists()) {
    throw new Error('No active verification code found. Tap "Resend Code" to request a new one.');
  }

  const data = snap.data() ?? {};
  const expiresAt = asTimestamp(data.expiresAt);
  const attempts = typeof data.attempts === 'number' ? data.attempts : 0;
  const salt = asString(data.salt, '');
  const expectedHash = asString(data.codeHash, '');

  if (!expiresAt || expiresAt.toMillis() < Date.now()) {
    await deleteDoc(verificationRef).catch(() => { });
    throw new Error('This verification code has expired. Tap "Resend Code" for a new one.');
  }

  if (attempts >= MAX_OTP_ATTEMPTS) {
    throw new Error('Too many incorrect attempts. Tap "Resend Code" to generate a fresh code.');
  }

  const candidateHash = await hashOtp(salt, cleanCode);
  if (candidateHash !== expectedHash) {
    const nextAttempts = attempts + 1;
    await updateDoc(verificationRef, { attempts: nextAttempts }).catch(() => { });
    const remaining = Math.max(0, MAX_OTP_ATTEMPTS - nextAttempts);
    throw new Error(
      remaining > 0
        ? `Invalid verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
        : 'Too many incorrect attempts. Tap "Resend Code" for a new code.'
    );
  }

  registerPendingProfileOverrides(normalizedEmail, {
    username: normalizedEmail.split('@')[0],
    firstName: params.firstName.trim(),
    lastName: params.lastName.trim(),
    phone: params.phone.trim(),
    role: 'user',
    emailVerified: true,
  });

  let createdUser: User;
  try {
    const credential = await createUserWithEmailAndPassword(
      firebaseAuth,
      normalizedEmail,
      params.password
    );
    createdUser = credential.user;
  } catch (err) {
    throw new Error(formatAuthError(err));
  }

  const fullName = `${params.firstName.trim()} ${params.lastName.trim()}`.trim();
  if (fullName) {
    await updateProfile(createdUser, { displayName: fullName }).catch(() => { });
  }

  const profile = await ensureUserProfile(createdUser, {
    username: normalizedEmail.split('@')[0],
    firstName: params.firstName.trim(),
    lastName: params.lastName.trim(),
    phone: params.phone.trim(),
    role: 'user',
    emailVerified: true,
  });

  await deleteDoc(verificationRef).catch(() => { });
  return profile;
}

export function subscribeToUserProfile(
  uid: string,
  onUpdate: (profile: UserProfile | null) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const { db: firestore } = requireAuthAndDb();
  return onSnapshot(
    doc(firestore, USERS_COLLECTION, uid),
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      onUpdate(mapDocToUserProfile(uid, snap.data()));
    },
    (err) => {
      onError(err);
    }
  );
}

/**
 * Admin-only live list of every registered account (`users` collection).
 * Ignores empty cache-only snapshots until the first server-confirmed response arrives.
 */
export function subscribeToUsers(
  onUpdate: (users: UserProfile[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const { db: firestore } = requireAuthAndDb();
  return onSnapshot(
    collection(firestore, USERS_COLLECTION),
    { includeMetadataChanges: true },
    (snap) => {
      if (snap.metadata.fromCache && snap.empty) return;
      const users = snap.docs.map((d) => mapDocToUserProfile(d.id, d.data()));
      const createdMs = (u: UserProfile) => u.createdAt?.toMillis() ?? Date.now();
      users.sort((a, b) => createdMs(b) - createdMs(a));
      onUpdate(users);
    },
    (err) => {
      onError(err);
    }
  );
}

export async function adminUpdateOwnerAccount(
  uid: string,
  updates: {
    firstName?: string;
    lastName?: string;
    phone?: string;
    accountStatus?: AccountStatus;
  }
): Promise<void> {
  const { db: firestore } = requireAuthAndDb();
  const payload: Record<string, unknown> = {};
  if (typeof updates.firstName === 'string') {
    const cleanFirst = updates.firstName.trim();
    if (!cleanFirst) throw new Error('First name cannot be empty.');
    payload.firstName = cleanFirst;
  }
  if (typeof updates.lastName === 'string') {
    payload.lastName = updates.lastName.trim();
  }
  if (typeof updates.phone === 'string') {
    payload.phone = updates.phone.trim();
  }
  if (updates.accountStatus) {
    payload.accountStatus = updates.accountStatus;
  }

  if (Object.keys(payload).length === 0) return;
  await updateDoc(doc(firestore, USERS_COLLECTION, uid), payload);
}

export async function sendOwnerPasswordReset(email: string): Promise<void> {
  const { auth: firebaseAuth } = requireAuthAndDb();
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) {
    throw new Error('This account does not have an email address.');
  }
  try {
    await sendPasswordResetEmail(firebaseAuth, cleanEmail);
  } catch (err) {
    throw new Error(formatAuthError(err));
  }
}

export async function changeCurrentUserPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const { auth: firebaseAuth } = requireAuthAndDb();
  const currentUser = firebaseAuth.currentUser;
  if (!currentUser || !currentUser.email) {
    throw new Error('You must be signed in with an email/password account.');
  }
  if (newPassword.length < 8) {
    throw new Error('New password must be at least 8 characters long.');
  }
  if (newPassword === currentPassword) {
    throw new Error('New password must differ from your current password.');
  }

  try {
    const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
    await reauthenticateWithCredential(currentUser, credential);
    await updatePassword(currentUser, newPassword);
  } catch (err) {
    throw new Error(formatAuthError(err));
  }
}

export async function updateUserProfileDetails(
  uid: string,
  details: { firstName: string; lastName: string; phone: string }
): Promise<void> {
  const { auth: firebaseAuth, db: firestore } = requireAuthAndDb();
  const cleanFirst = details.firstName.trim();
  const cleanLast = details.lastName.trim();
  const cleanPhone = details.phone.trim();

  if (!cleanFirst) {
    throw new Error('First name cannot be empty.');
  }

  await updateDoc(doc(firestore, USERS_COLLECTION, uid), {
    firstName: cleanFirst,
    lastName: cleanLast,
    phone: cleanPhone,
  });

  if (firebaseAuth.currentUser && firebaseAuth.currentUser.uid === uid) {
    const displayName = `${cleanFirst} ${cleanLast}`.trim();
    await updateProfile(firebaseAuth.currentUser, { displayName }).catch(() => { });
  }
}

export async function signOutUser(): Promise<void> {
  const { auth: firebaseAuth } = requireAuthAndDb();
  await signOut(firebaseAuth);
}
