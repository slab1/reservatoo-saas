import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { contactApi, ContactMessage } from "@/api/contact";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Inbox, Mail, MailOpen, Trash2, Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

/**
 * Owner Inbox — customer messages sent via /contact?restaurant=<id>.
 * Scoped by RLS to the OWNER's restaurants (admin_id OR owner_id — covers
 * restaurants where the legacy creator differs from the current owner, which
 * useOwnerRestaurants misses because it only matches admin_id).
 */
export function InboxTab({ restaurantId }: { restaurantId?: string }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Owner's restaurant ids (admin_id OR owner_id) + names for display.
  const { data: ownerRestaurants, isLoading: restaurantsLoading } = useQuery({
    queryKey: ["owner-contact-restaurants", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("restaurants")
        .select("id, name")
        .or(`admin_id.eq.${user.id},owner_id.eq.${user.id}`);
      if (error) throw error;
      return (data || []) as Array<{ id: string; name: string }>;
    },
    enabled: !!user,
  });

  const restaurantIds = useMemo(
    () =>
      restaurantId
        ? [restaurantId]
        : (ownerRestaurants ?? []).map((r) => r.id),
    [restaurantId, ownerRestaurants]
  );

  const nameById = useMemo(
    () => new Map((ownerRestaurants ?? []).map((r) => [r.id, r.name])),
    [ownerRestaurants]
  );

  const inboxKey = ["contact-messages", restaurantIds.join(",")];

  const {
    data: messages,
    isLoading: messagesLoading,
    refetch,
  } = useQuery({
    queryKey: inboxKey,
    queryFn: () => contactApi.getForRestaurants(restaurantIds, 100),
    enabled: !!user && restaurantIds.length > 0,
  });

  const visible = useMemo(() => {
    let list = messages ?? [];
    if (statusFilter !== "all") list = list.filter((m) => m.status === statusFilter);
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q) ||
          m.subject.toLowerCase().includes(q) ||
          m.message.toLowerCase().includes(q)
      );
    }
    return list;
  }, [messages, statusFilter, search]);

  const setStatus = async (message: ContactMessage, status: ContactMessage["status"]) => {
    setBusyId(message.id);
    try {
      const ok = await contactApi.updateStatus(message.id, status);
      if (ok) {
        await queryClient.invalidateQueries({ queryKey: inboxKey });
        toast.success(`Message marked as ${status}`);
      } else {
        toast.error("Could not update message status");
      }
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (message: ContactMessage) => {
    setBusyId(message.id);
    try {
      const ok = await contactApi.delete(message.id);
      if (ok) {
        await queryClient.invalidateQueries({ queryKey: inboxKey });
        toast.success("Message deleted");
      } else {
        toast.error("Could not delete message");
      }
    } finally {
      setBusyId(null);
    }
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });

  const statusVariant: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
    new: "default",
    read: "secondary",
    resolved: "outline",
    archived: "outline",
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Inbox className="h-5 w-5 text-primary" />
            Customer Messages
          </CardTitle>
          <CardDescription>
            Messages sent from your restaurant's page. Reply by emailing the customer directly —
            their address is shown on each message.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <Input
              placeholder="Search by name, email, subject, or message…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="sm:max-w-sm"
            />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="sm:w-44">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="read">Read</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => refetch()} className="sm:ml-auto">
              Refresh
            </Button>
          </div>

          {restaurantsLoading || messagesLoading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading messages…
            </div>
          ) : visible.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">
              <Mail className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p className="font-medium">No customer messages yet</p>
              <p className="text-sm mt-1">
                When a customer uses "Contact" on your restaurant page, it lands here.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {visible.map((message) => (
                <li
                  key={message.id}
                  className="border rounded-lg p-4 space-y-3 bg-muted/20"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{message.name}</span>
                    <a
                      href={`mailto:${message.email}`}
                      className="text-sm text-primary hover:underline"
                    >
                      {message.email}
                    </a>
                    {!restaurantId && nameById.get(message.restaurant_id ?? "") && (
                      <Badge variant="secondary">
                        {nameById.get(message.restaurant_id ?? "")}
                      </Badge>
                    )}
                    <Badge variant={statusVariant[message.status] || "outline"}>
                      {message.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground ml-auto">
                      {formatDate(message.created_at)}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium">{message.subject}</p>
                    <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">
                      {message.message}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {message.status === "new" && (
                      <Button size="sm" variant="secondary" onClick={() => setStatus(message, "read")} disabled={busyId === message.id}>
                        <MailOpen className="h-4 w-4 mr-1" /> Mark as read
                      </Button>
                    )}
                    {message.status !== "resolved" && (
                      <Button size="sm" variant="outline" onClick={() => setStatus(message, "resolved")} disabled={busyId === message.id}>
                        <CheckCircle2 className="h-4 w-4 mr-1" /> Mark resolved
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => setStatus(message, "archived")} disabled={busyId === message.id}>
                      Archive
                    </Button>
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => remove(message)} disabled={busyId === message.id}>
                      <Trash2 className="h-4 w-4 mr-1" /> Delete
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}