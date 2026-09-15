import { useState, useEffect, useMemo } from 'react';
import { OptimizedImage } from '@/components/ui/optimized-image';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/use-auth';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ChefHat, MapPin, Clock, DollarSign, Plus, Search, X, AlertCircle, SearchX } from 'lucide-react';
import { ChefBookingDialog } from '@/components/waitlist/ChefBookingDialog';
import { JoinChefForm } from '@/components/chefs/JoinChefForm';
import { Chef } from '@/api/types';
import { EmptyState } from '@/components/chefs/EmptyState';
import { ChefGridSkeleton } from '@/components/chefs/ChefSkeletons';

export default function ChefsWarehouse() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [chefs, setChefs] = useState<Chef[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedChef, setSelectedChef] = useState<Chef | null>(null);
  const [isBookingDialogOpen, setIsBookingDialogOpen] = useState(false);
  const [isJoinDialogOpen, setIsJoinDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('');

  useEffect(() => {
    fetchChefs();
  }, []);

  const fetchChefs = async () => {
    try {
      setLoading(true);
      setFetchError(null);
      const { data, error } = await supabase
        .from('chefs')
        .select('id, name, image, specialty, bio, years_experience, location, hourly_rate, signature_dishes, languages')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      const mappedChefs = (data || []).map((chef: any) => ({
        ...chef,
        location: chef.location || 'Location not specified',
        hourly_rate: chef.hourly_rate || 0,
        available_dates: [],
        user_id: ''
      }));
      
      setChefs(mappedChefs);
    } catch (error) {
      console.error('Error fetching chefs:', error);
      const msg = error instanceof Error ? error.message : 'Failed to load chefs';
      setFetchError(msg);
      toast.error('Failed to load chefs');
    } finally {
      setLoading(false);
    }
  };

  const handleBookChef = (chef: Chef) => {
    if (!user) {
      toast.error('Please sign in to book a chef');
      navigate('/login');
      return;
    }
    setSelectedChef(chef);
    setIsBookingDialogOpen(true);
  };

  const handleJoinAsChef = async (formData: any) => {
    if (!user) {
      toast.error('Please sign in to join as a chef');
      navigate('/login');
      return;
    }

    try {
      setIsSubmitting(true);
      const chefData = {
        user_id: user.id,
        ...formData
      };

      const { error } = await supabase
        .from('chefs')
        .insert(chefData);

      if (error) throw error;

      toast.success('Successfully joined as a chef!');
      setIsJoinDialogOpen(false);
      fetchChefs();
    } catch (error) {
      console.error('Error joining as chef:', error);
      toast.error('Failed to join as chef');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredChefs = useMemo(() => chefs.filter(chef => {
    const q = searchTerm.toLowerCase();
    const matchesSearch = !q || chef.name.toLowerCase().includes(q) || chef.specialty.toLowerCase().includes(q);
    const matchesLocation = !locationFilter || chef.location.toLowerCase().includes(locationFilter.toLowerCase());
    const matchesSpecialty = !specialtyFilter || chef.specialty.toLowerCase().includes(specialtyFilter.toLowerCase());
    return matchesSearch && matchesLocation && matchesSpecialty;
  }), [chefs, searchTerm, locationFilter, specialtyFilter]);

  const uniqueLocations = useMemo(() => [...new Set(chefs.map(chef => chef.location))], [chefs]);
  const uniqueSpecialties = useMemo(() => [...new Set(chefs.map(chef => chef.specialty))], [chefs]);
  const hasActiveFilters = Boolean(searchTerm || locationFilter || specialtyFilter);

  const clearFilters = () => {
    setSearchTerm('');
    setLocationFilter('');
    setSpecialtyFilter('');
  };

  return (
    <div className="container mx-auto max-w-7xl px-4 py-8 md:py-10">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Chef&apos;s Warehouse</h1>
          <p className="mt-2 text-base text-muted-foreground md:text-lg">Discover and book professional chefs for your next event</p>
        </div>
        <Dialog open={isJoinDialogOpen} onOpenChange={setIsJoinDialogOpen}>
          <DialogTrigger asChild>
            <Button className="min-h-11 gap-2 self-start lg:self-auto">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Join as Chef
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Join Our Chef Community</DialogTitle>
              <DialogDescription>
                Share your culinary expertise and connect with food lovers
              </DialogDescription>
            </DialogHeader>
            <JoinChefForm 
              onSubmit={handleJoinAsChef} 
              onCancel={() => setIsJoinDialogOpen(false)} 
              isSubmitting={isSubmitting} 
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Search and Filters — mobile stacked, no overflow */}
      <div className="mb-6 rounded-lg border bg-card p-4 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
          <div className="flex-1">
            <label htmlFor="chef-search" className="mb-1.5 block text-sm font-medium">
              Search
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                id="chef-search"
                type="search"
                placeholder="Search chefs by name or specialty..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label="Search chefs by name or specialty"
                className="w-full pl-9 pr-9"
              />
              {searchTerm && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="w-full sm:w-48">
              <label htmlFor="location-filter" className="mb-1.5 block text-sm font-medium">
                Location
              </label>
              <Select value={locationFilter || 'all'} onValueChange={(value) => setLocationFilter(value === 'all' ? '' : value)}>
                <SelectTrigger id="location-filter" aria-label="Filter by location" className="w-full">
                  <SelectValue placeholder="All Locations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  {uniqueLocations.map(location => (
                    <SelectItem key={location} value={location}>{location}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-full sm:w-48">
              <label htmlFor="specialty-filter" className="mb-1.5 block text-sm font-medium">
                Specialty
              </label>
              <Select value={specialtyFilter || 'all'} onValueChange={(value) => setSpecialtyFilter(value === 'all' ? '' : value)}>
                <SelectTrigger id="specialty-filter" aria-label="Filter by specialty" className="w-full">
                  <SelectValue placeholder="All Specialties" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Specialties</SelectItem>
                  {uniqueSpecialties.map(specialty => (
                    <SelectItem key={specialty} value={specialty}>{specialty}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {hasActiveFilters && (
              <Button variant="ghost" onClick={clearFilters} className="min-h-10 shrink-0 sm:self-center">
                <X className="mr-1 h-4 w-4" /> Clear
              </Button>
            )}
          </div>
        </div>
        {!loading && !fetchError && (
          <p className="mt-3 text-sm text-muted-foreground" role="status" aria-live="polite">
            Showing <span className="font-medium text-foreground">{filteredChefs.length}</span> of <span className="font-medium text-foreground">{chefs.length}</span> chefs
            {hasActiveFilters && ' · filtered'}
          </p>
        )}
      </div>

      {/* Content states */}
      {loading ? (
        <div aria-busy="true" aria-live="polite">
          <ChefGridSkeleton count={6} />
        </div>
      ) : fetchError ? (
        <Alert variant="destructive" role="alert" className="max-w-2xl">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Unable to load chefs</AlertTitle>
          <AlertDescription className="mt-2">
            <p className="mb-3">{fetchError}</p>
            <Button variant="outline" size="sm" onClick={fetchChefs} className="min-h-9 border-destructive/30">
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      ) : filteredChefs.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            variant="no-results"
            icon={SearchX}
            title="No chefs match your filters"
            description={`No results for the current search. Try adjusting your keywords or clear filters to see all ${chefs.length} chefs.`}
            actionLabel="Clear filters"
            onAction={clearFilters}
          />
        ) : (
          <EmptyState
            variant="no-data"
            title="No chefs yet"
            description="Be the first to join our chef community and showcase your culinary expertise to food lovers nearby."
            actionLabel="Join as Chef"
            onAction={() => setIsJoinDialogOpen(true)}
          />
        )
      ) : (
        <div className="grid min-h-[320px] grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredChefs.map((chef) => (
            <Card
              key={chef.id}
              className="group flex h-full flex-col overflow-hidden border bg-card shadow-subtle transition-all duration-200 hover:-translate-y-1 hover:shadow-card focus-within:ring-2 focus-within:ring-ring"
            >
              <CardHeader className="pb-4">
                <div className="flex items-start gap-4">
                  {chef.image ? (
                    <OptimizedImage
                      src={chef.image} 
                      alt={`${chef.name} profile`}
                      className="h-16 w-16 shrink-0 rounded-full border-2 border-border object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-border bg-primary/10" aria-hidden="true">
                      <ChefHat className="h-8 w-8 text-primary" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <CardTitle className="line-clamp-1 text-xl leading-tight">Chef {chef.name}</CardTitle>
                    <CardDescription className="font-medium text-primary">
                      {chef.specialty}
                    </CardDescription>
                    <div className="mt-1 flex items-center gap-1">
                      <MapPin className="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="truncate text-sm text-muted-foreground">{chef.location}</span>
                    </div>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="flex flex-1 flex-col pt-0">
                <div className="flex flex-1 flex-col space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{chef.years_experience} years exp.</span>
                    </div>
                    <div className="flex items-center gap-1 font-semibold">
                      <DollarSign className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      <span className="text-emerald-700 dark:text-emerald-400">${chef.hourly_rate}/hr</span>
                    </div>
                  </div>

                  {chef.bio && (
                    <p className="line-clamp-2 text-sm text-muted-foreground">
                      {chef.bio}
                    </p>
                  )}

                  {chef.signature_dishes && chef.signature_dishes.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-xs font-medium text-muted-foreground">Signature Dishes</p>
                      <div className="flex flex-wrap gap-1.5">
                        {chef.signature_dishes.slice(0, 2).map((dish, index) => (
                          <Badge key={index} variant="secondary" className="text-xs font-medium">
                            {dish}
                          </Badge>
                        ))}
                        {chef.signature_dishes.length > 2 && (
                          <Badge variant="outline" className="text-xs">
                            +{chef.signature_dishes.length - 2} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}

                  {chef.languages && chef.languages.length > 0 && (
                    <div>
                      <p className="mb-1 text-xs font-medium text-muted-foreground">Languages</p>
                      <p className="text-xs text-muted-foreground">
                        {chef.languages.slice(0, 3).join(', ')}
                        {chef.languages.length > 3 && ` +${chef.languages.length - 3} more`}
                      </p>
                    </div>
                  )}

                  <div className="pt-2">
                    <Button 
                      onClick={() => handleBookChef(chef)}
                      aria-label={`Book Chef ${chef.name}`}
                      className="min-h-11 w-full shadow-sm transition-all group-hover:shadow-md"
                    >
                      Book Chef
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Booking Dialog */}
      {selectedChef && (
        <ChefBookingDialog
          isOpen={isBookingDialogOpen}
          onClose={() => {
            setIsBookingDialogOpen(false);
            setSelectedChef(null);
          }}
          chef={selectedChef}
          onSuccess={() => {
            setIsBookingDialogOpen(false);
            setSelectedChef(null);
            toast.success('Booking request submitted successfully!');
          }}
        />
      )}
    </div>
  );
}
