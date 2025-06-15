
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
  const { updatePassword, session } = useAuth();
  const navigate = useNavigate();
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
    // The Supabase client library automatically handles the password reset token
    // from the URL fragment. It establishes a temporary session and fires an
    // onAuthStateChange event. We just need to wait for the session to appear
    // via our global useAuth hook.
    console.log('ResetPassword: Component mounted, waiting for session...');
    
    // We use a timeout to handle cases where the link is invalid or expired.
    const validationTimeout = setTimeout(() => {
      // If isValidSession is still in its initial state (null) after 5s,
      // and we still don't have a session from the auth context, we assume the link is bad.
      if (isValidSession === null && !session) {
        console.error('ResetPassword: Validation timeout. No session found.');
        setError('Invalid or expired password reset link. Please request a new password reset email.');
        setIsValidSession(false);
      }
    }, 5000); // 5-second timeout

    // When the session object becomes available from useAuth, it means the
    // password reset token was valid and a temporary session is active.
    if (session) {
      console.log('ResetPassword: Session found, link is valid.');
      setIsValidSession(true);
    }
    
    // Cleanup the timeout when the component unmounts or dependencies change.
    return () => clearTimeout(validationTimeout);
  }, [session, isValidSession]);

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
