import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { 
  Users, 
  Mail, 
  Search, 
  UserPlus, 
  Trash2, 
  Download,
  Filter,
  MoreVertical,
  CheckCircle2,
  XCircle
} from "lucide-react";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Subscriber {
  id: string;
  email: string;
  name: string | null;
  is_active: boolean | null;
  source: string | null;
  subscribed_at: string;
  restaurant_id: string | null;
}

export function SubscriberManager({ restaurantId }: { restaurantId: string }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newSubscriber, setNewSubscriber] = useState({
    email: "",
    name: "",
    source: "manual",
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: subscribers, isLoading } = useQuery({
    queryKey: ["marketing-subscribers", restaurantId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("marketing_subscribers")
        .select("*")
        .eq("restaurant_id", restaurantId)
        .order("subscribed_at", { ascending: false });

      if (error) throw error;
      return (data || []) as Subscriber[];
    },
  });

  const addSubscriberMutation = useMutation({
    mutationFn: async (subscriberData: typeof newSubscriber) => {
      const { data, error } = await (supabase as any)
        .from("marketing_subscribers")
        .insert({
          restaurant_id: restaurantId,
          email: subscriberData.email,
          name: subscriberData.name || null,
          source: subscriberData.source,
          is_active: true,
          subscribed_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing-subscribers", restaurantId] });
      toast({
        title: "Subscriber added",
        description: "The subscriber has been successfully added to your list.",
      });
      setIsAddDialogOpen(false);
      setNewSubscriber({ email: "", name: "", source: "manual" });
    },
    onError: (error: any) => {
      toast({
        title: "Error adding subscriber",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await (supabase as any)
        .from("marketing_subscribers")
        .update({ is_active: !is_active })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing-subscribers", restaurantId] });
      toast({
        title: "Status updated",
        description: "Subscriber status has been updated.",
      });
    },
  });

  const deleteSubscriberMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("marketing_subscribers")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing-subscribers", restaurantId] });
      toast({
        title: "Subscriber deleted",
        description: "The subscriber has been removed from your list.",
        variant: "destructive",
      });
    },
  });

  const filteredSubscribers = subscribers?.filter(
    (s) =>
      s.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.name && s.name.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const exportSubscribers = () => {
    if (!filteredSubscribers || filteredSubscribers.length === 0) return;
    
    // Helper to escape CSV values
    const escapeCSV = (val: string | null) => {
      if (val === null || val === undefined) return '""';
      const str = String(val);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = ["Name", "Email", "Status", "Source", "Subscribed At"];
    const rows = filteredSubscribers.map((s) => [
      escapeCSV(s.name || "N/A"),
      escapeCSV(s.email),
      escapeCSV(s.is_active ? "Active" : "Inactive"),
      escapeCSV(s.source || "Unknown"),
      escapeCSV(format(new Date(s.subscribed_at), "yyyy-MM-dd")),
    ]);

    const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `subscribers_${restaurantId}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Users className="h-6 w-6" />
          Subscriber Management
        </h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportSubscribers}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <UserPlus className="h-4 w-4 mr-2" />
                Add Subscriber
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Subscriber</DialogTitle>
                <DialogDescription>
                  Manually add a customer to your marketing list.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name (Optional)</Label>
                  <Input
                    id="name"
                    placeholder="John Doe"
                    value={newSubscriber.name}
                    onChange={(e) => setNewSubscriber({ ...newSubscriber, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="john@example.com"
                    value={newSubscriber.email}
                    onChange={(e) => setNewSubscriber({ ...newSubscriber, email: e.target.value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={() => addSubscriberMutation.mutate(newSubscriber)}
                  disabled={!newSubscriber.email || addSubscriberMutation.isPending}
                >
                  {addSubscriberMutation.isPending ? "Adding..." : "Add Subscriber"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <CardTitle>Your Marketing List</CardTitle>
              <CardDescription>
                Manage your {subscribers?.length || 0} subscribers and their engagement.
              </CardDescription>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search subscribers..."
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />
              ))}
            </div>
          ) : filteredSubscribers && filteredSubscribers.length > 0 ? (
            <div className="rounded-md border">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50 transition-colors">
                      <th className="h-12 px-4 text-left align-middle font-medium">Subscriber</th>
                      <th className="h-12 px-4 text-left align-middle font-medium">Status</th>
                      <th className="h-12 px-4 text-left align-middle font-medium">Source</th>
                      <th className="h-12 px-4 text-left align-middle font-medium">Joined</th>
                      <th className="h-12 px-4 text-right align-middle font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSubscribers.map((subscriber) => (
                      <tr key={subscriber.id} className="border-b transition-colors hover:bg-muted/50">
                        <td className="p-4">
                          <div className="flex flex-col">
                            <span className="font-medium">{subscriber.name || "Anonymous"}</span>
                            <span className="text-xs text-muted-foreground">{subscriber.email}</span>
                          </div>
                        </td>
                        <td className="p-4">
                          <Badge 
                            variant={subscriber.is_active ? "default" : "secondary"}
                            className="flex w-fit items-center gap-1"
                          >
                            {subscriber.is_active ? (
                              <>
                                <CheckCircle2 className="h-3 w-3" />
                                Active
                              </>
                            ) : (
                              <>
                                <XCircle className="h-3 w-3" />
                                Inactive
                              </>
                            )}
                          </Badge>
                        </td>
                        <td className="p-4">
                          <Badge variant="outline">{subscriber.source || "direct"}</Badge>
                        </td>
                        <td className="p-4 text-muted-foreground">
                          {format(new Date(subscriber.subscribed_at), "MMM d, yyyy")}
                        </td>
                        <td className="p-4 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem 
                                onClick={() => toggleStatusMutation.mutate({ 
                                  id: subscriber.id, 
                                  is_active: !!subscriber.is_active 
                                })}
                              >
                                {subscriber.is_active ? "Deactivate" : "Activate"}
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                className="text-destructive"
                                onClick={() => {
                                  if (confirm("Are you sure you want to delete this subscriber?")) {
                                    deleteSubscriberMutation.mutate(subscriber.id);
                                  }
                                }}
                              >
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <Mail className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium">No subscribers found</h3>
              <p className="text-muted-foreground">
                {searchTerm ? "Try adjusting your search terms." : "Start building your audience today!"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
