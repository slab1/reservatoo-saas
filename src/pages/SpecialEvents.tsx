/**
 * Special Events Page
 * DESIGN PASS: IA, states (loading/empty/error/filtered), mobile grid, token polish
 */
import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Calendar, Clock, Users, DollarSign, Plus, Search, Sparkles, CalendarX, FilterX, LogIn, AlertTriangle, RefreshCw } from 'lucide-react';
import { specialEventApi } from '@/api/specialEvent';
import { useAuth } from '@/hooks/use-auth';
import { SEO } from '@/components/seo/SEO';
import { toast } from 'sonner';

export default function SpecialEvents() {
  const { user } = useAuth();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      let data: any[] = [];
      if (user?.is_owner) {
        data = await specialEventApi.getAll(50, 0);
      } else if (user) {
        data = await specialEventApi.getByUserId(user.id);
      } else {
        data = [];
      }
      setEvents(data);
    } catch (err) {
      console.error('Error fetching special events:', err);
      setError('Unable to load special events. Please try again.');
      toast.error('Failed to load special events');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const filteredEvents = events.filter(event => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = !q || event.name?.toLowerCase().includes(q) || event.description?.toLowerCase().includes(q);
    const matchesStatus = filterStatus === 'all' || event.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const hasActiveFilters = searchQuery.length > 0 || filterStatus !== 'all';
  const clearFilters = () => { setSearchQuery(''); setFilterStatus('all'); };

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800 border-amber-200',
    confirmed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    completed: 'bg-sky-100 text-sky-800 border-sky-200',
    cancelled: 'bg-red-100 text-red-800 border-red-200',
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Date TBD';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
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

  return (
    <div className="min-h-screen">
      <SEO
        title="Special Events - Reservatoo"
        description="Manage your special events, private dining, and catering reservations."
        canonical="/special-events"
      />

      {/* Hero */}
      <section className="bg-gradient-to-r from-primary/10 via-primary/5 to-secondary/10 py-12 md:py-20">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center max-w-3xl mx-auto">
            <Badge variant="outline" className="mb-4 gap-1.5"><Sparkles className="h-3 w-3" /> Special Events</Badge>
            <h1 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">
              Special Events & Private Dining
            </h1>
            <p className="text-base md:text-xl text-muted-foreground leading-relaxed">
              Host unforgettable private events, celebrations, and catering experiences with our premium restaurant partners.
            </p>
          </div>
        </div>
      </section>

      {/* Main */}
      <section className="py-8 md:py-12">
        <div className="container mx-auto px-4 md:px-6">
          {/* Controls — mobile collapse: stack, full-width inputs */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-4 mb-8">
            <div className="relative flex-1 min-w-0">
              <label htmlFor="special-events-search" className="sr-only">Search special events</label>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" aria-hidden="true" />
              <input
                id="special-events-search"
                type="search"
                placeholder="Search by event name or description…"
                aria-label="Search special events"
                className="pl-10 w-full h-10 rounded-md border border-input bg-background px-4 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="flex gap-3 w-full md:w-auto">
              <label htmlFor="special-events-status" className="sr-only">Filter by status</label>
              <select
                id="special-events-status"
                aria-label="Filter by status"
                className="flex-1 md:flex-none min-w-0 md:min-w-[180px] h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>

              {user?.is_owner ? (
                <Button asChild className="shrink-0 h-10">
                  <Link to="/create-special-event">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Create Event</span>
                    <span className="sm:hidden">Create</span>
                  </Link>
                </Button>
              ) : null}
            </div>
          </div>

          {/* Filter hint */}
          {hasActiveFilters && !loading && filteredEvents.length > 0 && (
            <div className="flex items-center gap-2 mb-4 text-sm text-muted-foreground">
              <span>Showing {filteredEvents.length} of {events.length} events</span>
              <Button variant="ghost" size="sm" onClick={clearFilters} className="h-7 px-2 gap-1">
                <FilterX className="h-3.5 w-3.5" /> Clear filters
              </Button>
            </div>
          )}

          {/* Content — stable min-height to prevent layout shift */}
          <div className="min-h-[320px]">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6" aria-busy="true" aria-label="Loading special events">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Card key={i} className="overflow-hidden">
                    <CardHeader className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-2 flex-1">
                          <Skeleton className="h-5 w-3/4" />
                          <Skeleton className="h-3 w-1/2" />
                        </div>
                        <Skeleton className="h-5 w-16 rounded-full" />
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex gap-4">
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="h-4 w-20" />
                      </div>
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-2/3" />
                      <div className="flex gap-2 pt-2">
                        <Skeleton className="h-8 w-24" />
                        <Skeleton className="h-8 w-20" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : error ? (
              <Card className="border-destructive/30 bg-destructive/5">
                <CardContent className="py-12 text-center">
                  <div className="mx-auto w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
                    <AlertTriangle className="h-6 w-6 text-destructive" aria-hidden="true" />
                  </div>
                  <h3 className="font-semibold mb-1">We couldn’t load your events</h3>
                  <p className="text-sm text-muted-foreground mb-5 max-w-md mx-auto">{error}</p>
                  <Button onClick={fetchEvents} variant="outline" className="gap-2">
                    <RefreshCw className="h-4 w-4" /> Try again
                  </Button>
                </CardContent>
              </Card>
            ) : filteredEvents.length === 0 ? (
              <>
                {hasActiveFilters ? (
                  /* Filtered empty — actionable, not dead-end */
                  <Card className="border-dashed">
                    <CardContent className="py-12 text-center">
                      <div className="mx-auto w-14 h-14 rounded-full bg-muted flex items-center justify-center mb-4">
                        <FilterX className="h-7 w-7 text-muted-foreground" aria-hidden="true" />
                      </div>
                      <h3 className="font-semibold text-lg mb-1">No matches for your filters</h3>
                      <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                        No events match “{searchQuery || filterStatus}”. Try adjusting your search or status filter.
                      </p>
                      <Button variant="outline" onClick={clearFilters}>Clear filters</Button>
                    </CardContent>
                  </Card>
                ) : !user ? (
                  /* Guest empty — needs auth CTA */
                  <Card className="border-dashed">
                    <CardContent className="py-12 text-center">
                      <div className="mx-auto w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                        <LogIn className="h-7 w-7 text-primary" aria-hidden="true" />
                      </div>
                      <h3 className="font-semibold text-lg mb-1">Log in to view your special events</h3>
                      <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                        Special events are private to your account. Log in to see your upcoming private dining and catering requests.
                      </p>
                      <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <Button asChild><Link to="/login">Log in</Link></Button>
                        <Button asChild variant="outline"><Link to="/restaurants">Browse restaurants</Link></Button>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  /* True empty — owner vs diner variants */
                  <Card className="border-dashed">
                    <CardContent className="py-12 text-center">
                      <div className="mx-auto w-14 h-14 rounded-full bg-muted flex items-center justify-center mb-4">
                        <CalendarX className="h-7 w-7 text-muted-foreground" aria-hidden="true" />
                      </div>
                      <h3 className="font-semibold text-lg mb-1">
                        {user.is_owner ? 'No special events yet' : 'You haven’t booked any special events'}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                        {user.is_owner
                          ? 'Create your first private dining or catering event to start receiving requests.'
                          : 'Book a private dining experience at any restaurant to see it here.'}
                      </p>
                      <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        {user.is_owner ? (
                          <Button asChild><Link to="/create-special-event"><Plus className="h-4 w-4" /> Create Event</Link></Button>
                        ) : (
                          <Button asChild><Link to="/restaurants">Explore restaurants</Link></Button>
                        )}
                        <Button asChild variant="outline"><Link to="/contact?type=partnership">Contact us</Link></Button>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                {filteredEvents.map((event) => (
                  <Card key={event.id} className="hover:shadow-md transition-shadow flex flex-col overflow-hidden">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <CardTitle className="text-base leading-tight truncate pr-2">{event.name || 'Untitled event'}</CardTitle>
                          <CardDescription className="text-xs mt-1 flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{formatDate(event.event_date || event.date)}</span>
                          </CardDescription>
                        </div>
                        <Badge variant="outline" className={`shrink-0 capitalize text-[11px] font-medium border ${statusColors[event.status] || 'bg-muted text-muted-foreground'}`}>
                          {event.status?.replace(/_/g, ' ') || 'pending'}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 flex-1 flex flex-col">
                      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatTime(event.start_time || '19:00')}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          {event.guest_count || event.party_size || '—'} guests
                        </span>
                      </div>

                      {event.quote_estimate ? (
                        <div className="inline-flex items-center gap-1 text-sm">
                          <DollarSign className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                          <span className="font-semibold">${Number(event.quote_estimate).toLocaleString()}</span>
                          <span className="text-muted-foreground text-xs">estimate</span>
                        </div>
                      ) : null}

                      {event.description ? (
                        <p className="text-sm text-muted-foreground line-clamp-2 flex-1">{event.description}</p>
                      ) : (
                        <p className="text-sm text-muted-foreground/60 italic flex-1">No description added</p>
                      )}

                      <div className="flex flex-wrap gap-2 pt-2">
                        <Button variant="outline" size="sm" asChild className="flex-1 sm:flex-none">
                          <Link to={`/special-events/${event.id}`}>View details</Link>
                        </Button>
                        {user?.is_owner && event.status === 'pending' && (
                          <Button
                            size="sm"
                            className="flex-1 sm:flex-none"
                            onClick={async () => {
                              try {
                                await specialEventApi.updateStatus(event.id, 'confirmed');
                                toast.success('Event confirmed');
                                const updated = await specialEventApi.getAll(50, 0);
                                setEvents(updated);
                              } catch {
                                toast.error('Failed to confirm event');
                              }
                            }}
                          >
                            Confirm
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-12 md:py-16 bg-muted/50 border-t">
        <div className="container mx-auto px-4 md:px-6 text-center">
          <h2 className="text-xl md:text-2xl font-bold tracking-tight mb-3">Ready to host your special event?</h2>
          <p className="text-sm md:text-base text-muted-foreground mb-6 max-w-2xl mx-auto">
            Whether it’s a birthday, corporate dinner, or wedding reception, our restaurant partners can make it unforgettable.
          </p>
          <Button asChild size="lg">
            <Link to="/contact?type=partnership">Contact Us</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
