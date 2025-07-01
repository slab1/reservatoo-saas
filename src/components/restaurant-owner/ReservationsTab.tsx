import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth";
import { reservationApi } from "@/api/reservation";
import { locationApi } from "@/api/location";
import { Reservation, RestaurantLocation } from "@/api/types";
import { Button } from "@/components/ui/button";

export function ReservationsTab() {
  const { user } = useAuth();
  const [locations, setLocations] = useState<RestaurantLocation[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<string>("");
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchLocations() {
      if (!user) return;
      setLoading(true);
      setError(null);
      try {
        // Get all locations for this owner's restaurant(s)
        // Assuming user.id is restaurant_owner or restaurant_id
        const data = await locationApi.getByRestaurant(user.id);
        if (Array.isArray(data)) setLocations(data);
      } catch (err) {
        setError("Failed to load locations");
      } finally {
        setLoading(false);
      }
    }
    fetchLocations();
  }, [user]);

  useEffect(() => {
    async function fetchReservations() {
      if (!selectedLocation) return;
      setLoading(true);
      setError(null);
      try {
        const data = await reservationApi.getByLocationId(selectedLocation);
        setReservations(data);
      } catch (err) {
        setError("Failed to load reservations");
      } finally {
        setLoading(false);
      }
    }
    fetchReservations();
  }, [selectedLocation]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Reservations Management</CardTitle>
        <CardDescription>Manage your restaurant reservations</CardDescription>
      </CardHeader>
      <CardContent>
        {error && <div className="text-red-600 mb-2">{error}</div>}
        {loading && <div>Loading...</div>}
        <div className="mb-4">
          <label className="block mb-1 font-medium">Select Location:</label>
          <select
            className="border px-2 py-1 rounded"
            value={selectedLocation}
            onChange={e => setSelectedLocation(e.target.value)}
          >
            <option value="">-- Select a location --</option>
            {locations.map(loc => (
              <option key={loc.id} value={loc.id}>
                {loc.address}, {loc.city}
              </option>
            ))}
          </select>
        </div>
        {selectedLocation && (
          <div>
            <h3 className="font-semibold mb-2">Reservations</h3>
            {reservations.length === 0 ? (
              <div>No reservations found for this location.</div>
            ) : (
              <table className="min-w-full border mb-4">
                <thead>
                  <tr>
                    <th className="border px-2 py-1">Date</th>
                    <th className="border px-2 py-1">Time</th>
                    <th className="border px-2 py-1">Party Size</th>
                    <th className="border px-2 py-1">Status</th>
                    <th className="border px-2 py-1">Customer</th>
                  </tr>
                </thead>
                <tbody>
                  {reservations.map(res => (
                    <tr key={res.id}>
                      <td className="border px-2 py-1">{res.reservation_date}</td>
                      <td className="border px-2 py-1">{res.reservation_time}</td>
                      <td className="border px-2 py-1">{res.party_size}</td>
                      <td className="border px-2 py-1">{res.status}</td>
                      <td className="border px-2 py-1">{res.user?.first_name} {res.user?.last_name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
