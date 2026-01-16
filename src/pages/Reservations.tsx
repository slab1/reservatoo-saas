import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { reservationApi } from "@/api/reservation";
import { Reservation } from "@/api/types";
import { ReservationStatus } from "@/components/ReservationStatus";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/layout/page-header";
import { format } from "date-fns";
import { CalendarDays, Clock, Users, MapPin } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { isApiError } from "@/api/utils";

export default function ReservationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const { 
    data: reservationsData = [], 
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

  useEffect(() => {
    if (reservationsData) {
      setReservations(reservationsData);
    }
  }, [reservationsData]);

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
        <div className="text-center">
          <p>Error loading reservations: {(error as Error).message}</p>
          <Button onClick={() => refetch()} className="mt-4">
            Try Again
          </Button>
        </div>
      </Container>
    );
  }

  return (
    <Container>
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
            <CardContent className="text-center py-12">
              <CalendarDays className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No reservations found</h3>
              <p className="text-muted-foreground mb-6">
                You haven't made any reservations yet. Start exploring restaurants and make your first booking!
              </p>
              <Button asChild>
                <a href="/restaurants">Browse Restaurants</a>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {reservations.map((reservation) => (
              <Card key={reservation.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-xl">
                        {reservation.restaurant?.name || "Restaurant"}
                      </CardTitle>
                      <CardDescription>
                        Reservation ID: {reservation.id.slice(0, 8)}...
                      </CardDescription>
                    </div>
                    <ReservationStatus status={reservation.status} />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">
                        {format(new Date(reservation.reservation_date), "EEEE, MMMM d, yyyy")}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">
                        {reservation.reservation_time}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">
                        {reservation.guest_count} {reservation.guest_count === 1 ? "guest" : "guests"}
                      </span>
                    </div>
                    
                    {reservation.location && (
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">
                          {reservation.location.city}, {reservation.location.state}
                        </span>
                      </div>
                    )}
                  </div>
                  
                  {reservation.table && (
                    <div className="mt-4 pt-4 border-t">
                      <p className="text-sm text-muted-foreground">
                        Table: {reservation.table.table_number} 
                        {reservation.table.section && ` (${reservation.table.section})`}
                      </p>
                    </div>
                  )}
                  
                  {reservation.special_requests && (
                    <div className="mt-4 pt-4 border-t">
                      <p className="text-sm font-medium mb-1">Special Requests:</p>
                      <p className="text-sm text-muted-foreground">
                        {reservation.special_requests}
                      </p>
                    </div>
                  )}
                  
                  <div className="mt-4 pt-4 border-t flex justify-between items-center">
                    <p className="text-xs text-muted-foreground">
                      Created: {format(new Date(reservation.created_at), "MMM d, yyyy 'at' h:mm a")}
                    </p>
                    
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => navigate(`/reservation/${reservation.id}`)}
                      >
                        View Details
                      </Button>
                      {(reservation.status === "pending" || reservation.status === "confirmed") && (
                        <Button 
                          variant="destructive" 
                          size="sm"
                          disabled={cancellingId === reservation.id}
                          onClick={async () => {
                            if (window.confirm("Are you sure you want to cancel this reservation?")) {
                              setCancellingId(reservation.id);
                              try {
                                await reservationApi.cancel(reservation.id);
                                toast.success("Reservation cancelled successfully");
                                refetch();
                              } catch (error) {
                                console.error("Error cancelling reservation:", error);
                                toast.error("Failed to cancel reservation");
                              } finally {
                                setCancellingId(null);
                              }
                            }
                          }}
                        >
                          {cancellingId === reservation.id ? "Cancelling..." : "Cancel"}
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
