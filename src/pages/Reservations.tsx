import React, { useState, useEffect } from 'react';
import { useAuth } from "@/hooks/use-auth";
import { reservationApi } from "@/api/reservation";
import { Reservation } from "@/api/types";
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { CalendarDays, Clock, Users, MapPin, Utensils, Loader2 } from "lucide-react";
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ReservationStatus } from '@/components/ReservationStatus';

export default function Reservations() {
  const { user, isLoading: authLoading } = useAuth();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchReservations() {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        const userReservations = await reservationApi.getByUserId(user.id);
        setReservations(userReservations);
      } catch (error) {
        console.error("Error fetching reservations:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchReservations();
  }, [user]);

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
              <Card key={reservation.id}>
                <CardHeader>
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
                <CardContent className="grid gap-4">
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
                  <div className="mb-4">
                    <ReservationStatus status={reservation.status} />
                  </div>
                </CardContent>
                <CardFooter className="flex justify-end">
                  <Button variant="outline">
                    View Details
                  </Button>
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
