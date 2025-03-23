import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';

// filepath: c:\Users\slabl\reservatoo-saas\src\pages\VerifyEmail.tsx

export default function VerifyEmail() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const verifyEmail = async () => {
            const token = searchParams.get('token');
            const email = searchParams.get('email');

            if (!token || !email) {
                setError('Invalid or missing token or email.');
                setIsLoading(false);
                return;
            }

            try {
                const { error } = await supabase.auth.verifyOtp({ token, type: 'email', email });
                if (error) {
                    setError(error.message);
                } else {
                    toast.success('Email verified successfully! You can now log in.');
                    navigate('/login');
                }
            } catch (err) {
                setError('An unexpected error occurred. Please try again later.');
            } finally {
                setIsLoading(false);
            }
        };

        verifyEmail();
    }, [searchParams, navigate]);

    return (
        <div className="container max-w-md mx-auto py-10 px-4">
            <Card>
                <CardHeader className="space-y-1">
                    <CardTitle className="text-2xl font-bold">Verify Email</CardTitle>
                    <CardDescription>
                        {isLoading ? 'Verifying your email...' : 'Email verification'}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {error && (
                        <Alert variant="destructive" className="mb-4" aria-live="assertive">
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}
                </CardContent>
                <CardFooter className="flex justify-center">
                    <Button onClick={() => navigate('/login')} disabled={isLoading}>
                        Go to Login
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}
