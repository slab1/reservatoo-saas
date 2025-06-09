
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Shield, Users, CreditCard, CheckCircle } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { userRoleApi } from '@/api/userRole';

export default function AuthSetup() {
  const { user } = useAuth();
  const [isCreatingAdminRole, setIsCreatingAdminRole] = useState(false);
  const [adminRoleCreated, setAdminRoleCreated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createAdminRole = async () => {
    if (!user) {
      setError('You must be logged in to create admin role');
      return;
    }

    setIsCreatingAdminRole(true);
    setError(null);

    try {
      await userRoleApi.createRole(user.id, 'admin');
      setAdminRoleCreated(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create admin role');
    } finally {
      setIsCreatingAdminRole(false);
    }
  };

  return (
    <div className="container mx-auto py-10 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Authentication & Setup</h1>
          <p className="text-muted-foreground">
            Complete your restaurant booking system setup
          </p>
        </div>
        
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-6 w-6" />
                Authentication Status
              </CardTitle>
              <CardDescription>
                Check your current authentication status
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {user ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    <span>Logged in as {user.email}</span>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Role: {user.role || 'user'}
                  </div>
                  
                  {user.role !== 'admin' && !adminRoleCreated && (
                    <div className="pt-4">
                      {error && (
                        <Alert variant="destructive" className="mb-4">
                          <AlertDescription>{error}</AlertDescription>
                        </Alert>
                      )}
                      <Button 
                        onClick={createAdminRole}
                        disabled={isCreatingAdminRole}
                        className="w-full"
                      >
                        {isCreatingAdminRole ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Creating Admin Role...
                          </>
                        ) : (
                          'Grant Admin Role'
                        )}
                      </Button>
                      <p className="text-xs text-muted-foreground mt-2">
                        This will give you access to the admin dashboard and restaurant management.
                      </p>
                    </div>
                  )}
                  
                  {(user.role === 'admin' || adminRoleCreated) && (
                    <Alert>
                      <CheckCircle className="h-4 w-4" />
                      <AlertDescription>
                        You have admin access! You can now manage restaurants and reservations.
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-muted-foreground mb-4">You are not logged in</p>
                  <div className="space-y-2">
                    <Button asChild className="w-full">
                      <a href="/login">Log In</a>
                    </Button>
                    <Button asChild variant="outline" className="w-full">
                      <a href="/signup">Sign Up</a>
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-6 w-6" />
                System Features
              </CardTitle>
              <CardDescription>
                Available features in your restaurant system
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span>Restaurant Browsing</span>
                  <CheckCircle className="h-4 w-4 text-green-600" />
                </div>
                <div className="flex items-center justify-between">
                  <span>Table Reservations</span>
                  <CheckCircle className="h-4 w-4 text-green-600" />
                </div>
                <div className="flex items-center justify-between">
                  <span>Real-time Updates</span>
                  <CheckCircle className="h-4 w-4 text-green-600" />
                </div>
                <div className="flex items-center justify-between">
                  <span>Admin Dashboard</span>
                  {user?.role === 'admin' || adminRoleCreated ? (
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  ) : (
                    <span className="text-xs text-muted-foreground">Requires admin role</span>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span>Payment Integration</span>
                  <span className="text-xs text-muted-foreground">Ready for setup</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-6 w-6" />
                Next Steps
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <Button asChild variant="outline" className="h-auto p-4">
                  <a href="/restaurants" className="flex flex-col items-center gap-2">
                    <span className="font-medium">Browse Restaurants</span>
                    <span className="text-xs text-muted-foreground">View seeded restaurant data</span>
                  </a>
                </Button>
                
                {user?.role === 'admin' || adminRoleCreated ? (
                  <Button asChild variant="outline" className="h-auto p-4">
                    <a href="/admin" className="flex flex-col items-center gap-2">
                      <span className="font-medium">Admin Dashboard</span>
                      <span className="text-xs text-muted-foreground">Manage system</span>
                    </a>
                  </Button>
                ) : null}
                
                <Button asChild className="h-auto p-4">
                  <a href="/payment-setup" className="flex flex-col items-center gap-2">
                    <span className="font-medium">Setup Payments</span>
                    <span className="text-xs text-muted-foreground">Configure Stripe</span>
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
