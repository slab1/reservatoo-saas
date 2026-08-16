/**
 * Special Event Details Page
 * Displays detailed information about a special event
 */

import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, Users, DollarSign, MapPin, ArrowLeft, Edit, Trash2, CheckCircle, XCircle } from 'lucide-react';
import { specialEventApi } from '@/api/specialEvent';
import { useAuth } from '@/hooks/use-auth';
import { SEO } from '@/components/seo/SEO';
import { toast } from 'sonner';

export default function SpecialEventDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [event, setEvent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [orderItems, setOrderItems] = useState<any[]>([]);

  useEffect(() => {
    const fetchEvent = async () => {
      if (!id) return;

      try {
        setLoading(true);
        
        // Check if user is owner or the event belongs to the user
        const eventData = await specialEventApi.getById(id);
        
        if (!eventData) {
          toast.error('Event not found');
          navigate('/special-events');
          return;
        }

        // Check permissions
        if (user?.is_owner || user?.id === eventData.user_id) {
          setEvent(eventData);
          
          // Fetch order items if available
          if (eventData.id) {
            const items = await specialEventApi.getOrderItems(eventData.id);
            setOrderItems(items);
          }
        } else {
          toast.error('You do not have permission to view this event');
          navigate('/special-events');
        }
      } catch (error) {
        console.error('Error fetching event:', error);
        toast.error('Failed to load event details');
        navigate('/special-events');
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [id, user, navigate]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long'
    });
  };

  const formatTime = (timeString: string) => {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const formatDuration = (startTime: string, endTime: string) => {
    const start = new Date(`1970-01-01T${startTime}`);
    const end = new Date(`1970-01-01T${endTime}`);
    const diff = end.getTime() - start.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  const statusColors: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    confirmed: 'bg-green-100 text-green-800',
    completed: 'bg-blue-100 text-blue-800',
    cancelled: 'bg-red-100 text-red-800',
  };

  const paymentStatusColors: Record<string, string> = {
    not_required: 'bg-gray-100 text-gray-800',
    pending_deposit: 'bg-yellow-100 text-yellow-800',
    deposit_paid: 'bg-green-100 text-green-800',
    fully_paid: 'bg-blue-100 text-blue-800',
    refunded: 'bg-purple-100 text-purple-800',
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this event?')) return;

    try {
      const success = await specialEventApi.delete(id);
      if (success) {
        toast.success('Event deleted successfully');
        navigate('/special-events');
      } else {
        toast.error('Failed to delete event');
      }
    } catch (error) {
      console.error('Error deleting event:', error);
      toast.error('Failed to delete event');
    }
  };

  const handleConfirm = async () => {
    if (!id) return;

    try {
      await specialEventApi.updateStatus(id, 'confirmed');
      toast.success('Event confirmed');
      setEvent({ ...event, status: 'confirmed' });
    } catch (error) {
      console.error('Error confirming event:', error);
      toast.error('Failed to confirm event');
    }
  };

  const handleCancel = async () => {
    if (!id || !window.confirm('Are you sure you want to cancel this event?')) return;

    try {
      await specialEventApi.updateStatus(id, 'cancelled');
      toast.success('Event cancelled');
      setEvent({ ...event, status: 'cancelled' });
    } catch (error) {
      console.error('Error cancelling event:', error);
      toast.error('Failed to cancel event');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Loading event details...</p>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Event Not Found</CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link to="/special-events">Back to Events</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <SEO
        title={`${event.name} - Special Event Details`}
        description={`Details for ${event.name} special event`}
        canonical={`/special-events/${event.id}`}
      />

      {/* Header */}
      <div className="container mx-auto px-4 md:px-6 py-8">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="outline" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{event.name}</h1>
            <p className="text-muted-foreground">Special Event Details</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 md:px-6 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Event Details Card */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl">{event.name}</CardTitle>
                    <CardDescription>
                      {event.event_type ? event.event_type.replace(/_/g, ' ') : 'Special Event'}
                    </CardDescription>
                  </div>
                  <Badge className={statusColors[event.status] || 'bg-gray-100'}>
                    {event.status}
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-6">
                {/* Description */}
                {event.description && (
                  <div>
                    <h3 className="font-semibold mb-2">Description</h3>
                    <p className="text-muted-foreground">{event.description}</p>
                  </div>
                )}

                {/* Date & Time */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>{formatDate(event.event_date || event.date)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>{formatTime(event.start_time || '19:00')} - {formatTime(event.end_time || '22:00')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">Duration: {formatDuration(event.start_time || '19:00', event.end_time || '22:00')}</span>
                  </div>
                </div>

                {/* Location & Guests */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {event.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span>{event.location.location_name || 'N/A'}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span>{event.guest_count || event.party_size || 'N/A'} guests</span>
                  </div>
                </div>

                {/* Pricing */}
                {(event.quote_estimate || event.deposit_amount) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {event.quote_estimate && (
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4" />
                        <span className="font-semibold">Quote: ${event.quote_estimate.toLocaleString()}</span>
                      </div>
                    )}
                    {event.deposit_amount && (
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4" />
                        <span className="font-semibold">Deposit: ${event.deposit_amount.toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Payment Status */}
                {event.payment_status && (
                  <div className="flex items-center gap-2">
                    <Badge className={paymentStatusColors[event.payment_status] || 'bg-gray-100'}>
                      Payment: {event.payment_status.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                )}

                {/* Special Requests */}
                {event.special_requests && (
                  <div>
                    <h3 className="font-semibold mb-2">Special Requests</h3>
                    <p className="text-muted-foreground">{event.special_requests}</p>
                  </div>
                )}

                {/* Order Items */}
                {orderItems.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-4">Order Items</h3>
                    <div className="border rounded-lg overflow-hidden">
                      <table className="w-full text-sm">
                        <thead className="bg-muted/50">
                          <tr>
                            <th className="p-3 text-left">Item</th>
                            <th className="p-3 text-right">Price</th>
                          </tr>
                        </thead>
                        <tbody>
                          {orderItems.map((item) => (
                            <tr key={item.id} className="border-t">
                              <td className="p-3">{item.menu_item?.name || item.name}</td>
                              <td className="p-3 text-right">${(item.price || 0).toFixed(2)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Actions */}
                {user?.is_owner && event.status === 'pending' && (
                  <div className="flex gap-4 pt-4">
                    <Button onClick={handleConfirm} className="gap-2">
                      <CheckCircle className="h-4 w-4" />
                      Confirm Event
                    </Button>
                    <Button variant="outline" onClick={handleCancel} className="gap-2">
                      <XCircle className="h-4 w-4" />
                      Cancel Event
                    </Button>
                  </div>
                )}

                {user?.is_owner && (
                  <div className="flex gap-4 pt-4">
                    <Button variant="outline" asChild>
                      <Link to={`/special-events/edit/${event.id}`}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Event
                      </Link>
                    </Button>
                    <Button variant="outline" className="text-red-600" onClick={handleDelete}>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete Event
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Event Info Card */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Event Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Event ID</span>
                    <span className="font-mono text-sm">{event.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Created</span>
                    <span className="text-sm">{new Date(event.created_at).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Last Updated</span>
                    <span className="text-sm">{new Date(event.updated_at).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Event Type</span>
                    <span className="text-sm">{event.event_type ? event.event_type.replace(/_/g, ' ') : 'N/A'}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            {user?.is_owner && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button asChild className="w-full justify-start" variant="ghost">
                    <Link to={`/special-events/edit/${event.id}`}>
                      Edit Event
                    </Link>
                  </Button>
                  <Button className="w-full justify-start" variant="ghost" onClick={() => window.print()}>
                    Print Details
                  </Button>
                  <Button asChild className="w-full justify-start" variant="ghost">
                    <Link to="/special-events">
                      View All Events
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

