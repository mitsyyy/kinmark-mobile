import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';

import { db } from '@/lib/firebase';
import type { UserRole } from '@/types/auth';
import type { PetFormValues, PetRecord, PetStatus } from '@/types/pet';

const PETS_COLLECTION = 'pets';

function requireDb() {
  if (!db) {
    throw new Error(
      'Firebase Firestore is not configured. Add your EXPO_PUBLIC_FIREBASE_* keys to kinmark-mobile/.env.'
    );
  }
  return db;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asStatus(value: unknown): PetStatus {
  return value === 'lost' ? 'lost' : 'safe';
}

function asTimestamp(value: unknown): Timestamp | null {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    return value as Timestamp;
  }
  return null;
}

/**
 * Strictly sanitizes write payloads so Firestore never receives `undefined` fields.
 */
export function sanitizePetPayload(input: PetFormValues) {
  return {
    name: asString(input.name).trim(),
    breed: asString(input.breed).trim(),
    colorMarkings: asString(input.colorMarkings).trim(),
    ageSize: asString(input.ageSize).trim(),
    photoData: asString(input.photoData).trim(),
    status: asStatus(input.status),
    notes: asString(input.notes).trim(),
    ownerName: asString(input.ownerName).trim(),
    ownerPhone: asString(input.ownerPhone).trim(),
    hidePhoneWhenSafe: Boolean(input.hidePhoneWhenSafe),
  };
}

function mapSnapshotToPet(snapshot: QueryDocumentSnapshot<DocumentData>): PetRecord {
  const data = snapshot.data() ?? {};
  return {
    id: snapshot.id,
    name: asString(data.name, 'Unnamed Dog'),
    breed: asString(data.breed, ''),
    colorMarkings: asString(data.colorMarkings, ''),
    ageSize: asString(data.ageSize, ''),
    photoData: asString(data.photoData, ''),
    status: asStatus(data.status),
    notes: asString(data.notes, ''),
    ownerName: asString(data.ownerName, ''),
    ownerPhone: asString(data.ownerPhone, ''),
    ownerId: asString(data.ownerId, ''),
    ownerEmail: asString(data.ownerEmail, ''),
    hidePhoneWhenSafe: Boolean(data.hidePhoneWhenSafe),
    flagged: Boolean(data.flagged),
    flagReason: asString(data.flagReason, ''),
    createdAt: asTimestamp(data.createdAt),
    updatedAt: asTimestamp(data.updatedAt),
  };
}

function sortByCreatedDesc(items: PetRecord[]): PetRecord[] {
  return [...items].sort((a, b) => {
    const aMs = a.createdAt?.toMillis() ?? Date.now();
    const bMs = b.createdAt?.toMillis() ?? Date.now();
    return bMs - aMs;
  });
}

/**
 * Role-aware real-time subscription with strict per-user isolation:
 * - Admin (`role === 'admin'`): listens to every dog document in `pets`.
 * - Regular user (`role === 'user'`): listens ONLY to documents where `ownerId == uid`
 *   (no global or unowned fallback — a newly registered account always starts with 0 dogs).
 *
 * Queries omit `orderBy` and sort client-side so docs missing `createdAt` are never dropped
 * and no composite index is required. Empty cache-only snapshots are ignored until the server
 * confirms the result so the UI never flashes "No Dogs Registered Yet" while loading.
 */
