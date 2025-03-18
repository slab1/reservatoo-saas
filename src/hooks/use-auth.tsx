
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Profile, UserRole } from '@/api/types';

type User = {
  id: string;
  name?: string;
  email: string;
  phone?: string;
  address?: string;
  role?: UserRole;
  reservations?: any[];
  createdAt: string;
};

type AuthContextType = {
  user: User | null;
  login: (email: string, password: string) => Promise<any>;
  signup: (name: string, email: string, password: string) => Promise<any>;
  logout: () => void;
  updateUserProfile: (data: Partial<User>) => Promise<any>;
  isLoading: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // Check if user is logged in
    const fetchUser = async () => {
      setIsLoading(true);

      try {
        // Get current session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          throw sessionError;
        }
        
        if (session) {
          // Get user data
          const { data: { user: authUser }, error: userError } = await supabase.auth.getUser();
          
          if (userError || !authUser) {
            throw userError || new Error('User not found');
          }
          
          // Get profile data
          const { data: profileData, error: profileError } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", authUser.id)
            .single();
            
          if (profileError) {
            throw profileError;
          }
          
          // Get user role
          const { data: roleData, error: roleError } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", authUser.id)
            .single();
            
          if (roleError) {
            console.warn('Could not fetch user role:', roleError.message);
          }
          
          setUser({
            id: authUser.id,
            email: authUser.email || '',
            name: profileData ? `${profileData.first_name} ${profileData.last_name}` : undefined,
            phone: profileData?.phone,
            role: roleData?.role || 'user',
            createdAt: profileData?.created_at,
          });
        }
      } catch (error) {
        console.error('Error fetching user:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUser();

    // Set up auth change listener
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

  const login = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) throw error;
      
      toast.success('Logged in successfully');
      return data;
    } catch (error: any) {
      toast.error(error.message || 'Failed to login');
      throw error;
    }
  };

  const signup = async (name: string, email: string, password: string) => {
    try {
      // Split name into first name and last name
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
      
      if (error) throw error;
      
      toast.success('Signed up successfully');
      return data;
    } catch (error: any) {
      toast.error(error.message || 'Failed to sign up');
      throw error;
    }
  };

  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setUser(null);
      toast.success('Logged out successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to logout');
    }
  };

  const updateUserProfile = async (data: Partial<User>) => {
    if (!user) throw new Error('Not authenticated');
    
    try {
      // Determine first name and last name if name is provided
      const profileData: Record<string, any> = {};
      
      if (data.name) {
        const nameParts = data.name.split(' ');
        profileData.first_name = nameParts[0];
        profileData.last_name = nameParts.length > 1 ? nameParts.slice(1).join(' ') : '';
      }
      
      if (data.phone) profileData.phone = data.phone;
      
      // Update profile
      const { data: updatedProfile, error } = await supabase
        .from("profiles")
        .update(profileData)
        .eq("id", user.id)
        .select()
        .single();
      
      if (error) throw error;
      
      // Update user state
      setUser({
        ...user,
        ...data,
      });
      
      toast.success('Profile updated successfully');
      return updatedProfile;
    } catch (error: any) {
      toast.error(error.message || 'Failed to update profile');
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
