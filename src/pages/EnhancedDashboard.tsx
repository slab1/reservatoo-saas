
import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { SmartRecommendations } from '@/components/recommendations/SmartRecommendations';
import { useAuth } from '@/hooks/use-auth';
import { CalendarDays, TrendingUp, Users, Star, Search, Utensils, Heart, Gift, ArrowRight, MapPin, Clock, ChefHat } from 'lucide-react';

export default function EnhancedDashboard() {
  const { user } = useAuth();

  const quickStats = [
    {
      title: 'Upcoming',
      value: '3',
      icon: CalendarDays,
      description: 'Next 7 days',
      color: 'text-blue-600'
    },
    {
      title: 'Favorites',
      value: '12',
      icon: Star,
      description: 'Saved places',
      color: 'text-red-500'
    },
    {
      title: 'Visits',
      value: '47',
      icon: Users,
      description: 'This year',
      color: 'text-green-600'
    },
    {
      title: 'Points',
      value: '2,450',
      icon: TrendingUp,
      description: 'Redeem',
      color: 'text-amber-500'
    }
  ];

  const quickActions = [
    { title: 'Find Restaurants', description: 'Discover new dining spots', icon: Search, link: '/restaurants' },
    { title: 'Book a Chef', description: 'Private dining experience', icon: ChefHat, link: '/chefs' },
    { title: 'My Favorites', description: 'Your saved places', icon: Heart, link: '/favorites' },
    { title: 'Loyalty Rewards', description: 'Redeem points', icon: Gift, link: '/loyalty' },
  ];

  return (
    <div className="container mx-auto py-10 px-4">
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold">
            Welcome back, {user?.name || (user?.email ? user.email.split('@')[0] : 'Guest') || 'Guest'}!
          </h1>
          <p className="text-muted-foreground mt-2">
            Here's what's happening with your dining experience today.
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {quickStats.map((stat, index) => (
            <Card key={index} className="hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <stat.icon className={`h-4 w-4 ${stat.color || 'text-muted-foreground'}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground">
                  {stat.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Smart Recommendations */}
        <SmartRecommendations userId={user?.id} />

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Reservations</CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/reservations" className="text-primary">
                  View all <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <Link to="/reservations" className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Utensils className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-medium">The Garden Bistro</h4>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" /> Tomorrow, 7:00 PM
                      </div>
                    </div>
                  </div>
                  <span className="text-sm text-green-600 font-medium">Confirmed</span>
                </Link>
                <Link to="/reservations" className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <ChefHat className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-medium">Sakura Sushi</h4>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" /> Friday, 6:30 PM
                      </div>
                    </div>
                  </div>
                  <span className="text-sm text-blue-600 font-medium">Pending</span>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                {quickActions.map((action, index) => (
                  <Link 
                    key={index} 
                    to={action.link}
                    className="p-3 border rounded-lg hover:bg-muted transition-colors text-left group"
                  >
                    <action.icon className="h-5 w-5 text-primary mb-2 group-hover:scale-110 transition-transform" />
                    <h4 className="font-medium text-sm">{action.title}</h4>
                    <p className="text-xs text-muted-foreground">{action.description}</p>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