export function subscribeToPets(
  params: { uid: string; role: UserRole },
  onUpdate: (pets: PetRecord[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const petsCollection = collection(firestore, PETS_COLLECTION);

  const targetQuery =
    params.role === 'admin'
      ? petsCollection
      : query(petsCollection, where('ownerId', '==', params.uid));

  return onSnapshot(
    targetQuery,
    { includeMetadataChanges: true },
    (snapshot) => {
      if (snapshot.metadata.fromCache && snapshot.empty) return;
      onUpdate(sortByCreatedDesc(snapshot.docs.map(mapSnapshotToPet)));
    },
    (err) => {
      onError(err);
    }
  );
}

export async function createPet(
  values: PetFormValues,
  owner: { uid: string; email: string }
): Promise<string> {
  const firestore = requireDb();
  const payload = sanitizePetPayload(values);
  if (!payload.name || !payload.ownerName || !payload.ownerPhone) {
    throw new Error('Dog name, owner name, and owner phone are required.');
  }

  const ownerUid = asString(owner.uid).trim();
  if (!ownerUid) {
    throw new Error('You must be signed in to register a dog.');
  }

  const ref = await addDoc(collection(firestore, PETS_COLLECTION), {
    ...payload,
    ownerId: ownerUid,
    ownerEmail: asString(owner.email).trim().toLowerCase(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updatePet(
  petId: string,
  values: PetFormValues,
  ownerFallback?: { uid: string; email: string }
): Promise<void> {
  const firestore = requireDb();
  const payload = sanitizePetPayload(values);
  if (!payload.name || !payload.ownerName || !payload.ownerPhone) {
    throw new Error('Dog name, owner name, and owner phone are required.');
  }

  const updateFields: Record<string, unknown> = {
    ...payload,
    updatedAt: serverTimestamp(),
  };

  if (ownerFallback?.uid) {
    updateFields.ownerId = ownerFallback.uid.trim();
  }
  if (ownerFallback?.email) {
    updateFields.ownerEmail = ownerFallback.email.trim().toLowerCase();
  }

  await updateDoc(doc(firestore, PETS_COLLECTION, petId), updateFields);
}

export async function updatePetStatus(petId: string, status: PetStatus): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, PETS_COLLECTION, petId), {
    status: asStatus(status),
    updatedAt: serverTimestamp(),
  });
}

export async function updatePetFlag(
  petId: string,
  flagged: boolean,
  flagReason = ''
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, PETS_COLLECTION, petId), {
    flagged: Boolean(flagged),
    flagReason: flagged ? asString(flagReason).trim() || 'Flagged by administrator for review' : '',
    updatedAt: serverTimestamp(),
  });
}

export async function deletePet(petId: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, PETS_COLLECTION, petId));
}

/**
 * One-tap Firestore seeder used only when the signed-in user's ledger has 0 documents.
 * Writes 3 realistic dog profiles (1 lost, 2 safe) owned strictly by `owner.uid`.
 */
export async function populateSampleDogs(owner: {
  uid: string;
  email: string;
  displayName?: string;
  phone?: string;
}): Promise<void> {
  const firestore = requireDb();
  const ownerUid = asString(owner.uid).trim();
  if (!ownerUid) {
    throw new Error('You must be signed in to populate sample dogs.');
  }

  const batch = writeBatch(firestore);
  const petsCol = collection(firestore, PETS_COLLECTION);
  const defaultPhone = asString(owner.phone).trim() || '+1 (555) 010-2026';
  const defaultName = owner.displayName?.trim() || 'Kinmark Member';

  const sampleProfiles: PetFormValues[] = [
    {
      name: 'Barnaby',
      breed: 'Basset Hound Mix',
      colorMarkings:
        'Cream, chestnut & charcoal; white patch on left ear, freckled muzzle, riveted brass collar',
      ageSize: '4 yrs · Medium (48 lbs)',
      photoData: '',
      status: 'lost',
      notes:
        'Gentle and food-motivated; answers softly to "Barney". Do not chase—kneel calmly and offer treats.',
      ownerName: defaultName,
      ownerPhone: defaultPhone,
      hidePhoneWhenSafe: false,
    },
    {
      name: 'Juniper',
      breed: 'Australian Shepherd Mix',
      colorMarkings:
        'Merle taupe, ivory & espresso; one pale gold iris, braided leather collar with brass disc',
      ageSize: '3 yrs · Medium (42 lbs)',
      photoData: '',
      status: 'safe',
      notes:
        'Mild poultry allergy—please feed grain-free treats only. Very friendly with neighbors and children.',
      ownerName: defaultName,
      ownerPhone: defaultPhone,
      hidePhoneWhenSafe: true,
    },
    {
      name: 'Rufus',
      breed: 'Wirehaired Terrier',
      colorMarkings:
        'Wheaten gold & taupe; bushy ivory eyebrows, carmine canvas harness, tiny scar above right brow',
      ageSize: '6 yrs · Small (21 lbs)',
      photoData: '',
      status: 'safe',
      notes:
        'Startles at loud delivery trucks. Loves squeaky toys and sits immediately for praise.',
      ownerName: defaultName,
      ownerPhone: defaultPhone,
      hidePhoneWhenSafe: false,
    },
  ];

  for (const profile of sampleProfiles) {
    const newDocRef = doc(petsCol);
    batch.set(newDocRef, {
      ...sanitizePetPayload(profile),
      ownerId: ownerUid,
      ownerEmail: asString(owner.email).trim().toLowerCase(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();
}
