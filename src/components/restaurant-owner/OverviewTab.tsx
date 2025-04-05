
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarDays, ChevronRight, PlusCircle, Utensils, Settings, BarChart3, Clock, Users } from "lucide-react";
import { StatsOverview } from "./StatsOverview";
import { AnalyticsDashboard } from "./AnalyticsDashboard";
import { WaitlistManagement } from "./WaitlistManagement";

interface Restaurant {
  id: string;
  name: string;
  locations?: any[];
}

interface OverviewTabProps {
  restaurants: Restaurant[];
  totalLocations: number;
  totalReservations: number;
  pendingReservations: number;
  reservations?: any[];
  onTabChange: (tab: string) => void;
}

export function OverviewTab({
  restaurants,
  totalLocations,
  totalReservations,
  pendingReservations,
  reservations = [],
  onTabChange
}: OverviewTabProps) {
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year'>('week');
  const [analyticsView, setAnalyticsView] = useState<'basic' | 'detailed'>('basic');
  
  return (
    <div className="space-y-6">
      <StatsOverview
        restaurantCount={restaurants.length}
        locationCount={totalLocations}
        totalReservations={totalReservations}
        pendingReservations={pendingReservations}
      />
      
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Analytics Dashboard</h2>
        <div className="flex items-center space-x-2">
          <TabsList>
            <TabsTrigger 
              value="week" 
              className={`${timeRange === 'week' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
              onClick={() => setTimeRange('week')}
            >
              Week
            </TabsTrigger>
            <TabsTrigger 
              value="month"
              className={`${timeRange === 'month' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
              onClick={() => setTimeRange('month')}
            >
              Month
            </TabsTrigger>
            <TabsTrigger 
              value="year"
              className={`${timeRange === 'year' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
              onClick={() => setTimeRange('year')}
            >
              Year
            </TabsTrigger>
          </TabsList>
          <Button
            variant="outline"
            size="sm"
            className="flex items-center"
            onClick={() => setAnalyticsView(analyticsView === 'basic' ? 'detailed' : 'basic')}
          >
            <BarChart3 className="mr-1 h-4 w-4" />
            {analyticsView === 'basic' ? 'Detailed View' : 'Simple View'}
          </Button>
        </div>
      </div>
      
      <AnalyticsDashboard 
        reservationsData={reservations || []}
        timeRange={timeRange}
      />
      
      <div className="grid gap-4 grid-cols-1 xl:grid-cols-2">
        <WaitlistManagement restaurantId={restaurants.length > 0 ? restaurants[0].id : ''} />
        
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Your Restaurants</CardTitle>
              <CardDescription>
                Manage your restaurant portfolio
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {restaurants.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground">
                  <Utensils className="mx-auto h-12 w-12 mb-2 text-muted-foreground/50" />
                  <p>No restaurants yet.</p>
                  <p className="text-sm">Start by adding your first restaurant.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {restaurants.slice(0, 3).map((restaurant) => (
                    <div
                      key={restaurant.id}
                      className="flex items-center justify-between p-3 border rounded-md"
                    >
                      <div>
                        <p className="font-medium">{restaurant.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {(restaurant.locations?.length || 0)} location{(restaurant.locations?.length || 0) !== 1 ? 's' : ''}
                        </p>
                      </div>
                      <Button variant="ghost" size="sm">
                        <Settings className="h-4 w-4" />
                        <span className="sr-only">Settings</span>
                      </Button>
                    </div>
                  ))}
                  
                  {restaurants.length > 3 && (
                    <div className="text-center">
                      <Button variant="link" onClick={() => onTabChange("restaurants")}>
                        View all {restaurants.length} restaurants
                      </Button>
                    </div>
                  )}
                </div>
              )}
              
              <Button className="w-full" variant="outline">
                <PlusCircle className="mr-2 h-4 w-4" />
                Add New Restaurant
              </Button>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Recent Reservations</CardTitle>
              <CardDescription>
                Review your latest booking requests
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!reservations || reservations.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground">
                  <CalendarDays className="mx-auto h-12 w-12 mb-2 text-muted-foreground/50" />
                  <p>No reservations yet.</p>
                  <p className="text-sm">All your new reservations will appear here.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {reservations.slice(0, 3).map((reservation) => (
                    <div
                      key={reservation.id}
                      className="flex items-center justify-between p-3 border rounded-md"
                    >
                      <div>
                        <p className="font-medium">
                          {reservation.party_size} {reservation.party_size === 1 ? 'person' : 'people'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {reservation.reservation_date}, {reservation.reservation_time}
                        </p>
                      </div>
                      <div 
                        className={`px-2 py-1 text-xs font-semibold rounded-full
                          ${reservation.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                            reservation.status === 'pending' ? 'bg-amber-100 text-amber-800' :
                            reservation.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                            'bg-blue-100 text-blue-800'}`}
                      >
                        {reservation.status.charAt(0).toUpperCase() + reservation.status.slice(1)}
                      </div>
                    </div>
                  ))}
                  
                  <Button 
                    onClick={() => onTabChange('reservations')} 
                    className="w-full" 
                    variant="secondary"
                  >
                    View All Reservations 
                    <ChevronRight className="h-4 w-4 ml-2" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
