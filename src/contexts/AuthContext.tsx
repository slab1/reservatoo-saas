import { createContext, ReactNode } from 'react';
import { UserType } from '../hooks/auth/types';

export interface AuthContextType {
  user: UserType | null;
  setUser: (user: UserType | null) => void;
  session: any;
  setSession: (session: any) => void;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  updateUserProfile: (profile: Partial<UserType> & { firstName?: string; lastName?: string }) => Promise<void>;
  isLoading: boolean;
  isUserDataLoading: boolean;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  setUser: () => {},
  session: null,
  setSession: () => {},
  login: async () => {},
  signup: async () => {},
  logout: async () => {},
  resetPassword: async () => {},
  updatePassword: async () => {},
  updateUserProfile: async () => {},
  isLoading: true,
  isUserDataLoading: false
});