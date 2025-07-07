
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { reservationApi } from "@/api/reservation";
import { Reservation, Profile } from "@/api/types";
import { handleApiError } from "@/api/utils";
import { supabase } from "@/integrations/supabase/client";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { ReservationFilters } from "./ReservationFilters";
import { ReservationDialogs } from "./ReservationDialogs";
import { ReservationTableRow } from "./ReservationTableRow";
import { sendReservationConfirmationEmail } from "@/api/reservation/email";
import { ErrorHandler } from "@/utils/error-handling";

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
    return ErrorHandler.withErrorHandling(async () => {
      setIsSubmitting(true);
      await extendedReservationApi.updateStatus(id, newStatus);
      
      if (newStatus === 'confirmed') {
        try {
          await sendReservationConfirmationEmail(id);
          toast.success('Reservation confirmed! The customer has been notified via email.');
        } catch (emailError) {
          console.error('Email sending failed:', emailError);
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
    }, { context: 'reservation_status_update', reservationId: id, newStatus }).finally(() => {
      setIsSubmitting(false);
      setConfirmDialogOpen(false);
      setCancelDialogOpen(false);
    });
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

      <ReservationFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
      />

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
                  <ReservationTableRow
                    key={reservation.id}
                    reservation={reservation}
                    onConfirm={(reservation) => {
                      setSelectedReservation(reservation);
                      setConfirmDialogOpen(true);
                    }}
                    onCancel={(reservation) => {
                      setSelectedReservation(reservation);
                      setCancelDialogOpen(true);
                    }}
                    onMarkComplete={(id) => handleStatusChange(id, 'completed')}
                  />
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      <ReservationDialogs
        selectedReservation={selectedReservation}
        confirmDialogOpen={confirmDialogOpen}
        cancelDialogOpen={cancelDialogOpen}
        onConfirmDialogOpenChange={setConfirmDialogOpen}
        onCancelDialogOpenChange={setCancelDialogOpen}
        cancellationReason={cancellationReason}
        onCancellationReasonChange={setCancellationReason}
        notificationMsg={notificationMsg}
        onNotificationMsgChange={setNotificationMsg}
        isSubmitting={isSubmitting}
        onConfirm={() => selectedReservation && handleStatusChange(selectedReservation.id, 'confirmed')}
        onCancel={() => selectedReservation && handleStatusChange(selectedReservation.id, 'cancelled', cancellationReason)}
      />
    </div>
  );
}
