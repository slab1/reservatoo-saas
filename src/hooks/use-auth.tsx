
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Profile, Reservation, UserRole } from '@/api/types';
import { handleApiError } from "@/api/utils";
import { profileApi } from '@/api/profile';
import { authApi } from '@/api/auth';
import { userRoleApi } from '@/api/userRole';

export type User = {
  id: string;
  name?: string;
  email: string;
  phone?: string;
  address?: string;
  role?: UserRole;
  reservations?: Reservation[];
  createdAt: string;
  first_name?: string;
  last_name?: string;
};

type AuthContextType = {
  user: User | null;
  login: (email: string, password: string) => Promise<User | null>;
  signup: (name: string, email: string, password: string) => Promise<User | null>;
  logout: () => void;
  updateUserProfile: (data: Partial<User>) => Promise<Profile | null>;
  isLoading: boolean;
  refreshUserData: () => Promise<void>;
  setUserRole: (userId: string, role: UserRole) => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Fix: Properly define AuthProvider as a React function component
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchUserData = async (authUser: any) => {
    try {
      const profileData = await profileApi.getById(authUser.id);
      const role = await authApi.getUserRole(authUser.id);
      
      const userData: User = {
        id: authUser.id,
        email: authUser.email || '',
        name: profileData ? `${profileData.first_name} ${profileData.last_name}` : undefined,
        phone: profileData?.phone,
        role: role || 'user',
        createdAt: profileData?.created_at,
        first_name: profileData?.first_name,
        last_name: profileData?.last_name
      };
      
      setUser(userData);
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  };

  const refreshUserData = async () => {
    if (!user) return;
    
    try {
      setIsLoading(true);
      const { data: { user: authUser }, error } = await supabase.auth.getUser();
      
      if (error || !authUser) {
        throw error || new Error('User not found');
      }
      
      await fetchUserData(authUser);
    } catch (error) {
      console.error('Error refreshing user data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const fetchUser = async () => {
      setIsLoading(true);

      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          throw sessionError;
        }
        
        if (session) {
          const { data: { user: authUser }, error: userError } = await supabase.auth.getUser();
          
          if (userError || !authUser) {
            throw userError || new Error('User not found');
          }
          
          await fetchUserData(authUser);
        }
      } catch (error) {
        console.error('Error fetching user:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session) {
        fetchUser();
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string): Promise<User | null> => {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) throw error || new Error("Login failed");

    const profileData = await profileApi.getById(data.user.id);
    const role = await authApi.getUserRole(data.user.id);

    const userData: User = {
      id: data.user.id,
      email: data.user.email || '',
      name: profileData ? `${profileData.first_name} ${profileData.last_name}` : undefined,
      phone: profileData?.phone,
      role: role || 'user',
      createdAt: profileData?.created_at,
      first_name: profileData?.first_name,
      last_name: profileData?.last_name,
    };

    setUser(userData);
    toast.success('Logged in successfully');
    return userData;
  } catch (error) {
    return handleApiError(error);
  }
};

const signup = async (name: string, email: string, password: string): Promise<User | null> => {
  try {
    const nameParts = name.split(' ');
    const firstName = nameParts[0];
    const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : '';

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          first_name: firstName,
          last_name: lastName,
        },
      },
    });

    if (error || !data.user) throw error || new Error('Signup failed');

    const profileData = await profileApi.getById(data.user.id);
    const role = await authApi.getUserRole(data.user.id);

    const userData: User = {
      id: data.user.id,
      email: data.user.email || '',
      name: `${firstName} ${lastName}`,
      phone: profileData?.phone,
      role: role || 'user',
      createdAt: profileData?.created_at,
      first_name: firstName,
      last_name: lastName,
    };

    setUser(userData);
    toast.success('Signed up successfully');
    return userData;
  } catch (error) {
    return handleApiError(error);
  }
};

  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setUser(null);
      toast.success('Logged out successfully');
    } catch (error) {
      return handleApiError(error);
    }
  };

  const updateUserProfile = async (data: Partial<User>) => {
    if (!user) throw new Error('Not authenticated');
    
    try {
      const profileData: Record<string, string> = {};
      
      if (data.name) {
        const nameParts = data.name.split(' ');
        profileData.first_name = nameParts[0];
        profileData.last_name = nameParts.length > 1 ? nameParts.slice(1).join(' ') : '';
      }
      
      if (data.phone) profileData.phone = data.phone;
      
      const { data: updatedProfile, error } = await supabase
        .from("profiles")
        .update(profileData)
        .eq("id", user.id)
        .select()
        .single();
      
      if (error) throw error;
      
      const updatedUser = {
        ...user,
        ...data,
        first_name: profileData.first_name || user.first_name,
        last_name: profileData.last_name || user.last_name
      };
      
      setUser(updatedUser);
      
      toast.success('Profile updated successfully');
      return updatedProfile;
   } catch (error) {
      return handleApiError(error);
    }
  };

  const setUserRole = async (userId: string, role: UserRole) => {
    try {
      await userRoleApi.updateRole(userId, role);
      if (userId === user?.id) {
        await refreshUserData();
      }
      toast.success(`User role updated to ${role}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update user role');
      throw error;
    }
  };

  const value = {
    user,
    login,
    signup,
    logout,
    updateUserProfile,
    isLoading,
    refreshUserData,
    setUserRole
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
