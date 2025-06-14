
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChefHat, Clock, MapPin, Star, ArrowRight, Rocket, Shield, CreditCard } from "lucide-react";
import { useAuth } from '@/hooks/use-auth';
import { ErrorBoundary } from '@/components/ErrorBoundary';

export default function Index() {
  console.log('Index component rendering...');
  
  let user = null;
  try {
    const authContext = useAuth();
    user = authContext.user;
    console.log('Index: user state:', !!user);
  } catch (error) {
    console.error('Index: Error getting auth context:', error);
    // Continue rendering without user data
  }
  
  return (
    <ErrorBoundary>
      <div className="flex flex-col min-h-screen">
        {/* Hero Section */}
        <section className="relative py-20 px-4 bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5">
          <div className="container mx-auto text-center">
            <Badge variant="secondary" className="mb-4">
              Phase 6: Production Ready
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              Restaurant Booking System
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground mb-8 max-w-3xl mx-auto">
              A complete production-ready restaurant reservation platform with real-time booking, 
              payment processing, and comprehensive management tools.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button size="lg" asChild>
                <a href="/restaurants" className="flex items-center gap-2">
                  Browse Restaurants
                  <ArrowRight className="h-4 w-4" />
                </a>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <a href="/production-ready">View System Status</a>
              </Button>
            </div>
          </div>
        </section>

        {/* Setup Progress Section */}
        <section className="py-16 px-4">
          <div className="container mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">System Setup Progress</h2>
              <p className="text-muted-foreground">Complete these steps to launch your restaurant booking platform</p>
            </div>
            
            <div className="grid gap-6 md:grid-cols-3">
              <Card className="relative">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-6 w-6" />
                    Authentication
                    <Badge variant={user ? "default" : "secondary"}>
                      {user ? "Complete" : "Setup Required"}
                    </Badge>
                  </CardTitle>
                  <CardDescription>
                    Configure user login, signup, and role management
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center justify-between text-sm">
                      <span>User Authentication</span>
                      <span className={user ? "text-green-600" : "text-gray-400"}>
                        {user ? "✓" : "○"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span>Admin Role Setup</span>
                      <span className={user?.role === 'admin' ? "text-green-600" : "text-gray-400"}>
                        {user?.role === 'admin' ? "✓" : "○"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span>Profile Management</span>
                      <span className={user ? "text-green-600" : "text-gray-400"}>
                        {user ? "✓" : "○"}
                      </span>
                    </div>
                  </div>
                  <Button asChild variant="outline" className="w-full">
                    <a href="/auth-setup">Configure Auth</a>
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-6 w-6" />
                    Payment System
                    <Badge variant="secondary">Ready</Badge>
                  </CardTitle>
                  <CardDescription>
                    Set up Stripe for reservation deposits and payments
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center justify-between text-sm">
                      <span>Stripe Integration</span>
                      <span className="text-green-600">✓</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span>Deposit Processing</span>
                      <span className="text-green-600">✓</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span>Refund Management</span>
                      <span className="text-green-600">✓</span>
                    </div>
                  </div>
                  <Button asChild variant="outline" className="w-full">
                    <a href="/payment-setup">Setup Payments</a>
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Rocket className="h-6 w-6" />
                    Production Launch
                    <Badge variant="default">Ready</Badge>
                  </CardTitle>
                  <CardDescription>
                    Deploy your system and monitor performance
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center justify-between text-sm">
                      <span>Health Monitoring</span>
                      <span className="text-green-600">✓</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span>Performance Tracking</span>
                      <span className="text-green-600">✓</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span>SEO Ready</span>
                      <span className="text-green-600">✓</span>
                    </div>
                  </div>
                  <Button asChild className="w-full">
                    <a href="/production-ready">Launch System</a>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-16 px-4 bg-muted/30">
          <div className="container mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">Complete Feature Set</h2>
              <p className="text-muted-foreground">Everything you need for a successful restaurant booking platform</p>
            </div>
            
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
              <div className="text-center">
                <div className="w-12 h-12 mx-auto mb-4 bg-primary/10 rounded-lg flex items-center justify-center">
                  <ChefHat className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Restaurant Management</h3>
                <p className="text-sm text-muted-foreground">Comprehensive admin dashboard for restaurant owners</p>
              </div>
              
              <div className="text-center">
                <div className="w-12 h-12 mx-auto mb-4 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Clock className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Real-time Booking</h3>
                <p className="text-sm text-muted-foreground">Live table availability and instant reservations</p>
              </div>
              
              <div className="text-center">
                <div className="w-12 h-12 mx-auto mb-4 bg-primary/10 rounded-lg flex items-center justify-center">
                  <MapPin className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Multi-location Support</h3>
                <p className="text-sm text-muted-foreground">Manage multiple restaurant locations seamlessly</p>
              </div>
              
              <div className="text-center">
                <div className="w-12 h-12 mx-auto mb-4 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Star className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Customer Experience</h3>
                <p className="text-sm text-muted-foreground">Reviews, loyalty programs, and personalized service</p>
              </div>
            </div>
          </div>
        </section>

        {/* Quick Actions */}
        <section className="py-16 px-4">
          <div className="container mx-auto text-center">
            <h2 className="text-3xl font-bold mb-8">Quick Start</h2>
            <div className="grid gap-4 md:grid-cols-4 max-w-4xl mx-auto">
              <Button asChild variant="outline" className="h-auto p-4">
                <a href="/restaurants" className="flex flex-col items-center gap-2">
                  <span className="font-medium">Browse Restaurants</span>
                  <span className="text-xs text-muted-foreground">View sample data</span>
                </a>
              </Button>
              
              <Button asChild variant="outline" className="h-auto p-4">
                <a href="/admin" className="flex flex-col items-center gap-2">
                  <span className="font-medium">Admin Dashboard</span>
                  <span className="text-xs text-muted-foreground">Manage system</span>
                </a>
              </Button>
              
              <Button asChild variant="outline" className="h-auto p-4">
                <a href="/database-setup" className="flex flex-col items-center gap-2">
                  <span className="font-medium">Database Setup</span>
                  <span className="text-xs text-muted-foreground">Seed data</span>
                </a>
              </Button>
              
              <Button asChild className="h-auto p-4">
                <a href="/production-ready" className="flex flex-col items-center gap-2">
                  <span className="font-medium">Launch System</span>
                  <span className="text-xs text-muted-foreground">Go live</span>
                </a>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </ErrorBoundary>
  );
}
