
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { reservationApi } from "@/api/reservation";
import { Reservation } from "@/api/types";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/layout/page-header";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarRange, ArrowRightIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { cancelReservation } from "@/api/reservation/mutations";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatDistance } from "date-fns";

export function ReservationsPage() {
  const { user } = useAuth();
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [reservations, setReservations] = useState<Reservation[]>([]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["userReservations", user?.id],
    queryFn: () => (user ? reservationApi.getByUserId(user.id) : Promise.resolve([])),
    enabled: !!user,
  });

  useEffect(() => {
    if (data) {
      setReservations(data || []);
    }
  }, [data]);

  const handleCancelReservation = async (reservationId: string) => {
    if (window.confirm("Are you sure you want to cancel this reservation?")) {
      try {
        await cancelReservation(reservationId);
        toast.success("Reservation cancelled successfully");
        refetch();
      } catch (error) {
        console.error("Error cancelling reservation:", error);
        toast.error("Failed to cancel reservation");
      }
    }
  };

  const getUpcomingReservations = () => {
    const now = new Date();
    return reservations.filter((res) => {
      const resDateTime = new Date(`${res.reservation_date}T${res.reservation_time}`);
      return resDateTime > now && res.status !== "cancelled";
    }).sort((a, b) => {
      const aDate = new Date(`${a.reservation_date}T${a.reservation_time}`);
      const bDate = new Date(`${b.reservation_date}T${b.reservation_time}`);
      return aDate.getTime() - bDate.getTime();
    });
  };

  const getPastReservations = () => {
    const now = new Date();
    return reservations.filter((res) => {
      const resDateTime = new Date(`${res.reservation_date}T${res.reservation_time}`);
      return resDateTime <= now || res.status === "cancelled";
    }).sort((a, b) => {
      const aDate = new Date(`${a.reservation_date}T${a.reservation_time}`);
      const bDate = new Date(`${b.reservation_date}T${b.reservation_time}`);
      return bDate.getTime() - aDate.getTime(); // Reversed to show most recent first
    });
  };

  const getReservationsForSelectedDate = () => {
    if (!date) return [];
    const selectedDateStr = format(date, "yyyy-MM-dd");
    return reservations.filter((res) => res.reservation_date === selectedDateStr);
  };

  const getDayHasReservation = (day: Date) => {
    const dayStr = format(day, "yyyy-MM-dd");
    return reservations.some((res) => res.reservation_date === dayStr);
  };

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case "confirmed":
        return <Badge>Confirmed</Badge>;
      case "pending":
        return <Badge variant="outline">Pending</Badge>;
      case "cancelled":
        return <Badge variant="destructive">Cancelled</Badge>;
      case "completed":
        return <Badge variant="secondary">Completed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <Container>
        <PageHeader
          title="My Reservations"
          description="View and manage your restaurant reservations"
        />
        <div className="flex justify-center">
          <p>Loading reservations...</p>
        </div>
      </Container>
    );
  }

  if (isError) {
    return (
      <Container>
        <PageHeader
          title="My Reservations"
          description="View and manage your restaurant reservations"
        />
        <div className="flex justify-center">
          <p className="text-destructive">Error loading reservations</p>
        </div>
      </Container>
    );
  }

  const upcomingReservations = getUpcomingReservations();
  const pastReservations = getPastReservations();
  const dateReservations = getReservationsForSelectedDate();

  return (
    <Container>
      <PageHeader
        title="My Reservations"
        description="View and manage your restaurant reservations"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <Tabs defaultValue="upcoming">
            <TabsList className="mb-4">
              <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
              <TabsTrigger value="past">Past</TabsTrigger>
            </TabsList>

            <TabsContent value="upcoming">
              {upcomingReservations.length === 0 ? (
                <Card>
                  <CardContent className="pt-6 text-center">
                    <p className="text-muted-foreground">
                      You don't have any upcoming reservations.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {upcomingReservations.map((reservation) => {
                    const resDate = new Date(`${reservation.reservation_date}T${reservation.reservation_time}`);
                    const timeUntil = formatDistance(resDate, new Date(), { addSuffix: true });

                    return (
                      <Card key={reservation.id}>
                        <CardHeader className="pb-2">
                          <div className="flex justify-between">
                            <CardTitle>
                              {reservation.location?.restaurant?.name || "Restaurant"}
                            </CardTitle>
                            {getStatusBadge(reservation.status)}
                          </div>
                          <CardDescription>
                            {format(new Date(`${reservation.reservation_date}T${reservation.reservation_time}`), "EEEE, MMMM d, yyyy 'at' h:mm a")}
                            <span className="ml-2 font-medium">({timeUntil})</span>
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="pb-2">
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div>
                              <p className="text-muted-foreground">Party Size</p>
                              <p>{reservation.party_size} {reservation.party_size === 1 ? "person" : "people"}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Location</p>
                              <p>{reservation.location?.address || "Unknown location"}</p>
                            </div>
                            {reservation.table && (
                              <div>
                                <p className="text-muted-foreground">Table</p>
                                <p>Table {reservation.table.table_number}</p>
                              </div>
                            )}
                            {reservation.special_requests && (
                              <div className="col-span-2">
                                <p className="text-muted-foreground">Special Requests</p>
                                <p>{reservation.special_requests}</p>
                              </div>
                            )}
                          </div>
                        </CardContent>
                        <CardFooter>
                          {reservation.status !== 'cancelled' && (
                            <Button 
                              variant="outline" 
                              className="w-full" 
                              onClick={() => handleCancelReservation(reservation.id)}
                            >
                              <XIcon className="h-4 w-4 mr-2" /> Cancel Reservation
                            </Button>
                          )}
                        </CardFooter>
                      </Card>
                    );
                  })}
                </div>
              )}
            </TabsContent>

            <TabsContent value="past">
              {pastReservations.length === 0 ? (
                <Card>
                  <CardContent className="pt-6 text-center">
                    <p className="text-muted-foreground">
                      You don't have any past reservations.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Past Reservations</CardTitle>
                    </CardHeader>
                    <ScrollArea className="h-[400px]">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Restaurant</TableHead>
                            <TableHead>Date & Time</TableHead>
                            <TableHead>Party Size</TableHead>
                            <TableHead>Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pastReservations.map((reservation) => (
                            <TableRow key={reservation.id}>
                              <TableCell className="font-medium">
                                {reservation.location?.restaurant?.name || "Restaurant"}
                              </TableCell>
                              <TableCell>
                                {format(new Date(`${reservation.reservation_date}T${reservation.reservation_time}`), "MMM d, yyyy 'at' h:mm a")}
                              </TableCell>
                              <TableCell>{reservation.party_size} {reservation.party_size === 1 ? "person" : "people"}</TableCell>
                              <TableCell>{getStatusBadge(reservation.status)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                  </Card>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <div className="lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <CalendarRange className="mr-2 h-5 w-5" /> Reservation Calendar
              </CardTitle>
              <CardDescription>
                View your reservations by date
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                className="rounded-md border"
                modifiers={{
                  hasReservation: (day) => getDayHasReservation(day),
                }}
                modifiersStyles={{
                  hasReservation: { fontWeight: "bold", backgroundColor: "hsl(var(--primary) / 0.1)" },
                }}
              />
              
              <div className="mt-4">
                <h3 className="font-medium">
                  {date ? format(date, "MMMM d, yyyy") : "Select a date"}
                </h3>
                {dateReservations.length === 0 ? (
                  <p className="text-sm text-muted-foreground mt-2">
                    No reservations for this date
                  </p>
                ) : (
                  <ul className="space-y-2 mt-2">
                    {dateReservations.map((res) => (
                      <li key={res.id} className="text-sm border rounded-md p-2">
                        <div className="flex justify-between">
                          <span className="font-medium">{res.location?.restaurant?.name}</span>
                          {getStatusBadge(res.status)}
                        </div>
                        <div className="text-muted-foreground">
                          {res.reservation_time} • {res.party_size} {res.party_size === 1 ? "person" : "people"}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
            <CardFooter>
              <Button variant="outline" className="w-full" asChild>
                <a href="/restaurants">
                  Make New Reservation <ArrowRightIcon className="ml-2 h-4 w-4" />
                </a>
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </Container>
  );
}

export default ReservationsPage;
