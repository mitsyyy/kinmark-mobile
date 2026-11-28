import type { Timestamp } from 'firebase/firestore';

export type PetStatus = 'lost' | 'safe';

export interface PetRecord {
  id: string;
  name: string;
  breed: string;
  colorMarkings: string;
  ageSize: string;
  photoData: string;
  status: PetStatus;
  notes: string;
  ownerName: string;
  ownerPhone: string;
  ownerId: string;
  ownerEmail: string;
  hidePhoneWhenSafe: boolean;
  flagged: boolean;
  flagReason: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface PetFormValues {
  name: string;
  breed: string;
  colorMarkings: string;
  ageSize: string;
  photoData: string;
  status: PetStatus;
  notes: string;
  ownerName: string;
  ownerPhone: string;
  hidePhoneWhenSafe: boolean;
}
