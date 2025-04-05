
import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { waitlistApi, WaitlistEntry } from "@/api/waitlist";
import { 
  Clock, User, Users, Phone, MessageSquare, Check, 
  X, BellRing, ArrowRight, Timer, Loader2
} from "lucide-react";
import { formatRelative } from "date-fns";

interface WaitlistManagementProps {
  restaurantId: string;
}

export function WaitlistManagement({ restaurantId }: WaitlistManagementProps) {
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState("waiting");
  const { user } = useAuth();

  const loadWaitlist = async () => {
    if (!restaurantId) return;
    
    try {
      setRefreshing(true);
      const data = await waitlistApi.getRestaurantWaitlist(restaurantId);
      setWaitlist(data);
    } catch (error) {
      console.error("Error loading waitlist:", error);
      toast.error("Failed to load waitlist data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadWaitlist();
    
    // Set up polling to refresh the waitlist every 30 seconds
    const interval = setInterval(() => {
      loadWaitlist();
    }, 30000);
    
    return () => clearInterval(interval);
  }, [restaurantId]);

  const handleStatusUpdate = async (entryId: string, status: WaitlistEntry['status']) => {
    try {
      await waitlistApi.updateStatus(entryId, status);
      toast.success(`Guest ${status === 'seated' ? 'seated' : status === 'no_show' ? 'marked as no-show' : 'removed from waitlist'}`);
      loadWaitlist();
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Failed to update guest status");
    }
  };

  const handleNotify = async (entry: WaitlistEntry) => {
    try {
      await waitlistApi.notifyGuest(entry.id!);
      loadWaitlist();
    } catch (error) {
      console.error("Error notifying guest:", error);
      toast.error("Failed to send notification");
    }
  };

  const waitingEntries = waitlist.filter(entry => entry.status === 'waiting');
  const seatedEntries = waitlist.filter(entry => entry.status === 'seated');
  
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-48" />
        </CardHeader>
        <CardContent className="space-y-4">
          {Array(3).fill(0).map((_, i) => (
            <div key={i} className="border rounded-lg p-4 space-y-2">
              <Skeleton className="h-6 w-32" />
              <div className="flex justify-between">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-24" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle>Waitlist Management</CardTitle>
            <CardDescription>Manage guest waiting list and notifications</CardDescription>
          </div>
          <Button 
            size="sm" 
            variant="outline" 
            onClick={loadWaitlist}
            disabled={refreshing}
          >
            {refreshing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Clock className="h-4 w-4 mr-2" />}
            {refreshing ? "Refreshing..." : "Refresh"}
          </Button>
        </div>
      </CardHeader>
      
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="px-6">
          <TabsList className="w-full mb-4">
            <TabsTrigger value="waiting" className="flex-1">
              Waiting
              {waitingEntries.length > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {waitingEntries.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="seated" className="flex-1">
              Recently Seated
              {seatedEntries.length > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {seatedEntries.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>
        </div>
        
        <CardContent>
          <TabsContent value="waiting" className="m-0">
            {waitingEntries.length === 0 ? (
              <div className="text-center py-12 space-y-3 border border-dashed rounded-lg bg-muted/20">
                <Users className="h-12 w-12 mx-auto text-muted-foreground" />
                <p className="text-muted-foreground">No guests currently waiting</p>
              </div>
            ) : (
              <div className="space-y-4">
                {waitingEntries.map((entry) => (
                  <div 
                    key={entry.id} 
                    className="border rounded-lg p-4 hover:shadow-sm transition-shadow flex flex-col space-y-3"
                  >
                    <div className="flex justify-between">
                      <div className="flex items-center">
                        <User className="h-5 w-5 text-primary mr-2" />
                        <h3 className="font-medium text-lg">{entry.name}</h3>
                      </div>
                      <Badge variant="outline" className="flex items-center">
                        <Clock className="h-3.5 w-3.5 mr-1 text-amber-500" />
                        <span className="text-amber-500 font-medium">
                          {formatRelative(new Date(entry.created_at!), new Date())}
                        </span>
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm text-muted-foreground">
                      <div className="flex items-center">
                        <Users className="h-4 w-4 mr-1" />
                        <span>Party of {entry.party_size}</span>
                      </div>
                      <div className="flex items-center">
                        <Phone className="h-4 w-4 mr-1" />
                        <span>{entry.phone}</span>
                      </div>
                      <div className="flex items-center">
                        <Timer className="h-4 w-4 mr-1" />
                        <span>~{entry.estimated_wait_time} mins wait</span>
                      </div>
                    </div>
                    
                    {entry.special_requests && (
                      <div className="flex items-start text-sm">
                        <MessageSquare className="h-4 w-4 mr-1 mt-0.5 text-muted-foreground" />
                        <span>{entry.special_requests}</span>
                      </div>
                    )}
                    
                    <div className="flex justify-between pt-2 border-t">
                      <div className="flex items-center space-x-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          className="text-green-600 border-green-200 hover:bg-green-50 hover:text-green-700"
                          onClick={() => handleStatusUpdate(entry.id!, 'seated')}
                        >
                          <Check className="h-4 w-4 mr-1" />
                          Seat Guest
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                          onClick={() => handleStatusUpdate(entry.id!, 'no_show')}
                        >
                          <X className="h-4 w-4 mr-1" />
                          No Show
                        </Button>
                      </div>
                      <Button 
                        variant={entry.notification_sent ? "ghost" : "secondary"} 
                        size="sm"
                        disabled={!!entry.notification_sent}
                        onClick={() => handleNotify(entry)}
                      >
                        <BellRing className="h-4 w-4 mr-1" />
                        {entry.notification_sent ? "Notified" : "Notify Guest"}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="seated" className="m-0">
            {seatedEntries.length === 0 ? (
              <div className="text-center py-12 space-y-3 border border-dashed rounded-lg bg-muted/20">
                <Check className="h-12 w-12 mx-auto text-muted-foreground" />
                <p className="text-muted-foreground">No recently seated guests</p>
              </div>
            ) : (
              <div className="space-y-3">
                {seatedEntries.map((entry) => (
                  <div 
                    key={entry.id} 
                    className="border rounded-lg p-3 hover:bg-muted/5 transition-colors"
                  >
                    <div className="flex justify-between items-center">
                      <div className="flex items-center">
                        <User className="h-4 w-4 text-muted-foreground mr-2" />
                        <span className="font-medium">{entry.name}</span>
                        <Badge variant="outline" className="ml-2">Party of {entry.party_size}</Badge>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        Seated {formatRelative(new Date(entry.updated_at!), new Date())}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </CardContent>
      </Tabs>
      
      <CardFooter className="flex justify-between border-t bg-muted/30 px-6 py-4">
        <div className="text-sm text-muted-foreground">
          {waitingEntries.length} {waitingEntries.length === 1 ? 'party' : 'parties'} waiting
        </div>
        <Button variant="outline" size="sm">
          <ArrowRight className="h-4 w-4 mr-1" />
          View All History
        </Button>
      </CardFooter>
    </Card>
  );
}
