
import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { profileApi } from '@/api/profile';
import { UserType } from '@/hooks/use-auth';

export const useAuthActions = (user: UserType, setUser: (user: UserType) => void) => {
  const login = useCallback(async (email: string, password: string) => {
    try {
      const { error, data } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      // User data will be set via the auth state change listener
    } catch (error: any) {
      throw new Error(error.message || 'Error logging in');
    }
  }, []);

  const signup = useCallback(async (name: string, email: string, password: string) => {
    try {
      const { error, data } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
          },
          emailRedirectTo: `${window.location.origin}/verify-email`,
        },
      });

      if (error) throw error;
      
      // Don't set user data immediately - wait for email verification
      if (data.user && !data.session) {
        // User was created but needs email verification
        console.log('User created, awaiting email verification');
      }
    } catch (error: any) {
      throw new Error(error.message || 'Error signing up');
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setUser(null);
    } catch (error: any) {
      toast.error('Error logging out');
      console.error('Logout error:', error.message);
    }
  }, [setUser]);

  const resetPassword = useCallback(async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
    } catch (error: any) {
      throw new Error(error.message || 'Error sending password reset email');
    }
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    try {
      const { error } = await supabase.auth.updateUser({
        password,
      });
      if (error) throw error;
    } catch (error: any) {
      throw new Error(error.message || 'Error updating password');
    }
  }, []);

  const updateUserProfile = useCallback(async (profile: Partial<UserType>) => {
    try {
      if (!user) throw new Error('No user logged in');

      // Update auth metadata
      const { error: authError } = await supabase.auth.updateUser({
        data: {
          full_name: profile.name,
          phone: profile.phone || null,
          address: profile.address,
        },
      });
      if (authError) throw authError;

      // Update profile in database
      if (profile.name) {
        const nameParts = profile.name.split(' ');
        const firstName = nameParts[0] || '';
        const lastName = nameParts.slice(1).join(' ') || '';
        
        await profileApi.update(user.id, {
          first_name: firstName,
          last_name: lastName,
          phone: profile.phone || '',
          email: user.email,
          id: user.id,
          address: profile.address || '',
          created_at: '',
          updated_at: ''
        });
      }

      // Update local user state
      setUser({
        ...user,
        ...profile,
      });

      toast.success('Profile updated successfully!');
    } catch (error: any) {
      toast.error('Error updating profile');
      console.error('Update profile error:', error.message);
      throw error;
    }
  }, [user, setUser]);

  return {
    login,
    signup,
    logout,
    resetPassword,
    updatePassword,
    updateUserProfile
  };
};
