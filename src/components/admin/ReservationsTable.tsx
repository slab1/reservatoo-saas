
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { reservationApi } from "@/api/reservation";
import { Reservation, Profile } from "@/api/types";
import { handleApiError, isApiError } from "@/api/utils";
import { supabase } from "@/integrations/supabase/client";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Check, X, Bell, MessageSquare } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";

const extendedReservationApi = {
  ...reservationApi,
  getAll: async (): Promise<Reservation[]> => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select("*, user:user_id(*), location:restaurant_location_id(*, restaurant:restaurant_id(*)), table:table_id(*)");
      
      if (error) {
        throw error;
      }
      
      return data as unknown as Reservation[];
    } catch (error) {
      console.error("Error fetching all reservations:", error);
      handleApiError(error);
      return [];
    }
  },
  updateStatus: async (id: string, status: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .update({ status })
        .eq("id", id)
        .select();
      
      if (error) {
        throw error;
      }
      
      return data;
    } catch (error) {
      console.error("Error updating reservation status:", error);
      throw error;
    }
  },
  sendConfirmationEmail: async (reservationId: string) => {
    try {
      const response = await fetch(`https://reewcfpjlnufktvahtii.supabase.co/functions/v1/send-reservation-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJlZXdjZnBqbG51Zmt0dmFodGlpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDIwNzQxNTUsImV4cCI6MjA1NzY1MDE1NX0.nr7hXeKEvsVSi0qvQjb1_0SZz8Lx0JyHRbwTdcrVCcY`,
        },
        body: JSON.stringify({ reservationId })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to send confirmation email');
      }

      return await response.json();
    } catch (error: any) {
      throw error;
    }
  }
};

export function ReservationsTable() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancellationReason, setCancellationReason] = useState("");
  const [notificationMsg, setNotificationMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { 
    data: reservations, 
    isLoading, 
    error, 
    refetch 
  } = useQuery({
    queryKey: ["reservations"],
    queryFn: () => extendedReservationApi.getAll(),
  });

  useEffect(() => {
    // Set up real-time listener for reservation status changes
    const channel = reservationApi.subscribeToStatusChanges(payload => {
      console.log('Reservation update:', payload);
      toast.info(
        `Reservation for ${payload.new.id.substring(0, 8)} has been updated`,
        {
          description: `Status changed to ${payload.new.status}`,
          action: {
            label: "View",
            onClick: () => refetch(),
          },
        }
      );
      refetch();
    });

    return () => {
      // Clean up the subscription when component unmounts
      channel.unsubscribe();
    };
  }, [refetch]);

  const handleStatusChange = async (id: string, newStatus: string, reason?: string) => {
    try {
      setIsSubmitting(true);
      await extendedReservationApi.updateStatus(id, newStatus);
      
      if (newStatus === 'confirmed') {
        try {
          await extendedReservationApi.sendConfirmationEmail(id);
          toast.success('Reservation confirmed! The customer has been notified via email.');
        } catch (emailError) {
          handleApiError(emailError);
          toast.error("Reservation confirmed, but failed to send email notification.");
        }
      } else if (newStatus === 'cancelled') {
        toast.success(`Reservation cancelled. ${reason ? 'Reason noted.' : ''}`);
      } else if (newStatus === 'completed') {
        toast.success('Reservation marked as completed.');
      }
      
      setSelectedReservation(null);
      setCancellationReason("");
      setNotificationMsg("");
      refetch();
    } catch (error: any) {
      toast.error("Failed to update reservation status");
    } finally {
      setIsSubmitting(false);
      setConfirmDialogOpen(false);
      setCancelDialogOpen(false);
    }
  };

  const filteredReservations = reservations?.filter(reservation => {
    if (statusFilter !== "all" && reservation.status !== statusFilter) {
      return false;
    }
    
    const searchLower = searchTerm.toLowerCase();
    const userEmail = typeof reservation.user === 'object' && reservation.user !== null 
      ? (reservation.user as Profile).email?.toLowerCase() || ""
      : "";
    const userName = typeof reservation.user === 'object' && reservation.user !== null
      ? `${(reservation.user as Profile).first_name} ${(reservation.user as Profile).last_name}`.toLowerCase()
      : "";
    const dateStr = reservation.reservation_date;
    
    return userEmail.includes(searchLower) || 
           userName.includes(searchLower) || 
           dateStr.includes(searchLower);
  }) || [];

  if (error) {
    return <div>Error loading reservations: {(error as Error).message}</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Reservations</h2>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
        <Input
          placeholder="Search by customer, email, or date..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-xs"
        />
        
        <div className="flex items-center gap-2">
          <span className="text-sm">Status:</span>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="confirmed">Confirmed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div>Loading reservations...</div>
      ) : (
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Date & Time</TableHead>
                <TableHead>Party Size</TableHead>
                <TableHead>Restaurant</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredReservations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center">
                    No reservations found
                  </TableCell>
                </TableRow>
              ) : (
                filteredReservations.map((reservation) => (
                  <TableRow key={reservation.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {typeof reservation.user === 'object' && reservation.user ? 
                            `${(reservation.user as Profile).first_name} ${(reservation.user as Profile).last_name}` : 
                            "Unknown"}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {typeof reservation.user === 'object' && reservation.user ? 
                            (reservation.user as Profile).email : ""}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{reservation.reservation_date}</div>
                      <div className="text-sm text-muted-foreground">{reservation.reservation_time}</div>
                    </TableCell>
                    <TableCell>{reservation.party_size}</TableCell>
                    <TableCell>
                      {typeof reservation.location === 'object' && reservation.location ? 
                        (reservation.location as any).restaurant?.name || "Unknown Restaurant" : 
                        "Unknown Restaurant"}
                    </TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        reservation.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                        reservation.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        reservation.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {reservation.status}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {reservation.status === 'pending' && (
                          <>
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => {
                                setSelectedReservation(reservation);
                                setConfirmDialogOpen(true);
                              }}
                            >
                              <Check className="h-4 w-4 mr-1" />
                              Confirm
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => {
                                setSelectedReservation(reservation);
                                setCancelDialogOpen(true);
                              }}
                            >
                              <X className="h-4 w-4 mr-1" />
                              Cancel
                            </Button>
                          </>
                        )}
                        {reservation.status === 'confirmed' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleStatusChange(reservation.id, 'completed')}
                          >
                            Mark Complete
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Confirmation Dialog */}
      <Dialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Reservation</DialogTitle>
            <DialogDescription>
              Are you sure you want to confirm this reservation? An email notification will be sent to the customer.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Textarea
              placeholder="Optional notification message..."
              value={notificationMsg}
              onChange={(e) => setNotificationMsg(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => selectedReservation && handleStatusChange(selectedReservation.id, 'confirmed')}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Confirming...' : 'Confirm Reservation'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancellation Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Reservation</DialogTitle>
            <DialogDescription>
              Please provide a reason for cancelling this reservation.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Textarea
              placeholder="Reason for cancellation..."
              value={cancellationReason}
              onChange={(e) => setCancellationReason(e.target.value)}
              required
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive"
              onClick={() => selectedReservation && handleStatusChange(selectedReservation.id, 'cancelled', cancellationReason)}
              disabled={isSubmitting || !cancellationReason.trim()}
            >
              {isSubmitting ? 'Cancelling...' : 'Cancel Reservation'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
