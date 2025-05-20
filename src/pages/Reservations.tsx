
import React, { useState, useEffect } from 'react';
import { useAuth } from "@/hooks/use-auth";
import { reservationApi } from "@/api/reservation";
import { Reservation } from "@/api/types";
import { Link, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { CalendarDays, Clock, Users, MapPin, Utensils, Loader2, Eye, XCircle } from "lucide-react";
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ReservationStatus } from '@/components/ReservationStatus';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from 'sonner';

export default function Reservations() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null);

  useEffect(() => {
    async function fetchReservations() {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        const userReservations = await reservationApi.getByUserId(user.id) as Reservation[] | { error: any }; // Explicitly type to check for error
        if (Array.isArray(userReservations)) { // Check if the result is an array of Reservations
          setReservations(userReservations);
        } else if ('error' in userReservations && userReservations.error) {
          console.error("API Error fetching reservations:", userReservations.error);
          // Optionally set an error state here to display a message to the user
        }
      } catch (error: any) {
        console.error("Error fetching reservations:", error);
      }

        setLoading(false);
    }

    fetchReservations();
  }, [user]);

  const handleCancelReservation = async (id: string) => {
    try {
      await reservationApi.cancel(id);
      toast.success("Reservation cancelled successfully");
      // Refresh the reservations list
      const updatedReservations = await reservationApi.getByUserId(user!.id);
      if (Array.isArray(updatedReservations)) {
      setReservations(updatedReservations);
      }
      setSelectedReservation(null);
    } catch (error) {
      console.error("Error cancelling reservation:", error);
      toast.error("Failed to cancel reservation");
    }
  };

  if (authLoading) {
    return (
      <div>
        <Header />
        <div className="container mx-auto py-20 text-center">
          <Loader2 className="h-6 w-6 animate-spin mx-auto mb-4" />
          <p>Loading your reservations...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return (
      <div>
        <Header />
        <div className="container mx-auto py-20 text-center">
          <h1 className="text-3xl font-bold">Please log in</h1>
          <p className="mt-4">You need to be logged in to view your reservations.</p>
          <Button asChild className="mt-6">
            <Link to="/login">Log In</Link>
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  if (loading) {
    return (
      <div>
        <Header />
        <div className="container mx-auto py-20 text-center">
          <Loader2 className="h-6 w-6 animate-spin mx-auto mb-4" />
          <p>Loading your reservations...</p>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div>
      <Header />
      <main className="container mx-auto py-12 px-4">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="text-center">
            <h1 className="text-3xl font-bold">Your Reservations</h1>
            <p className="text-muted-foreground">
              Manage your upcoming and past restaurant bookings.
            </p>
          </div>

          {reservations.length === 0 ? (
            <Card className="text-center">
              <CardHeader>
                <CardTitle>No reservations found</CardTitle>
                <CardDescription>Book a table at your favorite restaurant!</CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild>
                  <Link to="/restaurants">Find a Restaurant</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            reservations.map((reservation) => (
              <Card key={reservation.id} className="overflow-hidden">
                <CardHeader className="bg-muted/50">
                  <CardTitle>
                    <div className="flex items-center gap-2">
                      <Utensils className="h-4 w-4" />
                      Reservation at {reservation.location?.restaurant?.name || "Unknown Restaurant"}
                    </div>
                  </CardTitle>
                  <CardDescription>
                    {format(new Date(reservation.reservation_date), 'PPP')} at {reservation.reservation_time}
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 pt-6">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>{reservation.reservation_time}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span>{reservation.party_size} guests</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span>{reservation.location?.address}, {reservation.location?.city}</span>
                  </div>
                  <div className="mb-2">
                    <ReservationStatus status={reservation.status} />
                  </div>
                </CardContent>
                <CardFooter className="flex justify-end gap-2 bg-muted/20 py-3">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline" onClick={() => setSelectedReservation(reservation)}>
                        <Eye className="h-4 w-4 mr-2" /> View Details
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Reservation Details</DialogTitle>
                        <DialogDescription>
                          {reservation.location?.restaurant?.name} on {format(new Date(reservation.reservation_date), 'PPP')}
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <h4 className="text-sm font-medium">Date</h4>
                            <p>{format(new Date(reservation.reservation_date), 'PPP')}</p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Time</h4>
                            <p>{reservation.reservation_time}</p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Party Size</h4>
                            <p>{reservation.party_size} people</p>
                          </div>
                          <div>
                            <h4 className="text-sm font-medium">Status</h4>
                            <ReservationStatus status={reservation.status} />
                          </div>
                          {reservation.special_requests && (
                            <div className="col-span-2">
                              <h4 className="text-sm font-medium">Special Requests</h4>
                              <p className="text-sm">{reservation.special_requests}</p>
                            </div>
                          )}
                        </div>
                        
                        {reservation.status !== 'cancelled' && (
                          <div className="pt-4 border-t">
                            <Button 
                              variant="destructive" 
                              onClick={() => handleCancelReservation(reservation.id)}
                            >
                              <XCircle className="h-4 w-4 mr-2" /> Cancel Reservation
                            </Button>
                          </div>
                        )}
                      </div>
                    </DialogContent>
                  </Dialog>
                </CardFooter>
              </Card>
            ))
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
