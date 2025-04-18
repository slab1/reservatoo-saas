
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Utensils, CalendarDays, MapPin, DollarSign, Menu, Users, TrendingUp, AlertCircle } from "lucide-react";
import { StatsOverview } from "@/components/restaurant-owner/StatsOverview";

interface OverviewTabProps {
  restaurants: any[];
  totalLocations: number;
  totalReservations: number;
  pendingReservations: number;
  onTabChange: (tab: string) => void;
}

export function OverviewTab({
  restaurants,
  totalLocations,
  totalReservations,
  pendingReservations,
  onTabChange
}: OverviewTabProps) {
  return (
    <div className="space-y-6">
      <StatsOverview 
        restaurantCount={restaurants.length}
        locationCount={totalLocations}
        totalReservations={totalReservations}
        pendingReservations={pendingReservations}
      />

      {pendingReservations > 0 && (
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center">
              <AlertCircle className="h-5 w-5 mr-2 text-orange-500" />
              Action Required
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm mb-4">
              You have {pendingReservations} pending {pendingReservations === 1 ? 'reservation' : 'reservations'} that require confirmation.
            </p>
            <Button 
              variant="outline" 
              size="sm" 
              className="border-orange-300 text-orange-700"
              onClick={() => onTabChange("reservations")}
            >
              Review Reservations
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Commonly used management tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Button 
              onClick={() => onTabChange("reservations")}
              variant="outline"
              className="h-auto flex flex-col items-center justify-center p-4 gap-2"
            >
              <CalendarDays className="h-8 w-8 mb-1" />
              <span>Manage Reservations</span>
            </Button>
            <Button 
              onClick={() => onTabChange("locations")}
              variant="outline"
              className="h-auto flex flex-col items-center justify-center p-4 gap-2"
            >
              <MapPin className="h-8 w-8 mb-1" />
              <span>Manage Locations</span>
            </Button>
            <Button 
              onClick={() => onTabChange("menu")}
              variant="outline"
              className="h-auto flex flex-col items-center justify-center p-4 gap-2"
            >
              <Menu className="h-8 w-8 mb-1" />
              <span>Edit Menu</span>
            </Button>
            <Button 
              onClick={() => onTabChange("payments")}
              variant="outline"
              className="h-auto flex flex-col items-center justify-center p-4 gap-2"
            >
              <DollarSign className="h-8 w-8 mb-1" />
              <span>View Payments</span>
            </Button>
          </div>
        </CardContent>
      </Card>
      
      {restaurants.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Your Restaurants</CardTitle>
            <CardDescription>Overview of your restaurant properties</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {restaurants.map((restaurant) => (
                <div key={restaurant.id} className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0">
                  <div className="flex items-center">
                    <div className="h-12 w-12 rounded bg-muted mr-4 overflow-hidden">
                      {restaurant.image_url ? (
                        <img 
                          src={restaurant.image_url} 
                          alt={restaurant.name} 
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-muted">
                          <Utensils className="h-6 w-6 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <div>
                      <h4 className="font-medium">{restaurant.name}</h4>
                      <p className="text-sm text-muted-foreground">
                        {restaurant.locations?.length || 0} {(restaurant.locations?.length || 0) === 1 ? 'location' : 'locations'}
                      </p>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => onTabChange("menu")}>
                    Manage
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="pt-6 text-center">
            <div className="mx-auto rounded-full bg-muted h-12 w-12 flex items-center justify-center mb-4">
              <Utensils className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium">No restaurants found</h3>
            <p className="text-sm text-muted-foreground mt-2 mb-4">You haven't added any restaurants yet.</p>
            <Button>Add Restaurant</Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
