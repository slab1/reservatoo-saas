import { UserRole } from '@/api/types';

export type UserType = {
  id: string;
  email: string;
  name: string;
  firstName?: string;
  lastName?: string;
  avatar_url?: string;
  role: UserRole;
  phone_number?: string;
  address?: string;
  reservations?: any[];
  createdAt?: string;
  is_admin?: boolean;
} | null;

export type UserDetailsType = UserType;
