/**
 * Special Event Details Page
 * DESIGN PASS: skeleton loading, error retry, mobile grid, token polish, a11y
 */
import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Calendar, Clock, Users, DollarSign, MapPin, ArrowLeft, Edit, Trash2, CheckCircle, XCircle, AlertTriangle, RefreshCw, CalendarX } from 'lucide-react';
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
  const [error, setError] = useState<string | null>(null);
  const [orderItems, setOrderItems] = useState<any[]>([]);

  const fetchEvent = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const eventData = await specialEventApi.getById(id);
      if (!eventData) {
        setError('not_found');
        return;
      }
      // Permission check — keep user on page with helpful error instead of silent redirect
      if (user && !user.is_owner && user.id !== (eventData as any).user_id) {
        setError('forbidden');
        return;
      }
      setEvent(eventData);
      try {
        const items = await specialEventApi.getOrderItems((eventData as any).id);
        setOrderItems(items || []);
      } catch {
        // Order items are secondary; don't block main view
      }
    } catch (err) {
      console.error('Error fetching event:', err);
      setError('We couldn’t load this event. Please try again.');
      toast.error('Failed to load event details');
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    fetchEvent();
  }, [fetchEvent]);

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Date TBD';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
  };

  const formatTime = (timeString: string) => {
    if (!timeString) return '—';
    const [h, m] = timeString.split(':');
    const hour = parseInt(h, 10);
    if (Number.isNaN(hour)) return timeString;
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${m ?? '00'} ${ampm}`;
  };

  const formatDuration = (startTime: string, endTime: string) => {
    try {
      const start = new Date(`1970-01-01T${startTime}`);
      const end = new Date(`1970-01-01T${endTime}`);
      const diff = end.getTime() - start.getTime();
      if (Number.isNaN(diff) || diff <= 0) return '—';
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      return `${hours}h ${minutes ? `${minutes}m` : ''}`.trim();
    } catch { return '—'; }
  };

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800 border-amber-200',
    confirmed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    completed: 'bg-sky-100 text-sky-800 border-sky-200',
    cancelled: 'bg-red-100 text-red-800 border-red-200',
  };

  const paymentStatusColors: Record<string, string> = {
    not_required: 'bg-muted text-muted-foreground border-border',
    pending_deposit: 'bg-amber-100 text-amber-800 border-amber-200',
    deposit_paid: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    fully_paid: 'bg-sky-100 text-sky-800 border-sky-200',
    refunded: 'bg-violet-100 text-violet-800 border-violet-200',
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this event? This cannot be undone.')) return;
    try {
      const success = await specialEventApi.delete(id);
      if (success) {
        toast.success('Event deleted');
        navigate('/special-events');
      } else {
        toast.error('Failed to delete event');
      }
    } catch (err) {
      console.error('Error deleting event:', err);
      toast.error('Failed to delete event');
    }
  };

  const handleConfirm = async () => {
    if (!id) return;
    try {
      await specialEventApi.updateStatus(id, 'confirmed');
      toast.success('Event confirmed');
      setEvent({ ...event, status: 'confirmed' });
    } catch (err) {
      console.error('Error confirming event:', err);
      toast.error('Failed to confirm event');
    }
  };

  const handleCancel = async () => {
    if (!id || !window.confirm('Cancel this event? You can contact support to re-open.')) return;
    try {
      await specialEventApi.updateStatus(id, 'cancelled');
      toast.success('Event cancelled');
      setEvent({ ...event, status: 'cancelled' });
    } catch (err) {
      console.error('Error cancelling event:', err);
      toast.error('Failed to cancel event');
    }
  };

  const handleBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate('/special-events');
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <div className="container mx-auto px-4 md:px-6 py-8">
          <div className="flex items-center gap-4 mb-6">
            <Skeleton className="h-10 w-10 rounded-md" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
        </div>
        <div className="container mx-auto px-4 md:px-6 pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader className="space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-6 w-2/3" />
                      <Skeleton className="h-4 w-1/3" />
                    </div>
                    <Skeleton className="h-6 w-20 rounded-full" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  <Skeleton className="h-20 w-full" />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                  <Skeleton className="h-24 w-full" />
                </CardContent>
              </Card>
            </div>
            <div className="space-y-6">
              <Card><CardHeader><Skeleton className="h-5 w-32" /></CardHeader><CardContent className="space-y-3"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" /></CardContent></Card>
              <Card><CardHeader><Skeleton className="h-5 w-28" /></CardHeader><CardContent className="space-y-2"><Skeleton className="h-9 w-full" /><Skeleton className="h-9 w-full" /></CardContent></Card>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !event) {
    const isNotFound = error === 'not_found' || !event;
    const isForbidden = error === 'forbidden';
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-2">
              {isForbidden ? <AlertTriangle className="h-6 w-6 text-amber-600" /> : <CalendarX className="h-6 w-6 text-muted-foreground" />}
            </div>
            <CardTitle>{isForbidden ? 'Not authorized' : isNotFound ? 'Event not found' : 'Something went wrong'}</CardTitle>
            <CardDescription className="mt-1">
              {isForbidden
                ? 'You don’t have permission to view this event. It may belong to another account.'
                : isNotFound
                ? 'This event may have been deleted or the link is incorrect.'
                : error}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row gap-3 justify-center">
            {error && error !== 'not_found' && error !== 'forbidden' ? (
              <Button onClick={fetchEvent} variant="outline" className="gap-2"><RefreshCw className="h-4 w-4" /> Try again</Button>
            ) : null}
            <Button asChild><Link to="/special-events">Back to events</Link></Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <SEO title={`${event.name} - Special Event Details`} description={`Details for ${event.name} special event`} canonical={`/special-events/${event.id}`} />

      {/* Header */}
      <div className="container mx-auto px-4 md:px-6 py-6 md:py-8">
        <div className="flex items-center gap-3 md:gap-4">
          <Button variant="outline" size="icon" onClick={handleBack} aria-label="Go back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight truncate">{event.name}</h1>
            <p className="text-sm text-muted-foreground">Special event details</p>
          </div>
        </div>
      </div>

      {/* Main */}
      <div className="container mx-auto px-4 md:px-6 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8 items-start">
          {/* Details */}
          <div className="lg:col-span-2 min-w-0">
            <Card className="overflow-hidden">
              <CardHeader className="pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <CardTitle className="text-lg md:text-xl truncate">{event.name}</CardTitle>
                    <CardDescription className="capitalize">{event.event_type ? event.event_type.replace(/_/g, ' ') : 'Special event'}</CardDescription>
                  </div>
                  <Badge variant="outline" className={`shrink-0 capitalize border ${statusColors[event.status] || 'bg-muted'}`}>
                    {event.status?.replace(/_/g, ' ') || 'pending'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {event.description && (
                  <div>
                    <h3 className="font-semibold text-sm mb-1.5">Description</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{event.description}</p>
                  </div>
                )}

                <Separator />

                {/* Date & Time — stack on mobile */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <Calendar className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
                    <span className="truncate">{formatDate(event.event_date || event.date)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
                    <span>{formatTime(event.start_time || '19:00')} – {formatTime(event.end_time || '22:00')}</span>
                  </div>
                  <div className="text-muted-foreground text-xs sm:text-sm">
                    Duration: <span className="text-foreground font-medium">{formatDuration(event.start_time || '19:00', event.end_time || '22:00')}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  {event.location && (
                    <div className="flex items-center gap-2 min-w-0">
                      <MapPin className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
                      <span className="truncate">{event.location.location_name || 'Location TBD'}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    <span>{event.guest_count || event.party_size || '—'} guests</span>
                  </div>
                </div>

                {(event.quote_estimate || event.deposit_amount) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {event.quote_estimate != null && (
                      <div className="flex items-center gap-2 text-sm rounded-lg border bg-muted/30 px-3 py-2.5">
                        <DollarSign className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                        <span className="text-muted-foreground text-xs">Quote</span>
                        <span className="font-semibold ml-auto">${Number(event.quote_estimate).toLocaleString()}</span>
                      </div>
                    )}
                    {event.deposit_amount != null && (
                      <div className="flex items-center gap-2 text-sm rounded-lg border bg-muted/30 px-3 py-2.5">
                        <DollarSign className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                        <span className="text-muted-foreground text-xs">Deposit</span>
                        <span className="font-semibold ml-auto">${Number(event.deposit_amount).toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                )}

                {event.payment_status && (
                  <div>
                    <Badge variant="outline" className={`capitalize border text-xs ${paymentStatusColors[event.payment_status] || 'bg-muted'}`}>
                      Payment: {event.payment_status.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                )}

                {event.special_requests && (
                  <div>
                    <h3 className="font-semibold text-sm mb-1.5">Special requests</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed bg-muted/30 rounded-lg px-3 py-2.5 border">{event.special_requests}</p>
                  </div>
                )}

                {orderItems.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-sm mb-3">Order items</h3>
                    {/* Horizontal scroll on mobile — prevents layout break */}
                    <div className="border rounded-lg overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm min-w-[320px]">
                          <thead className="bg-muted/50">
                            <tr>
                              <th scope="col" className="p-3 text-left font-medium">Item</th>
                              <th scope="col" className="p-3 text-right font-medium">Price</th>
                            </tr>
                          </thead>
                          <tbody>
                            {orderItems.map((item) => (
                              <tr key={item.id} className="border-t">
                                <td className="p-3">{item.menu_item?.name || item.name || 'Unnamed item'}</td>
                                <td className="p-3 text-right">${Number(item.price || 0).toFixed(2)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* Actions — stack on mobile for 44px tap targets */}
                {user?.is_owner && event.status === 'pending' && (
                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <Button onClick={handleConfirm} className="gap-2 w-full sm:w-auto">
                      <CheckCircle className="h-4 w-4" /> Confirm event
                    </Button>
                    <Button variant="outline" onClick={handleCancel} className="gap-2 w-full sm:w-auto">
                      <XCircle className="h-4 w-4" /> Cancel event
                    </Button>
                  </div>
                )}

                {user?.is_owner && (
                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <Button variant="outline" asChild className="w-full sm:w-auto">
                      <Link to={`/special-events/edit/${event.id}`}>
                        <Edit className="h-4 w-4" /> Edit event
                      </Link>
                    </Button>
                    <Button variant="outline" className="w-full sm:w-auto text-destructive hover:text-destructive hover:bg-destructive/10" onClick={handleDelete}>
                      <Trash2 className="h-4 w-4" /> Delete event
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar — collapses below on mobile */}
          <div className="space-y-6 min-w-0">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Event information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground shrink-0">Event ID</span>
                  <span className="font-mono text-xs truncate text-right" title={event.id}>{event.id}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Created</span>
                  <span>{event.created_at ? new Date(event.created_at).toLocaleDateString() : '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Updated</span>
                  <span>{event.updated_at ? new Date(event.updated_at).toLocaleDateString() : '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Type</span>
                  <span className="capitalize">{event.event_type ? event.event_type.replace(/_/g, ' ') : '—'}</span>
                </div>
              </CardContent>
            </Card>

            {user?.is_owner && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Quick actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-1">
                  <Button asChild className="w-full justify-start" variant="ghost">
                    <Link to={`/special-events/edit/${event.id}`}>Edit event</Link>
                  </Button>
                  <Button className="w-full justify-start" variant="ghost" onClick={() => window.print()}>
                    Print details
                  </Button>
                  <Button asChild className="w-full justify-start" variant="ghost">
                    <Link to="/special-events">View all events</Link>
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
