import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { reservationApi } from "@/api/reservation";
import { Reservation, Profile } from "@/api/types";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Check, X } from "lucide-react";

const extendedReservationApi = {
  ...reservationApi,
  getAll: async () => {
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

  const { 
    data: reservations, 
    isLoading, 
    error, 
    refetch 
  } = useQuery({
    queryKey: ["reservations"],
    queryFn: () => extendedReservationApi.getAll(),
  });

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await extendedReservationApi.updateStatus(id, newStatus);
      
      if (newStatus === 'confirmed') {
        toast.success('Reservation confirmed! The customer has been notified.');
      } else if (newStatus === 'cancelled') {
        toast.success('Reservation cancelled. The customer has been notified.');
      } else if (newStatus === 'completed') {
        toast.success('Reservation marked as completed.');
      }
      
      refetch();
    } catch (error) {
      console.error("Error updating reservation status:", error);
      toast.error("Failed to update reservation status");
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
                              onClick={() => handleStatusChange(reservation.id, 'confirmed')}
                              title="Confirm Reservation"
                            >
                              <Check className="h-4 w-4 text-green-600" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => handleStatusChange(reservation.id, 'cancelled')}
                              title="Cancel Reservation"
                            >
                              <X className="h-4 w-4 text-red-600" />
                            </Button>
                          </>
                        )}
                        {reservation.status === 'confirmed' && (
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => handleStatusChange(reservation.id, 'completed')}
                            title="Mark as Completed"
                          >
                            <Check className="h-4 w-4 text-blue-600" />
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
    </div>
  );
}
