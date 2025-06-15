
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [isVerified, setIsVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const verifyEmail = async () => {
      try {
        // Get the token hash and type from URL parameters
        const token_hash = searchParams.get('token_hash');
        const type = searchParams.get('type');

        if (!token_hash || !type) {
          setError('Invalid verification link. Please check your email and try again.');
          setIsLoading(false);
          return;
        }

        // Verify the token with Supabase
        const { error } = await supabase.auth.verifyOtp({
          token_hash,
          type: type as any,
        });

        if (error) {
          console.error('Verification error:', error);
          setError(error.message || 'Failed to verify email. The link may have expired.');
        } else {
          setIsVerified(true);
          toast.success('Email verified successfully! You can now log in.');
        }
      } catch (err) {
        console.error('Unexpected error:', err);
        setError('An unexpected error occurred. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };

    verifyEmail();
  }, [searchParams]);

  const handleContinue = () => {
    if (isVerified) {
      navigate('/login', { 
        state: { message: 'Email verified successfully! You can now log in.' }
      });
    } else {
      navigate('/signup');
    }
  };

  return (
    <div className="container max-w-md mx-auto py-10 px-4">
      <Card>
        <CardHeader className="text-center">
          {isLoading && (
            <>
              <div className="mx-auto mb-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
              </div>
              <CardTitle className="text-2xl font-bold">Verifying Email</CardTitle>
              <CardDescription>
                Please wait while we verify your email address...
              </CardDescription>
            </>
          )}
          
          {!isLoading && isVerified && (
            <>
              <div className="mx-auto mb-4">
                <CheckCircle className="h-12 w-12 text-green-500" />
              </div>
              <CardTitle className="text-2xl font-bold text-green-700">Email Verified!</CardTitle>
              <CardDescription>
                Your email has been successfully verified. You can now log in to your account.
              </CardDescription>
            </>
          )}
          
          {!isLoading && !isVerified && error && (
            <>
              <div className="mx-auto mb-4">
                <XCircle className="h-12 w-12 text-red-500" />
              </div>
              <CardTitle className="text-2xl font-bold text-red-700">Verification Failed</CardTitle>
              <CardDescription>
                We couldn't verify your email address.
              </CardDescription>
            </>
          )}
        </CardHeader>
        
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          
          {!isLoading && isVerified && (
            <div className="text-center text-sm text-muted-foreground">
              Click the button below to continue to the login page.
            </div>
          )}
          
          {!isLoading && !isVerified && (
            <div className="text-center text-sm text-muted-foreground">
              You can try signing up again or contact support if the problem persists.
            </div>
          )}
        </CardContent>
        
        <CardFooter className="flex justify-center">
          <Button onClick={handleContinue} className="w-full">
            {isVerified ? 'Continue to Login' : 'Back to Sign Up'}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
