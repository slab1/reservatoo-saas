
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { reservationApi } from "@/api/reservation";
import { useAuth } from "@/hooks/use-auth";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { X, Calendar, FileText } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";

export default function Reservations() {
  const { user } = useAuth();
  const [showCancelled, setShowCancelled] = useState(false);
  
  const { 
    data: reservations = [], 
    isLoading, 
    error, 
    refetch 
  } = useQuery({
    queryKey: ["user-reservations", user?.id],
    queryFn: () => user ? reservationApi.getByUserId(user.id) : Promise.resolve([]),
    enabled: !!user
  });

  const handleCancelReservation = async (id: string) => {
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

  const activeReservations = reservations.filter(res => 
    res.status !== "cancelled" && 
    res.status !== "completed"
  );

  const cancelledOrCompletedReservations = reservations.filter(res => 
    res.status === "cancelled" || 
    res.status === "completed"
  );

  const displayReservations = showCancelled ? cancelledOrCompletedReservations : activeReservations;

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold mb-4">My Reservations</h1>
          <p className="mb-6">Please log in to view your reservations</p>
          <Button asChild>
            <Link to="/login">Log In</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <h1 className="text-2xl font-bold">My Reservations</h1>
        <div className="mt-4 md:mt-0">
          <Button 
            variant="outline" 
            onClick={() => setShowCancelled(!showCancelled)}
          >
            {showCancelled ? "Show Active Reservations" : "Show Past & Cancelled"}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-8">Loading your reservations...</div>
      ) : error ? (
        <div className="text-center py-8 text-red-500">
          Error loading reservations. Please try again later.
        </div>
      ) : displayReservations.length === 0 ? (
        <div className="text-center py-12 bg-muted rounded-lg">
          <Calendar className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-xl font-medium mb-2">
            {showCancelled 
              ? "No past or cancelled reservations" 
              : "No upcoming reservations"}
          </h3>
          <p className="text-muted-foreground mb-6">
            {showCancelled 
              ? "You don't have any completed or cancelled reservations yet" 
              : "You don't have any active reservations scheduled"}
          </p>
          {!showCancelled && (
            <Button asChild>
              <Link to="/restaurants">Find a Restaurant</Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="bg-card border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Restaurant</TableHead>
                <TableHead>Date & Time</TableHead>
                <TableHead>Party Size</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayReservations.map((reservation) => (
                <TableRow key={reservation.id}>
                  <TableCell className="font-medium">
                    {reservation.location?.restaurant?.name || "Unknown Restaurant"}
                  </TableCell>
                  <TableCell>
                    <div>
                      {reservation.reservation_date
                        ? format(new Date(reservation.reservation_date), "MMM dd, yyyy")
                        : "Unknown date"}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {reservation.reservation_time}
                    </div>
                  </TableCell>
                  <TableCell>{reservation.party_size} guests</TableCell>
                  <TableCell>
                    <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      reservation.status === "confirmed" ? "bg-green-100 text-green-800" :
                      reservation.status === "pending" ? "bg-yellow-100 text-yellow-800" :
                      reservation.status === "cancelled" ? "bg-red-100 text-red-800" :
                      reservation.status === "completed" ? "bg-blue-100 text-blue-800" :
                      "bg-gray-100 text-gray-800"
                    }`}>
                      {reservation.status.charAt(0).toUpperCase() + reservation.status.slice(1)}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    {!showCancelled && reservation.status !== "cancelled" && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleCancelReservation(reservation.id)}
                      >
                        <X className="h-4 w-4 mr-1" />
                        Cancel
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
