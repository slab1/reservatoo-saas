import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { reservationApi } from "@/api/reservation";
import { Reservation } from "@/api/types";
import { ReservationStatus } from "@/components/ReservationStatus";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/layout/page-header";
import { format } from "date-fns";
import { CalendarDays, Clock, Users, MapPin, ExternalLink, XCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { isApiError } from "@/api/utils";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

export default function ReservationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { 
    data: reservations = [], 
    isLoading, 
    error, 
    refetch 
  } = useQuery({
    queryKey: ["user-reservations", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const result = await reservationApi.getByUserId(user.id);
      if (isApiError(result)) {
        console.error("Error fetching reservations:", result.error);
        return [];
      }
      return result;
    },
    enabled: !!user,
  });

  const handleCancel = async (id: string) => {
    if (window.confirm("Are you sure you want to cancel this reservation?")) {
      try {
        await reservationApi.cancel(id);
        toast.success("Reservation cancelled successfully");
        refetch();
      } catch (error) {
        console.error("Error cancelling reservation:", error);
        toast.error("Failed to cancel reservation");
      }
    }
  };

  if (!user) {
    return (
      <Container>
        <div className="flex items-center justify-center min-h-screen">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Authentication Required</CardTitle>
              <CardDescription>
                Please sign in to view your reservations.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </Container>
    );
  }

  if (error) {
    return (
      <Container>
        <PageHeader title="My Reservations" />
        <div className="text-center py-12">
          <p className="text-destructive mb-4 font-medium">Error loading reservations</p>
          <p className="text-muted-foreground mb-6">{(error as Error).message}</p>
          <Button onClick={() => refetch()}>
            Try Again
          </Button>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-8">
      <PageHeader 
        title="My Reservations" 
        description="View and manage your restaurant reservations"
      />
      
      <div className="space-y-6">
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="space-y-2">
                      <Skeleton className="h-6 w-48" />
                      <Skeleton className="h-4 w-32" />
                    </div>
                    <Skeleton className="h-6 w-20" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : reservations.length === 0 ? (
          <Card>
            <CardContent className="text-center py-16">
              <div className="bg-muted w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <CalendarDays className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">No reservations found</h3>
              <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                You haven't made any reservations yet. Start exploring restaurants and make your first booking!
              </p>
              <Button asChild>
                <Link to="/restaurants">Browse Restaurants</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {reservations.map((reservation) => (
              <Card key={reservation.id} className="overflow-hidden hover:shadow-md transition-shadow">
                <CardHeader className="pb-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-xl font-bold">
                        {reservation.restaurant?.name || "Restaurant"}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-1 mt-1">
                        ID: <span className="font-mono text-xs">{reservation.id.slice(0, 8)}</span>
                      </CardDescription>
                    </div>
                    <ReservationStatus status={reservation.status} />
                  </div>
                </CardHeader>
                <CardContent className="pb-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <div className="flex items-center gap-2 text-sm">
                      <CalendarDays className="h-4 w-4 text-primary" />
                      <span>
                        {format(new Date(reservation.reservation_date), "EEE, MMM d, yyyy")}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="h-4 w-4 text-primary" />
                      <span>
                        {reservation.reservation_time}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2 text-sm">
                      <Users className="h-4 w-4 text-primary" />
                      <span>
                        {reservation.guest_count} {reservation.guest_count === 1 ? "guest" : "guests"}
                      </span>
                    </div>
                    
                    {reservation.location && (
                      <div className="flex items-center gap-2 text-sm">
                        <MapPin className="h-4 w-4 text-primary" />
                        <span className="truncate">
                          {reservation.location.city}, {reservation.location.state}
                        </span>
                      </div>
                    )}
                  </div>
                  
                  {(reservation.table || reservation.special_requests) && (
                    <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-dashed">
                      {reservation.table && (
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Table Assignment</p>
                          <p className="text-sm font-medium">
                            Table {reservation.table.table_number} 
                            {reservation.table.section && <span className="text-muted-foreground font-normal"> — {reservation.table.section}</span>}
                          </p>
                        </div>
                      )}
                      
                      {reservation.special_requests && (
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Special Requests</p>
                          <p className="text-sm italic text-muted-foreground line-clamp-2">
                            "{reservation.special_requests}"
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                  
                  <div className="pt-4 border-t flex flex-col sm:flex-row justify-between items-center gap-4">
                    <p className="text-xs text-muted-foreground">
                      Booked on {format(new Date(reservation.created_at), "MMM d, yyyy 'at' h:mm a")}
                    </p>
                    
                    <div className="flex gap-2 w-full sm:w-auto">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="flex-1 sm:flex-none gap-2"
                        onClick={() => navigate(`/reservations/${reservation.id}`)}
                      >
                        <ExternalLink className="h-4 w-4" />
                        Details
                      </Button>
                      {(reservation.status === "pending" || reservation.status === "confirmed") && (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="flex-1 sm:flex-none gap-2 text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => handleCancel(reservation.id)}
                        >
                          <XCircle className="h-4 w-4" />
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Container>
  );
}
