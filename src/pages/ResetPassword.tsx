
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Eye, EyeOff, CheckCircle } from 'lucide-react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { PasswordStrengthIndicator } from '@/components/auth/PasswordStrengthIndicator';
import { AuthErrorBoundary } from '@/components/auth/AuthErrorBoundary';
import { supabase } from '@/integrations/supabase/client';

const resetPasswordSchema = z.object({
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export default function ResetPassword() {
  const { updatePassword } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isValidSession, setIsValidSession] = useState<boolean | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  });

  // Validate session and token on component mount
  useEffect(() => {
    const validateSession = async () => {
      try {
        console.log('ResetPassword: Starting session validation...');
        
        // Check URL parameters and fragments for token data
        const urlParams = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        
        // Log all available parameters for debugging
        console.log('URL search params:', Object.fromEntries(urlParams.entries()));
        console.log('URL hash params:', Object.fromEntries(hashParams.entries()));
        
        // Get token from either search params or hash params
        let access_token = searchParams.get('access_token') || hashParams.get('access_token');
        let refresh_token = searchParams.get('refresh_token') || hashParams.get('refresh_token');
        let token_hash = searchParams.get('token_hash') || hashParams.get('token_hash');
        let type = searchParams.get('type') || hashParams.get('type');
        
        console.log('Extracted tokens:', { 
          access_token: access_token ? access_token.substring(0, 20) + '...' : null,
          refresh_token: refresh_token ? refresh_token.substring(0, 20) + '...' : null,
          token_hash: token_hash ? token_hash.substring(0, 20) + '...' : null,
          type 
        });

        // Method 1: Try using access_token and refresh_token if available
        if (access_token && refresh_token) {
          console.log('Attempting to set session with tokens...');
          
          const { data, error } = await supabase.auth.setSession({
            access_token,
            refresh_token,
          });

          if (error) {
            console.error('Session setup error:', error);
            throw error;
          }

          if (data.session) {
            console.log('Session established successfully with tokens');
            setIsValidSession(true);
            return;
          }
        }

        // Method 2: Try using token_hash if available
        if (token_hash && type === 'recovery') {
          console.log('Attempting OTP verification with token_hash...');
          
          const { data, error } = await supabase.auth.verifyOtp({
            token_hash,
            type: 'recovery',
          });

          if (error) {
            console.error('OTP verification error:', error);
            throw error;
          }

          if (data.session) {
            console.log('Session established successfully with OTP');
            setIsValidSession(true);
            return;
          }
        }

        // Method 3: Check if there's already a valid session
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          console.error('Session check error:', sessionError);
          throw sessionError;
        }

        if (sessionData.session) {
          console.log('Found existing valid session');
          setIsValidSession(true);
          return;
        }

        // If we get here, no valid session could be established
        console.log('No valid session found');
        setError('Invalid or expired password reset link. Please request a new password reset email.');
        setIsValidSession(false);

      } catch (err: any) {
        console.error('Session validation error:', err);
        
        if (err.message?.includes('expired')) {
          setError('This password reset link has expired. Please request a new one.');
        } else if (err.message?.includes('invalid')) {
          setError('This password reset link is invalid. Please request a new one.');
        } else {
          setError('Unable to validate password reset link. Please request a new one.');
        }
        
        setIsValidSession(false);
      }
    };

    validateSession();
  }, [searchParams]);

  const handleRetry = () => {
    navigate('/forgot-password');
  };

  async function onSubmit(data: ResetPasswordValues) {
    if (!isValidSession) {
      setError('Invalid session. Please request a new password reset email.');
      return;
    }

    setIsLoading(true);
    setError(null);
    
    try {
      await updatePassword(data.password);
      
      console.log('Password reset successful');
      
      setIsSuccess(true);
      toast.success('Password has been reset successfully!');
      
      // Redirect to login after a brief delay
      setTimeout(() => {
        navigate('/login', { 
          state: { 
            message: 'Password reset successfully! You can now log in with your new password.' 
          }
        });
      }, 2000);
    } catch (error: any) {
      console.error('Update password error:', error);
      const errorMessage = error.message || 'Failed to reset password. Please try again.';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }

  // Show loading state while validating session
  if (isValidSession === null) {
    return (
      <div className="container max-w-md mx-auto py-10 px-4">
        <Card>
          <CardContent className="flex items-center justify-center py-8">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Validating reset link...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show success state
  if (isSuccess) {
    return (
      <div className="container max-w-md mx-auto py-10 px-4">
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-4">
              <CheckCircle className="h-12 w-12 text-green-500" />
            </div>
            <CardTitle className="text-2xl font-bold text-green-700">Password Reset Complete!</CardTitle>
            <CardDescription>
              Your password has been successfully updated. You will be redirected to the login page shortly.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="container max-w-md mx-auto py-10 px-4">
      <Card>
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold">Reset your password</CardTitle>
          <CardDescription>
            Create a new password for your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AuthErrorBoundary 
            error={error} 
            onRetry={handleRetry}
            title="Password Reset Error"
          >
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>New Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Lock className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                          <Input
                            placeholder="Enter new password"
                            type={showPassword ? "text" : "password"}
                            className="pl-10"
                            disabled={isLoading || !isValidSession}
                            {...field}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute right-0 top-0"
                            onClick={() => setShowPassword(!showPassword)}
                            disabled={isLoading}
                          >
                            {showPassword ? 
                              <EyeOff className="h-5 w-5 text-muted-foreground" /> : 
                              <Eye className="h-5 w-5 text-muted-foreground" />
                            }
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                      <PasswordStrengthIndicator password={field.value} />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Confirm Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Lock className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                          <Input
                            placeholder="Confirm new password"
                            type={showConfirmPassword ? "text" : "password"}
                            className="pl-10"
                            disabled={isLoading || !isValidSession}
                            {...field}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute right-0 top-0"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            disabled={isLoading}
                          >
                            {showConfirmPassword ? 
                              <EyeOff className="h-5 w-5 text-muted-foreground" /> : 
                              <Eye className="h-5 w-5 text-muted-foreground" />
                            }
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={isLoading || !isValidSession}
                >
                  {isLoading ? "Resetting password..." : "Reset password"}
                </Button>
              </form>
            </Form>
          </AuthErrorBoundary>
        </CardContent>
        <CardFooter className="flex justify-center">
          <Button variant="link" onClick={() => navigate('/login')} disabled={isLoading}>
            Back to login
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
