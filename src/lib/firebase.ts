import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import * as FirebaseAuthModule from 'firebase/auth';
import { getAuth, initializeAuth, type Auth, type Persistence } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { Platform } from 'react-native';

// Static EXPO_PUBLIC_* references so Expo's bundler inlines them reliably.
const FIREBASE_ENV = {
  EXPO_PUBLIC_FIREBASE_API_KEY: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  EXPO_PUBLIC_FIREBASE_PROJECT_ID: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  EXPO_PUBLIC_FIREBASE_APP_ID: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
} as const;

const RAW_WEB_BASE_URL = (process.env.EXPO_PUBLIC_WEB_BASE_URL ?? '').trim();
const PLACEHOLDER_WEB_BASE_URL = 'https://kinmark.vercel.app';

function isMissingEnvValue(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length === 0 || trimmed.startsWith('your_');
}

export const missingFirebaseKeys: string[] = Object.entries(FIREBASE_ENV)
  .filter(([, value]) => isMissingEnvValue(value))
  .map(([key]) => key);

export const isFirebaseConfigured = missingFirebaseKeys.length === 0;

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;

type GetReactNativePersistenceFn = (storage: typeof ReactNativeAsyncStorage) => Persistence;

if (isFirebaseConfigured) {
  const firebaseConfig = {
    apiKey: FIREBASE_ENV.EXPO_PUBLIC_FIREBASE_API_KEY.trim(),
    authDomain: FIREBASE_ENV.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN.trim(),
    projectId: FIREBASE_ENV.EXPO_PUBLIC_FIREBASE_PROJECT_ID.trim(),
    storageBucket: FIREBASE_ENV.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET.trim(),
    messagingSenderId: FIREBASE_ENV.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID.trim(),
    appId: FIREBASE_ENV.EXPO_PUBLIC_FIREBASE_APP_ID.trim(),
  };

  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  db = getFirestore(app);

  if (Platform.OS === 'web') {
    auth = getAuth(app);
  } else {
    try {
      const getReactNativePersistence = (
        FirebaseAuthModule as unknown as {
          getReactNativePersistence?: GetReactNativePersistenceFn;
        }
      ).getReactNativePersistence;

      auth = getReactNativePersistence
        ? initializeAuth(app, {
            persistence: getReactNativePersistence(ReactNativeAsyncStorage),
          })
        : getAuth(app);
    } catch {
      // Fast Refresh re-runs module evaluation when Auth is already initialized.
      auth = getAuth(app);
    }
  }
}

export interface WebBaseUrlInfo {
  /** Always starts strictly with https:// with no trailing slash */
  effectiveBaseUrl: string;
  /** Raw env value configured by the user */
  configuredValue: string;
  /** Whether to show the non-blocking domain warning on the QR screen */
  needsDomainWarning: boolean;
  warningMessage: string;
}

export function getWebBaseUrlInfo(): WebBaseUrlInfo {
  if (!RAW_WEB_BASE_URL || RAW_WEB_BASE_URL.startsWith('your_')) {
    return {
      effectiveBaseUrl: PLACEHOLDER_WEB_BASE_URL,
      configuredValue: RAW_WEB_BASE_URL,
      needsDomainWarning: true,
      warningMessage:
        'EXPO_PUBLIC_WEB_BASE_URL is not configured yet. Deploy kinmark-web and set your live https:// domain in .env before printing collar tags.',
    };
  }

  const normalized = RAW_WEB_BASE_URL.replace(/\/+$/, '');
  const lower = normalized.toLowerCase();
  const isLocal = lower.includes('localhost') || lower.includes('127.0.0.1');
  const isHttps = lower.startsWith('https://');

  if (isLocal || !isHttps) {
    const httpsSafeFallback = isHttps
      ? normalized
      : lower.startsWith('http://') && !isLocal
        ? `https://${normalized.slice('http://'.length)}`
        : PLACEHOLDER_WEB_BASE_URL;

    return {
      effectiveBaseUrl: httpsSafeFallback,
      configuredValue: normalized,
      needsDomainWarning: true,
      warningMessage: isLocal
        ? `EXPO_PUBLIC_WEB_BASE_URL currently points to a local address (${normalized}). Replace it with your deployed https:// kinmark-web domain before printing collar tags.`
        : `EXPO_PUBLIC_WEB_BASE_URL must use https:// (${normalized}). Set your deployed https:// domain before printing collar tags.`,
    };
  }

  return {
    effectiveBaseUrl: normalized,
    configuredValue: normalized,
    needsDomainWarning: false,
    warningMessage: '',
  };
}

/**
 * Generates the exact HTTPS scan URL encoded into every dog's collar QR tag.
 * Always starts with https:// and never uses custom app schemes or JSON payloads.
 */
export function buildPetTagUrl(petId: string): string {
  const { effectiveBaseUrl } = getWebBaseUrlInfo();
  const cleanBase = effectiveBaseUrl.replace(/\/+$/, '');
  return `${cleanBase}/pet/${encodeURIComponent(petId)}`;
}

/**
 * Returns the configured kinmark-web origin for API requests (allows http://localhost during local dev).
 */
export function getWebApiBaseUrl(): string {
  if (!RAW_WEB_BASE_URL || RAW_WEB_BASE_URL.startsWith('your_')) {
    return PLACEHOLDER_WEB_BASE_URL;
  }
  return RAW_WEB_BASE_URL.replace(/\/+$/, '');
}

export { app, auth, db };
