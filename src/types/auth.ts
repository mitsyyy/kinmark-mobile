import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'user' | 'admin';
export type AccountStatus = 'Verified' | 'Pending' | 'Suspended';

export interface UserProfile {
  uid: string;
  username: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  role: UserRole;
  accountStatus: AccountStatus;
  emailVerified: boolean;
  createdAt: Timestamp | null;
}

export interface PendingSignupData {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  password: string;
}
