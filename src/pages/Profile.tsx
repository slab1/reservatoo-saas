
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { User, Mail, Calendar, LogOut } from 'lucide-react';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';
import { LoyaltyProgramSummary } from '@/components/profile/LoyaltyProgramSummary';   
import { Reservation } from '@/api/types';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Skeleton } from '@/components/ui/skeleton';

import { ImageUpload } from '@/components/ui/image-upload';

const profileSchema = z.object({
  firstName: z.string().min(2, { message: 'First name must be at least 2 characters long' }),
  lastName: z.string().min(2, { message: 'Last name must be at least 2 characters long' }),
  email: z.string().email({ message: 'Please enter a valid email address' }),
  phone: z.string().regex(/^(\+?\d{1,3}[- ]?)?\d{10}$/, { message: 'Please enter a valid 10-digit phone number' }).optional().or(z.literal('')),
  address: z.string().optional(),
  avatar_url: z.string().url().optional().or(z.literal('')),
});

type ProfileValues = z.infer<typeof profileSchema>;

// Loading skeleton for profile page
const ProfileSkeleton = () => (
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-10 w-24" />
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="space-y-6">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
      <div className="lg:col-span-2">
        <div className="space-y-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    </div>
  </div>
);

export default function Profile() {
  const navigate = useNavigate();
  const { user, session, logout, updateUserProfile, isLoading: authLoading, isUserDataLoading } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  console.log("Profile page - Auth state:", { 
    user: !!user, 
    session: !!session, 
    authLoading,
    isUserDataLoading
  });
  
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      address: '',
      avatar_url: '',
    },
  });
  
  useEffect(() => {
    console.log("Profile useEffect - Checking auth:", { 
      user: !!user, 
      session: !!session, 
      authLoading,
      isUserDataLoading
    });
    
    // Wait for auth to finish loading
    if (authLoading) {
      return;
    }
    
    // If no session at all, redirect to login
    if (!session) {
      console.log("No session found, redirecting to login");
      navigate('/login');
      return;
    }
    
    // If we have user data, set up the form
    if (user) {
      console.log("User data available, setting up form");
      const nameParts = user.name?.split(' ') || [];
      form.reset({
        firstName: (user as any).first_name || nameParts[0] || '',
        lastName: (user as any).last_name || nameParts.slice(1).join(' ') || '',
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || '',
        avatar_url: (user as any).avatar_url || '',
      });
    }
  }, [user, session, authLoading, isUserDataLoading, navigate, form]);

  const onSubmit = async (data: ProfileValues) => {
    setIsLoading(true);
    setError(null);
    
    try {
      await updateUserProfile(data);
      toast.success('Profile updated successfully!');
    } catch (err) {
      const error = err as Error;
      console.error('Profile update error:', error);
      setError(error.message || 'An error occurred while updating your profile.');
    } finally {
      setIsLoading(false);      
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully!');
    navigate('/');
  };

  // Show loading while auth is still loading
  if (authLoading) {
    return (
      <div className="container max-w-4xl mx-auto py-10 px-4">
        <ProfileSkeleton />
      </div>
    );
  }

  // If no session after loading, show authentication required
  if (!session) {
    return (
      <div className="container max-w-4xl mx-auto py-10 px-4">
        <Card>
          <CardHeader>
            <CardTitle>Authentication Required</CardTitle>
            <CardDescription>
              You need to be logged in to view your profile
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex justify-center">
              <Button onClick={() => navigate('/login')}>
                Go to Login
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show user data loading state if still fetching profile
  if (isUserDataLoading) {
    return (
      <div className="container max-w-4xl mx-auto py-10 px-4">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">My Profile</h1>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </div>
        <ProfileSkeleton />
      </div>
    );
  }

  // If no user data but we have a session, something went wrong
  if (!user) {
    return (
      <div className="container max-w-4xl mx-auto py-10 px-4">
        <Card>
          <CardHeader>
            <CardTitle>Profile Loading Error</CardTitle>
            <CardDescription>
              There was an issue loading your profile data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex justify-center space-x-2">
              <Button onClick={() => window.location.reload()}>
                Retry
              </Button>
              <Button variant="outline" onClick={handleLogout}>
                Logout
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container max-w-4xl mx-auto py-10 px-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">My Profile</h1>
        <Button variant="outline" onClick={handleLogout}>
          <LogOut className="mr-2 h-4 w-4" />
          Logout
        </Button>
      </div>
      
      <ErrorBoundary>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-6">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Account Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col space-y-4">
                  <div className="flex items-center space-x-4">
                    {(user as any)?.avatar_url ? (
                      <img 
                        src={(user as any).avatar_url} 
                        alt="Profile avatar" 
                        className="h-12 w-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="h-6 w-6 text-primary" />
                      </div>
                    )}
                    <div>
                      <p className="font-medium">{user?.name || user?.email}</p>
                      <p className="text-sm text-muted-foreground">{user?.role || 'User'}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center pt-4">
                    <Mail className="mr-2 h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{user?.email}</span>
                  </div>
                  
                  {user?.phone && (
                    <div className="flex items-center">
                      <Calendar className="mr-2 h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Member since {new Date(user?.createdAt || '').toLocaleDateString()}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
            
            <ErrorBoundary>
              <LoyaltyProgramSummary />
            </ErrorBoundary>
          </div>
          
          <div className="lg:col-span-2">
            <Tabs defaultValue="profile" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="profile">Profile Information</TabsTrigger>
                <TabsTrigger value="reservations">My Reservations</TabsTrigger>
              </TabsList>
              
              <ErrorBoundary>
                <TabsContent value="profile">
                  <Card>
                    <CardHeader>
                      <CardTitle>Personal Information</CardTitle>
                      <CardDescription>
                        Update your personal details here
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {error && (
                        <Alert variant="destructive" className="mb-4">
                          <AlertDescription>{error}</AlertDescription>
                        </Alert>
                      )}
                      
                      <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                              control={form.control}
                              name="firstName"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>First Name</FormLabel>
                                  <FormControl>
                                    <div className="relative">
                                      <User className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                                      <Input
                                        placeholder="First name"
                                        className="pl-10"
                                        disabled={isLoading}
                                        {...field}
                                      />
                                    </div>
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            
                            <FormField
                              control={form.control}
                              name="lastName"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Last Name</FormLabel>
                                  <FormControl>
                                    <div className="relative">
                                      <User className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                                      <Input
                                        placeholder="Last name"
                                        className="pl-10"
                                        disabled={isLoading}
                                        {...field}
                                      />
                                    </div>
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          
                          <FormField
                            control={form.control}
                            name="email"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Email</FormLabel>
                                <FormControl>
                                  <div className="relative">
                                    <Mail className="absolute left-3 top-2.5 h-5 w-5 text-muted-foreground" />
                                    <Input
                                      type="email"
                                      placeholder="you@example.com"
                                      className="pl-10"
                                      readOnly={true}
                                      {...field}
                                    />
                                  </div>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name="phone"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Phone Number</FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="Enter your phone number"
                                    disabled={isLoading}
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name="address"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Address</FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="Enter your address"
                                    disabled={isLoading}
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name="avatar_url"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Profile Picture</FormLabel>
                                <FormControl>
                                  <ImageUpload
                                    storageBucket="avatars"
                                    storagePath={user?.id || 'anonymous'}
                                    initialImageUrl={field.value}
                                    onImageUrlChange={(url) => field.onChange(url || '')}
                                    className="w-32 h-32 mx-auto md:mx-0"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <Button type="submit" className="w-full" disabled={isLoading}>
                            {isLoading ? "Updating profile..." : "Update profile"}
                          </Button>
                        </form>
                      </Form>
                    </CardContent>
                  </Card>
                </TabsContent>
              </ErrorBoundary>
              
              <ErrorBoundary>
                <TabsContent value="reservations">
                  <Card>
                    <CardHeader>
                      <CardTitle>My Reservations</CardTitle>
                      <CardDescription>
                        View and manage your restaurant reservations
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {user.reservations && user.reservations.length > 0 ? (
                        <div className="space-y-4">
                          {user.reservations.map((reservation: Reservation) => (
                            <Card key={reservation.id}>
                              <CardContent className="p-4">
                                <div className="flex items-start justify-between">
                                  <div>
                                    <h3 className="font-medium">{reservation.location?.restaurant?.name || "Unknown Restaurant"}</h3>
                                    <div className="flex items-center text-sm text-muted-foreground mt-1">
                                      <Calendar className="mr-2 h-4 w-4" />
                                      {new Date(reservation.reservation_date).toLocaleDateString()} at {reservation.reservation_time}
                                    </div>
                                    <p className="text-sm mt-1">
                                      {reservation.guest_count} {reservation.guest_count === 1 ? 'person' : 'people'}
                                    </p>
                                  </div>
                                  <Button variant="outline" size="sm">
                                    Cancel
                                  </Button>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-10">
                          <Calendar className="mx-auto h-10 w-10 text-muted-foreground mb-4" />
                          <h3 className="text-lg font-medium mb-2">No reservations yet</h3>
                          <p className="text-muted-foreground mb-4">
                            You haven't made any restaurant reservations yet.
                          </p>
                          <Button onClick={() => navigate('/')}>
                            Find a restaurant
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>
              </ErrorBoundary>
            </Tabs>
          </div>
        </div>
      </ErrorBoundary>
    </div>
  );
}
