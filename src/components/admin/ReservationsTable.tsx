// Suggested code may be subject to a license. Learn more: ~LicenseLog:395969409.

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
  getAll: async (): Promise<Reservation[] | HandleApiErrorReturnType> => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select("*, user:user_id(*), location:restaurant_location_id(*, restaurant:restaurant_id(*)), table:table_id(*)");
      
      if (error) {
        throw error;
      }
      
 return data as unknown as Reservation[]; // Cast is needed due to complex join
    } catch (error) {
      console.error("Error fetching all reservations:", error);
 return handleApiError(error);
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
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-reservation-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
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
          handleApiError(emailError, "Failed to send email notification.");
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
                      {reservation.location?.restaurant?.name || "Unknown"} - {reservation.location?.city || ""}
                    </TableCell>
                    <TableCell>
                      <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        reservation.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                        reservation.status === 'pending' ? 'bg-amber-100 text-amber-800' :
                        reservation.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {reservation.status.charAt(0).toUpperCase() + reservation.status.slice(1)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {reservation.status === 'pending' && (
                          <>
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => {
                                setSelectedReservation(reservation);
                                setConfirmDialogOpen(true);
                              }}
                              title="Confirm Reservation"
                            >
                              <Check className="h-4 w-4 text-green-600" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => {
                                setSelectedReservation(reservation);
                                setCancelDialogOpen(true);
                              }}
                              title="Cancel Reservation"
                            >
                              <X className="h-4 w-4 text-red-600" />
                            </Button>
                          </>
                        )}
                        {reservation.status === 'confirmed' && (
                          <>
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => handleStatusChange(reservation.id, 'completed')}
                              title="Mark as Completed"
                            >
                              <Check className="h-4 w-4 text-blue-600" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => {
                                setSelectedReservation(reservation);
                                setConfirmDialogOpen(true);
                              }}
                              title="Send Reminder"
                            >
                              <Bell className="h-4 w-4 text-amber-600" />
                            </Button>
                          </>
                        )}
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={() => {
                            setSelectedReservation(reservation);
                            setNotificationMsg(reservation.special_requests || "");
                            setConfirmDialogOpen(true);
                          }}
                          title="Send Message"
                        >
                          <MessageSquare className="h-4 w-4 text-primary" />
                        </Button>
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
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Reservation</DialogTitle>
            <DialogDescription>
              Send confirmation to the guest via email.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <div className="font-medium">Guest Information</div>
              <p>
                {typeof selectedReservation?.user === 'object' && selectedReservation?.user ? 
                  `${(selectedReservation.user as Profile).first_name} ${(selectedReservation.user as Profile).last_name}` : 
                  "Unknown Guest"}
              </p>
              <p className="text-sm text-muted-foreground">
                {typeof selectedReservation?.user === 'object' && selectedReservation?.user ? 
                  (selectedReservation.user as Profile).email : ""}
              </p>
            </div>
            <div className="space-y-2">
              <div className="font-medium">Reservation Details</div>
              <p>
                {selectedReservation?.reservation_date} at {selectedReservation?.reservation_time}
              </p>
              <p>
                {selectedReservation?.party_size} {selectedReservation?.party_size === 1 ? 'person' : 'people'}
              </p>
              {selectedReservation?.special_requests && (
                <div className="space-y-1">
                  <p className="font-medium text-sm">Special Requests:</p>
                  <p className="text-sm italic text-muted-foreground">{selectedReservation.special_requests}</p>
                </div>
              )}
            </div>
            <div className="space-y-2">
              <div className="font-medium">Additional Message (Optional)</div>
              <Textarea 
                value={notificationMsg} 
                onChange={(e) => setNotificationMsg(e.target.value)} 
                placeholder="Add any special instructions or welcome message..."
              />
            </div>
          </div>
          <DialogFooter className="flex space-x-2 sm:justify-between">
            <Button variant="outline" onClick={() => setConfirmDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => selectedReservation && handleStatusChange(selectedReservation.id, 'confirmed')}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Confirming...' : 'Confirm & Send Email'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancellation Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel Reservation</DialogTitle>
            <DialogDescription>
              Please provide a reason for cancellation.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <div className="font-medium">Guest Information</div>
              <p>
                {typeof selectedReservation?.user === 'object' && selectedReservation?.user ? 
                  `${(selectedReservation.user as Profile).first_name} ${(selectedReservation.user as Profile).last_name}` : 
                  "Unknown Guest"}
              </p>
            </div>
            <div className="space-y-2">
              <div className="font-medium">Cancellation Reason</div>
              <Textarea 
                value={cancellationReason} 
                onChange={(e) => setCancellationReason(e.target.value)} 
                placeholder="Please provide a reason for cancellation..."
              />
            </div>
          </div>
          <DialogFooter className="flex space-x-2 sm:justify-between">
            <Button variant="outline" onClick={() => setCancelDialogOpen(false)}>
              Go Back
            </Button>
            <Button 
              variant="destructive" 
              onClick={() => selectedReservation && handleStatusChange(selectedReservation.id, 'cancelled', cancellationReason)}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Cancelling...' : 'Confirm Cancellation'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
