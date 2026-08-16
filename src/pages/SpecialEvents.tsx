/**
 * Special Events Page
 * Displays special events (private dining, catering, etc.) for users
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, Users, DollarSign, Plus, Search } from 'lucide-react';
import { specialEventApi } from '@/api/specialEvent';
import { useAuth } from '@/hooks/use-auth';
import { SEO } from '@/components/seo/SEO';
import { toast } from 'sonner';

export default function SpecialEvents() {
  const { user } = useAuth();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true);
        
        let data;
        if (user?.is_owner) {
          // Restaurant owners see events for their restaurants
          // In a real implementation, this would filter by restaurant_id
          data = await specialEventApi.getAll(50, 0);
        } else if (user) {
          // Regular users see their own events
          data = await specialEventApi.getByUserId(user.id);
        } else {
          // Guests see no events (or public events in a real implementation)
          data = [];
        }
        
        setEvents(data);
      } catch (error) {
        console.error('Error fetching special events:', error);
        toast.error('Failed to load special events');
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, [user]);

  const filteredEvents = events.filter(event => {
    const matchesSearch = event.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         event.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || event.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const statusColors: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    confirmed: 'bg-green-100 text-green-800',
    completed: 'bg-blue-100 text-blue-800',
    cancelled: 'bg-red-100 text-red-800',
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (timeString: string) => {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  return (
    <div className="min-h-screen">
      <SEO
        title="Special Events - Reservatoo"
        description="Manage your special events, private dining, and catering reservations."
        canonical="/special-events"
      />

      {/* Hero Section */}
      <section className="bg-gradient-to-r from-primary/10 to-secondary/10 py-16 md:py-24">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center max-w-3xl mx-auto">
            <Badge variant="outline" className="mb-4">Special Events</Badge>
            <h1 className="text-4xl md:text-5xl font-bold mb-6">
              Special Events & Private Dining
            </h1>
            <p className="text-xl text-muted-foreground">
              Host unforgettable private events, celebrations, and catering experiences 
              with our premium restaurant partners.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-16">
        <div className="container mx-auto px-4 md:px-6">
          {/* Controls */}
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="relative flex-grow">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search events..."
                className="pl-10 w-full border rounded-md px-4 py-2"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <select
              className="border rounded-md px-4 py-2"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>

            {user?.is_owner && (
              <Button asChild>
                <Link to="/create-special-event">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Event
                </Link>
              </Button>
            )}
          </div>

          {/* Events Grid */}
          {loading ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Loading special events...</p>
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">
                {user ? 'No special events found' : 'Please log in to view your special events'}
              </p>
              {!user && (
                <Button asChild>
                  <Link to="/login">Log In</Link>
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map((event) => (
                <Card key={event.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg">{event.name}</CardTitle>
                        <CardDescription className="text-sm">
                          {formatDate(event.event_date || event.date)}
                        </CardDescription>
                      </div>
                      <Badge className={statusColors[event.status] || 'bg-gray-100'}>
                        {event.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        <span>{formatTime(event.start_time || '19:00')}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Users className="h-4 w-4" />
                        <span>{event.guest_count || event.party_size || 'N/A'} guests</span>
                      </div>
                    </div>

                    {event.quote_estimate && (
                      <div className="flex items-center gap-1 text-sm">
                        <DollarSign className="h-4 w-4" />
                        <span className="font-semibold">${event.quote_estimate.toLocaleString()}</span>
                      </div>
                    )}

                    {event.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {event.description}
                      </p>
                    )}

                    <div className="flex gap-2 pt-2">
                      <Button variant="outline" size="sm" asChild>
                        <Link to={`/special-events/${event.id}`}>View Details</Link>
                      </Button>
                      {user?.is_owner && event.status === 'pending' && (
                        <Button size="sm" onClick={async () => {
                          try {
                            await specialEventApi.updateStatus(event.id, 'confirmed');
                            toast.success('Event confirmed');
                            // Refresh events
                            const updatedEvents = await specialEventApi.getAll(50, 0);
                            setEvents(updatedEvents);
                          } catch (error) {
                            toast.error('Failed to confirm event');
                          }
                        }}>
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
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-muted/50">
        <div className="container mx-auto px-4 md:px-6 text-center">
          <h2 className="text-2xl font-bold mb-4">Ready to host your special event?</h2>
          <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
            Whether it's a birthday celebration, corporate dinner, or wedding reception, 
            our restaurant partners can make it unforgettable.
          </p>
          <Button asChild size="lg">
            <Link to="/contact?type=partnership">Contact Us</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}

