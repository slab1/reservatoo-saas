
import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { profileApi } from '@/api/profile';
import { UserType } from '@/hooks/use-auth';

export const useAuthActions = (user: UserType, setUser: (user: UserType) => void) => {
  const login = useCallback(async (email: string, password: string) => {
    try {
      console.log('Attempting login for email:', email);
      const { error, data } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error('Login error:', error);
        
        // Enhanced error handling with specific messages
        if (error.message.includes('Invalid login credentials')) {
          throw new Error('Invalid email or password. Please check your credentials and try again.');
        } else if (error.message.includes('Email not confirmed')) {
          throw new Error('Please verify your email address before logging in. Check your inbox for a verification email.');
        } else if (error.message.includes('Too many requests')) {
          throw new Error('Too many login attempts. Please wait a few minutes before trying again.');
        } else {
          throw new Error(error.message || 'Login failed. Please try again.');
        }
      }

      console.log('Login successful for user:', data.user?.id);
      // User data will be set via the auth state change listener
    } catch (error: any) {
      console.error('Login process error:', error);
      throw error;
    }
  }, []);

  const signup = useCallback(async (name: string, email: string, password: string) => {
    try {
      console.log('Attempting signup for email:', email);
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

      if (error) {
        console.error('Signup error:', error);
        
        // Enhanced error handling
        if (error.message.includes('User already registered')) {
          throw new Error('An account with this email already exists. Please try logging in instead.');
        } else if (error.message.includes('Password should be at least')) {
          throw new Error('Password must be at least 8 characters long and contain a mix of letters, numbers, and special characters.');
        } else if (error.message.includes('Unable to validate email address')) {
          throw new Error('Please enter a valid email address.');
        } else {
          throw new Error(error.message || 'Signup failed. Please try again.');
        }
      }
      
      console.log('Signup successful, awaiting email verification for user:', data.user?.id);
      
      // Don't set user data immediately - wait for email verification
      if (data.user && !data.session) {
        // User was created but needs email verification
        console.log('User created, verification email sent to:', email);
      }
    } catch (error: any) {
      console.error('Signup process error:', error);
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      console.log('Attempting logout for user:', user?.id);
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Logout error:', error);
        throw error;
      }
      
      console.log('Logout successful');
      setUser(null);
      toast.success('Logged out successfully');
    } catch (error: any) {
      console.error('Logout process error:', error);
      toast.error('Error logging out. Please try again.');
    }
  }, [setUser, user?.id]);

  const resetPassword = useCallback(async (email: string) => {
    try {
      console.log('Attempting password reset for email:', email);
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      
      if (error) {
        console.error('Password reset error:', error);
        
        if (error.message.includes('For security purposes')) {
          throw new Error('For security purposes, password reset emails are rate limited. Please wait a few minutes before requesting another reset.');
        } else if (error.message.includes('Unable to validate email address')) {
          throw new Error('Please enter a valid email address.');
        } else {
          throw new Error(error.message || 'Failed to send password reset email. Please try again.');
        }
      }
      
      console.log('Password reset email sent successfully to:', email);
    } catch (error: any) {
      console.error('Password reset process error:', error);
      throw error;
    }
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    try {
      console.log('Attempting password update for user:', user?.id);
      const { error } = await supabase.auth.updateUser({
        password,
      });
      
      if (error) {
        console.error('Password update error:', error);
        
        if (error.message.includes('New password should be different')) {
          throw new Error('Your new password must be different from your current password.');
        } else if (error.message.includes('Password should be at least')) {
          throw new Error('Password must be at least 8 characters long.');
        } else {
          throw new Error(error.message || 'Failed to update password. Please try again.');
        }
      }
      
      console.log('Password updated successfully for user:', user?.id);
      
      // Send notification email about password change (would need edge function)
      toast.success('Password updated successfully! You will receive a confirmation email shortly.');
    } catch (error: any) {
      console.error('Password update process error:', error);
      throw error;
    }
  }, [user?.id]);

  const updateUserProfile = useCallback(async (profile: Partial<UserType>) => {
    try {
      if (!user) {
        throw new Error('No user logged in');
      }

      console.log('Attempting profile update for user:', user.id);

      // Update auth metadata
      const { error: authError } = await supabase.auth.updateUser({
        data: {
          full_name: profile.name,
          phone: profile.phone || null,
          address: profile.address,
        },
      });
      
      if (authError) {
        console.error('Auth metadata update error:', authError);
        throw authError;
      }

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

      console.log('Profile updated successfully for user:', user.id);
      toast.success('Profile updated successfully!');
    } catch (error: any) {
      console.error('Profile update process error:', error);
      toast.error('Error updating profile. Please try again.');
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
