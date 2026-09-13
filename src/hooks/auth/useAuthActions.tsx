
import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { profileApi } from '@/api/profile';
import { userRoleApi } from '@/api/userRole';
import { UserType, BaseUser } from './types';
import { logger } from '@/utils/logger';
import { clientRateLimit, RATE_LIMITS } from '@/utils/rate-limiting';

export const useAuthActions = (user: UserType, setUser: (user: UserType) => void) => {
  const login = useCallback(async (email: string, password: string) => {
    try {
      const rl = clientRateLimit.checkLimit(`login:${email.toLowerCase()}`, RATE_LIMITS.auth);
      if (!rl.allowed) {
        throw new Error(`Too many login attempts. Please wait ${rl.retryAfter}s before trying again.`);
      }
      logger.log('Attempting login for email:', email);
      const { error, data } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        logger.error('Login error:', error);
        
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

      logger.log('Login successful for user:', data.user?.id);
    } catch (error) {
      logger.error('Login process error:', error);
      throw error;
    }
  }, []);

  const signup = useCallback(async (firstName: string, lastName: string, email: string, password: string) => {
    try {
      logger.log('Attempting signup for email:', email);
      const fullName = `${firstName} ${lastName}`.trim();
      const { error, data } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            first_name: firstName,
            last_name: lastName,
          },
          emailRedirectTo: `${window.location.origin}/verify-email`,
        },
      });

      if (error) {
        logger.error('Signup error:', error);
        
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
      
      // Best-effort profile fallback. With email confirmation enabled there is no
      // session yet, so these writes are blocked by RLS — that must NEVER surface
      // as a signup failure (the account was created successfully).
      // Wait briefly for the database trigger to potentially run, then create fallback profile/role.
      if (data.user) {
        try {
          // Wait for trigger to potentially run (works with or without session)
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          const existingProfile = await profileApi.getById(data.user.id);
          if (!existingProfile) {
            logger.log('Profile not found via trigger, creating manually for:', data.user.id);
            await profileApi.create(data.user.id, {
              email: data.user.email || email,
              first_name: firstName,
              last_name: lastName,
              avatar_url: data.user.user_metadata?.avatar_url,
            });
            await userRoleApi.upsertRole(data.user.id, 'customer');
          }
        } catch (fallbackError) {
          logger.warn('Profile fallback skipped (handled by DB trigger):', fallbackError);
        }
      }
      
      logger.log('Signup successful, awaiting email verification for user:', data.user?.id);
      
      if (data.user && !data.session) {
        logger.log('User created, verification email sent to:', email);
      }
    } catch (error) {
      logger.error('Signup process error:', error);
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      logger.log('Attempting logout for user:', user?.id);
      const { error } = await supabase.auth.signOut();
      if (error) {
        logger.error('Logout error:', error);
        throw error;
      }
      
      logger.log('Logout successful');
      setUser(null);
      toast.success('Logged out successfully');
    } catch (error) {
      logger.error('Logout process error:', error);
      toast.error('Error logging out. Please try again.');
    }
  }, [setUser, user?.id]);

  const resetPassword = useCallback(async (email: string) => {
    try {
      logger.log('Attempting password reset for email:', email);
      // IMPORTANT: This URL must be added to your Supabase project's "URL Configuration" -> "Redirect URLs" list.
      const redirectUrl = `${window.location.origin}/reset-password`;
      logger.log('Using redirect URL for password reset:', redirectUrl);
      logger.log('Please ensure this URL is whitelisted in your Supabase project settings.');

      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: redirectUrl,
      });
      
      if (error) {
        logger.error('Password reset error:', error);
        
        if (error.message.includes('For security purposes')) {
          throw new Error('For security purposes, password reset emails are rate limited. Please wait a few minutes before requesting another reset.');
        } else if (error.message.includes('Unable to validate email address')) {
          throw new Error('Please enter a valid email address.');
        } else {
          throw new Error(error.message || 'Failed to send password reset email. Please try again.');
        }
      }
      
      logger.log('Password reset email sent successfully to:', email);
      toast.success('Password reset email sent. Please check your inbox.');
    } catch (error) {
      logger.error('Password reset process error:', error);
      toast.error('Error sending reset email. Please try again.');
    }
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    try {
      logger.log('Attempting password update for user:', user?.id);
      const { error } = await supabase.auth.updateUser({
        password,
      });
      
      if (error) {
        logger.error('Password update error:', error);
        
        if (error.message.includes('New password should be different')) {
          throw new Error('Your new password must be different from your current password.');
        } else if (error.message.includes('Password should be at least')) {
          throw new Error('Password must be at least 8 characters long.');
        } else {
          throw new Error(error.message || 'Failed to update password. Please try again.');
        }
      }
      
      logger.log('Password updated successfully for user:', user?.id);
      toast.success('Password updated successfully!');
    } catch (error: any) {
      logger.error('Password update process error:', error);
      throw error;
    }
  }, [user?.id]);

  const updateUserProfile = useCallback(async (profile: Partial<BaseUser>) => {
    try {
      if (!user) {
        throw new Error('No user logged in');
      }

      logger.log('Attempting profile update for user:', user.id);

      const fullName = profile.name || `${profile.firstName || ''} ${profile.lastName || ''}`.trim();

      const { error: authError } = await supabase.auth.updateUser({
        data: {
          full_name: fullName,
          first_name: profile.firstName,
          last_name: profile.lastName,
          phone_number: profile.phone_number || null,
          address: profile.address,
          avatar_url: profile.avatar_url,
        },
      });
      
      if (authError) {
        logger.error('Auth metadata update error:', authError);
        throw authError;
      }

      await profileApi.update(user.id, {
        first_name: profile.firstName || (profile.name?.split(' ')[0] ?? ''),
        last_name: profile.lastName || (profile.name?.split(' ').slice(1).join(' ') ?? ''),
        phone_number: profile.phone_number || (profile as any).phone || '',
        email: user.email,
        id: user.id,
        address: profile.address || '',
        avatar_url: profile.avatar_url || '',
        created_at: '',
        updated_at: ''
      } as any);

      // Update local user state
      setUser({
        ...user,
        name: fullName,
        firstName: profile.firstName || user.firstName,
        lastName: profile.lastName || user.lastName,
        phone_number: profile.phone_number || user.phone_number,
        address: profile.address || user.address,
        avatar_url: profile.avatar_url || user.avatar_url,
      });

      toast.success('Profile updated successfully!');
    } catch (error: any) {
      logger.error('Profile update error:', error);
      toast.error(error?.message || 'Failed to update profile');
      throw error;
    }
  }, [user, setUser]);

  return {
    login,
    signup,
    logout,
    resetPassword,
    updatePassword,
    updateUserProfile,
  };
};
