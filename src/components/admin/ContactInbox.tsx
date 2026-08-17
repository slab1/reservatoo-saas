import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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
import { Inbox, Trash2, Loader2, CheckCircle2, MailOpen } from "lucide-react";
import { toast } from "sonner";

/**
 * Admin Contact Inbox — every contact_messages row (platform + per-restaurant).
 * RLS grants admins full visibility; this is the read/manage surface for it.
 */
export function ContactInbox() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data: messages, isLoading, refetch } = useQuery({
    queryKey: ["admin-contact-messages"],
    queryFn: () => contactApi.getAll(200),
  });

  // Restaurant id → name for the column (admin policy reads all restaurants).
  const { data: restaurantNames } = useQuery({
    queryKey: ["admin-contact-restaurant-names"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("restaurants")
        .select("id, name");
      if (error) throw error;
      return new Map(
        ((data as Array<{ id: string; name: string }>) || []).map((r) => [r.id, r.name])
      );
    },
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
        await queryClient.invalidateQueries({ queryKey: ["admin-contact-messages"] });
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
        await queryClient.invalidateQueries({ queryKey: ["admin-contact-messages"] });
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
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Inbox className="h-5 w-5 text-primary" />
          Contact Messages
        </CardTitle>
        <CardDescription>
          All form submissions — platform inquiries and per-restaurant customer messages.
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

        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading messages…
          </div>
        ) : visible.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">
            <Inbox className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p className="font-medium">No contact messages</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {visible.map((message) => (
              <li key={message.id} className="border rounded-lg p-4 space-y-3 bg-muted/20">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{message.name}</span>
                  <a href={`mailto:${message.email}`} className="text-sm text-primary hover:underline">
                    {message.email}
                  </a>
                  <Badge variant={message.type === "restaurant" ? "secondary" : "outline"}>
                    {message.type}
                  </Badge>
                  {message.restaurant_id && (
                    <Badge variant="outline">
                      {restaurantNames?.get(message.restaurant_id) || "Restaurant"}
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
  );
}