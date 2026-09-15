import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Clock, Users, Phone, MessageSquare, CheckCircle, XCircle, UserX } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { NotificationService } from '@/services/notification-service';
import { WaitlistEntry } from '@/api/types';

interface WaitlistManagementProps {
  restaurantId: string;
}

export function WaitlistManagement({ restaurantId }: WaitlistManagementProps) {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newEntry, setNewEntry] = useState({
    name: '',
    phoneNumber: '',
    party_size: 2,
    quoted_wait_time: 30,
    special_requests: ''
  });

  const queryClient = useQueryClient();

  const { data: waitlistEntries = [], isLoading } = useQuery({
    queryKey: ['waitlist', restaurantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('waitlist')
        .select('*')
        .eq('restaurant_id', restaurantId)
        // Queue view only shows waiting entries; history (seated/cancelled/no_show)
        // is out of scope here and should be a separate view/query if needed.
        .eq('status', 'waiting')
        .order('join_time', { ascending: true });

      if (error) throw error;
      // Map DB columns to API types.
      // NOTE: `waitlist` has no dedicated name column — name/requests are packed
      // into `notes` as "<name>|<requests>" for backward compat. Prefer structured
      // columns if present (forward-compat), else parse defensively on the first
      // `|` only so a `|` inside name/requests doesn't corrupt the other field.
      return (data || []).map(row => {
        const r = row as Record<string, unknown>;
        const asString = (v: unknown) => (typeof v === 'string' ? v : undefined);
        const structuredName =
          asString(r.name) ?? asString(r.customer_name) ?? asString(r.guest_name);
        const structuredRequests =
          asString(r.special_requests) ?? asString(r.special_request);
        const rawNotes = asString(r.notes) ?? '';
        const delim = rawNotes.indexOf('|');
        let name: string;
        let special_requests: string | undefined;
        if (structuredName !== undefined && structuredName.trim() !== '') {
          name = structuredName.trim();
          if (structuredRequests !== undefined) {
            special_requests = structuredRequests.trim() || undefined;
          } else if (delim >= 0) {
            special_requests = rawNotes.slice(delim + 1).trim() || undefined;
          } else {
            special_requests = undefined;
          }
        } else if (delim >= 0) {
          name = rawNotes.slice(0, delim).trim() || 'Guest';
          special_requests =
            structuredRequests?.trim() || rawNotes.slice(delim + 1).trim() || undefined;
        } else {
          // No delimiter: fall back to the full string for name.
          name = rawNotes.trim() || 'Guest';
          special_requests = structuredRequests?.trim() || undefined;
        }
        return {
          id: row.id,
          restaurant_id: row.restaurant_id,
          user_id: row.user_id,
          party_size: row.party_size,
          status: row.status as WaitlistEntry['status'],
          quoted_wait_time: row.quoted_wait_time,
          phone_number: row.phone_number,
          name,
          special_requests,
          join_time: row.join_time,
          estimated_wait_time: row.quoted_wait_time,
        };
      }) as WaitlistEntry[];
    },
    enabled: !!restaurantId
  });

  const addToWaitlistMutation = useMutation({
    mutationFn: async (entry: typeof newEntry) => {
      const { data, error } = await supabase
        .from('waitlist')
        .insert([{
          restaurant_id: restaurantId,
          // Backward-compat packing: name/requests share `notes` (no dedicated
          // name column). Keep "<name>|<requests>" shape; readers split on the
          // first `|` only and trim, with fallback to the full string.
          notes: `${entry.name.trim()}|${entry.special_requests.trim()}`,
          phone_number: entry.phoneNumber,
          party_size: entry.party_size,
          quoted_wait_time: entry.quoted_wait_time,
          status: 'waiting'
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['waitlist', restaurantId] });
      setIsAddDialogOpen(false);
      setNewEntry({
        name: '',
        phoneNumber: '',
        party_size: 2,
        quoted_wait_time: 30,
        special_requests: ''
      });
      toast.success('Added to waitlist successfully');
    },
    onError: (error: Error) => {
      toast.error('Failed to add to waitlist: ' + error.message);
    }
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: WaitlistEntry['status'] }) => {
      const updateData: Record<string, unknown> = { status };
      if (status === 'seated') {
        updateData.seated_time = new Date().toISOString();
      }

      const { error } = await supabase
        .from('waitlist')
        .update(updateData as never)
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['waitlist', restaurantId] });
      
      // Trigger notification for status change
      NotificationService.notifyWaitlistStatusChange(variables.id, variables.status);

      const statusMsg = variables.status === 'seated' ? 'seated' : 
                       variables.status === 'cancelled' ? 'cancelled' : 'marked as no-show';
      toast.success(`Customer ${statusMsg} successfully`);
    },
    onError: (error: Error) => {
      toast.error('Failed to update waitlist: ' + error.message);
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addToWaitlistMutation.mutate(newEntry);
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'waiting': return 'default';
      case 'seated': return 'secondary';
      case 'cancelled': return 'destructive';
      case 'no_show': return 'outline';
      default: return 'default';
    }
  };

  if (!restaurantId) {
    return (
      <Card className="rounded-xl shadow-sm border bg-card">
        <CardHeader>
          <CardTitle>Waitlist Management</CardTitle>
          <CardDescription>Select a restaurant to manage its waitlist</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 border-2 border-dashed rounded-xl bg-muted/20">
            <Clock className="h-10 w-10 mx-auto mb-3 text-muted-foreground/40" aria-hidden="true" />
            <p className="text-sm font-medium text-muted-foreground">No restaurant selected</p>
            <p className="text-xs text-muted-foreground mt-1">Choose a restaurant to view its queue.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-xl shadow-sm border bg-card">
      <CardHeader>
        <CardTitle className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <Clock className="h-5 w-5" aria-hidden="true" />
            Waitlist Management
            {waitlistEntries.length > 0 && (
              <Badge variant="secondary" className="ml-2" aria-label={`${waitlistEntries.length} waiting`}>
                {waitlistEntries.length} waiting
              </Badge>
            )}
          </span>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="min-h-[36px]" aria-label="Add customer to waitlist">Add to Waitlist</Button>
            </DialogTrigger>
            <DialogContent aria-describedby="waitlist-dialog-desc">
              <DialogHeader>
                <DialogTitle>Add Customer to Waitlist</DialogTitle>
                <p id="waitlist-dialog-desc" className="text-sm text-muted-foreground">Enter guest details to add them to the queue.</p>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="wl-name">Customer Name</Label>
                  <Input
                    id="wl-name"
                    value={newEntry.name}
                    onChange={(e) => setNewEntry(prev => ({ ...prev, name: e.target.value }))}
                    required
                    autoComplete="name"
                  />
                </div>
                <div>
                  <Label htmlFor="wl-phone">Phone Number</Label>
                  <Input
                    id="wl-phone"
                    type="tel"
                    value={newEntry.phoneNumber}
                    onChange={(e) => setNewEntry(prev => ({ ...prev, phoneNumber: e.target.value }))}
                    required
                    autoComplete="tel"
                  />
                </div>
                <div>
                  <Label htmlFor="wl-party_size">Party Size</Label>
                  <Input
                    id="wl-party_size"
                    type="number"
                    min="1"
                    max="20"
                    value={newEntry.party_size}
                    onChange={(e) => setNewEntry(prev => ({ ...prev, party_size: parseInt(e.target.value) || 1 }))}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="wl-wait_time">Estimated Wait Time (minutes)</Label>
                  <Input
                    id="wl-wait_time"
                    type="number"
                    min="5"
                    max="180"
                    value={newEntry.quoted_wait_time}
                    onChange={(e) => setNewEntry(prev => ({ ...prev, quoted_wait_time: parseInt(e.target.value) || 30 }))}
                  />
                </div>
                <div>
                  <Label htmlFor="wl-special_requests">Special Requests</Label>
                  <Textarea
                    id="wl-special_requests"
                    value={newEntry.special_requests}
                    onChange={(e) => setNewEntry(prev => ({ ...prev, special_requests: e.target.value }))}
                    placeholder="Any special accommodations..."
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={addToWaitlistMutation.isPending} className="min-h-[40px]">
                    {addToWaitlistMutation.isPending ? 'Adding...' : 'Add to Waitlist'}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)} className="min-h-[40px]">
                    Cancel
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </CardTitle>
        <CardDescription>
          Manage customer waitlist and seating — queue order is by join time
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <div className="flex gap-2">
                  <Skeleton className="h-8 w-16" />
                  <Skeleton className="h-8 w-16" />
                </div>
              </div>
            ))}
          </div>
        ) : waitlistEntries.length === 0 ? (
          <div className="text-center py-10 border-2 border-dashed rounded-lg bg-muted/20">
            <Clock className="mx-auto h-10 w-10 mb-3 text-muted-foreground/30" aria-hidden="true" />
            <p className="font-medium text-muted-foreground">No customers on waitlist</p>
            <p className="text-sm text-muted-foreground mt-1">Queue is empty — add customers as they arrive.</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={() => setIsAddDialogOpen(true)}>Add first guest</Button>
          </div>
        ) : (
          <div className="space-y-3" role="list" aria-label="Waitlist queue">
            {waitlistEntries.map((entry, index) => (
              <div key={entry.id} role="listitem" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 sm:p-4 border rounded-lg bg-card hover:bg-accent/50 transition-colors focus-within:ring-2 focus-within:ring-ring">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium">#{index + 1} {entry.name || 'Anonymous'}</span>
                    <Badge variant={getStatusBadgeVariant(entry.status)}>
                      {entry.status}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Phone className="h-3 w-3" />
                      {entry.phone_number}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {entry.party_size} people
                    </span>
                    {entry.quoted_wait_time && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        ~{entry.quoted_wait_time} min
                      </span>
                    )}
                  </div>
                  {entry.special_requests && (
                    <div className="flex items-start gap-1 mt-1 text-sm text-muted-foreground">
                      <MessageSquare className="h-3 w-3 mt-0.5" />
                      <span>{entry.special_requests}</span>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 sm:justify-end">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 px-3 text-xs min-w-[72px]"
                    onClick={() => updateStatusMutation.mutate({ id: entry.id, status: 'seated' })}
                    disabled={updateStatusMutation.isPending}
                    aria-label={`Seat ${entry.name || 'guest'} party of ${entry.party_size}`}
                  >
                    <CheckCircle className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                    Seat
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 px-3 text-xs min-w-[84px]"
                    onClick={() => updateStatusMutation.mutate({ id: entry.id, status: 'no_show' })}
                    disabled={updateStatusMutation.isPending}
                    aria-label={`Mark ${entry.name || 'guest'} as no-show`}
                  >
                    <UserX className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                    No-show
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-9 px-3 text-xs text-destructive hover:text-destructive hover:bg-destructive/10 min-w-[72px]"
                    onClick={() => updateStatusMutation.mutate({ id: entry.id, status: 'cancelled' })}
                    disabled={updateStatusMutation.isPending}
                    aria-label={`Cancel waitlist entry for ${entry.name || 'guest'}`}
                  >
                    <XCircle className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                    Cancel
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
