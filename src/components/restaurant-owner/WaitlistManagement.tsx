import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { waitlistApi, WaitlistEntry } from "@/api/waitlist";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { format, differenceInMinutes } from "date-fns";

interface WaitlistManagementProps {
  restaurantId: string;
}

export const WaitlistManagement = ({ restaurantId }: WaitlistManagementProps) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("waiting");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const { data: waitlistEntries, isLoading, refetch } = useQuery({
    queryKey: ["waitlist", restaurantId],
    queryFn: () => waitlistApi.getByRestaurantId(restaurantId),
    enabled: !!restaurantId,
  });

  const getStatusColor = (status: WaitlistEntry['status']) => {
    switch (status) {
      case "waiting":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "seated":
        return "bg-green-100 text-green-800 border-green-200";
      case "cancelled":
        return "bg-red-100 text-red-800 border-red-200";
      case "no_show":
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-gray-100 text-gray-500";
    }
  };

  const getWaitTime = (entry: WaitlistEntry) => {
    if (entry.estimated_wait_time) {
      return `${entry.estimated_wait_time} min`;
    }
    
    if (entry.created_at) {
      const waitTime = differenceInMinutes(new Date(), new Date(entry.created_at));
      return `${waitTime} min`;
    }
    
    return "Unknown";
  };

  const handleStatusChange = async (id: string, newStatus: WaitlistEntry['status']) => {
    try {
      setIsProcessing(true);
      const updatedEntry = await waitlistApi.updateStatus(id, newStatus);
      if (updatedEntry) {
        refetch();
        toast.success(`Guest ${newStatus === "seated" ? "seated" : newStatus === "cancelled" ? "removed" : "marked as no-show"} successfully`);
      }
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Failed to update waitlist entry");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUpdateWaitTime = async (id: string, waitTime: number) => {
    try {
      setIsProcessing(true);
      const updatedEntry = await waitlistApi.updateWaitTime(id, waitTime);
      if (updatedEntry) {
        refetch();
        toast.success("Wait time updated successfully");
      }
    } catch (error) {
      console.error("Error updating wait time:", error);
      toast.error("Failed to update wait time");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSendNotification = async (id: string) => {
    try {
      setIsProcessing(true);
      // In a real app, this would send an SMS or push notification
      // For now, we'll just mark it as sent
      const updatedEntry = await waitlistApi.markNotificationSent(id);
      if (updatedEntry) {
        refetch();
        toast.success("Notification sent successfully");
      }
    } catch (error) {
      console.error("Error sending notification:", error);
      toast.error("Failed to send notification");
    } finally {
      setIsProcessing(false);
    }
  };

  const filteredEntries = waitlistEntries?.filter(entry => {
    // First filter by status tab
    if (entry.status !== activeTab) return false;
    
    // Then filter by search query if one exists
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      entry.name.toLowerCase().includes(query) ||
      entry.phone.toLowerCase().includes(query) ||
      entry.party_size.toString().includes(query)
    );
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Waitlist Management</CardTitle>
        <CardDescription>
          Manage your restaurant's waitlist and notify guests when their table is ready
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between gap-2">
            <Tabs 
              value={activeTab} 
              onValueChange={setActiveTab}
              className="w-full sm:w-auto"
            >
              <TabsList className="grid grid-cols-4 w-full sm:w-auto">
                <TabsTrigger value="waiting">Waiting</TabsTrigger>
                <TabsTrigger value="seated">Seated</TabsTrigger>
                <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
                <TabsTrigger value="no_show">No-Show</TabsTrigger>
              </TabsList>
            </Tabs>
            
            <div className="w-full sm:w-64">
              <Input
                placeholder="Search by name or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="border rounded-md p-4">
                  <div className="flex justify-between">
                    <Skeleton className="h-6 w-32" />
                    <Skeleton className="h-6 w-16" />
                  </div>
                  <div className="mt-2">
                    <Skeleton className="h-4 w-48" />
                  </div>
                  <div className="mt-4 flex justify-end">
                    <Skeleton className="h-9 w-24 mr-2" />
                    <Skeleton className="h-9 w-24" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredEntries && filteredEntries.length > 0 ? (
            <div className="space-y-3">
              {filteredEntries.map((entry) => (
                <div key={entry.id} className="border rounded-md p-4">
                  <div className="flex flex-col sm:flex-row justify-between">
                    <div>
                      <div className="flex items-center">
                        <h3 className="font-medium text-lg">{entry.name}</h3>
                        <Badge className="ml-2">Party of {entry.party_size}</Badge>
                        <Badge variant="outline" className={`ml-2 ${getStatusColor(entry.status)}`}>
                          {entry.status.charAt(0).toUpperCase() + entry.status.slice(1)}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        <span>{entry.phone}</span>
                        <span className="mx-2">•</span>
                        <span>Added: {format(new Date(entry.created_at || new Date()), "h:mm a")}</span>
                        <span className="mx-2">•</span>
                        <span>Wait: {getWaitTime(entry)}</span>
                      </div>
                      {entry.special_requests && (
                        <div className="mt-2 text-sm italic">
                          "{entry.special_requests}"
                        </div>
                      )}
                    </div>
                    
                    {entry.notification_sent !== undefined ? (
                      entry.notification_sent ? (
                        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-100">
                          Notified
                        </Badge>
                      ) : null
                    ) : null}
                  </div>
                  
                  <div className="mt-4 flex flex-wrap gap-2 justify-end">
                    {entry.status === "waiting" && (
                      <>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            const waitTime = window.prompt("Enter estimated wait time in minutes:", entry.estimated_wait_time?.toString() || "15");
                            if (waitTime) {
                              const time = parseInt(waitTime);
                              if (!isNaN(time) && time > 0) {
                                handleUpdateWaitTime(entry.id!, time);
                              }
                            }
                          }}
                        >
                          Update Wait Time
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleSendNotification(entry.id!)}
                          disabled={entry.notification_sent}
                        >
                          {entry.notification_sent ? "Notified" : "Send Notification"}
                        </Button>
                        <Button 
                          size="sm" 
                          onClick={() => handleStatusChange(entry.id!, "seated")}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          Seat Now
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={() => handleStatusChange(entry.id!, "cancelled")}
                          className="text-red-500"
                        >
                          Cancel
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={() => handleStatusChange(entry.id!, "no_show")}
                          className="text-gray-500"
                        >
                          No Show
                        </Button>
                      </>
                    )}
                    
                    {entry.status === "seated" && (
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => handleStatusChange(entry.id!, "waiting")}
                      >
                        Move Back to Waiting
                      </Button>
                    )}
                    
                    {(entry.status === "cancelled" || entry.status === "no_show") && (
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => handleStatusChange(entry.id!, "waiting")}
                      >
                        Restore to Waiting List
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center p-8 border border-dashed rounded-md">
              <p className="text-muted-foreground">
                {searchQuery 
                  ? "No matching entries found. Try a different search term." 
                  : `No ${activeTab} guests in the waitlist.`}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
