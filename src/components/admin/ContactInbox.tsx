import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { contactApi, ContactMessage } from "@/api/contact";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Inbox, CheckCircle, Archive, Eye } from "lucide-react";

type StatusFilter = "all" | ContactMessage["status"];

const STATUSES: StatusFilter[] = ["all", "new", "read", "resolved", "archived"];

export function ContactInbox() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("new");

  const { data: messages, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["contact-messages", statusFilter],
    queryFn: async (): Promise<ContactMessage[]> => {
      if (statusFilter === "all") return contactApi.getAll(100, 0);
      return contactApi.getByStatus(statusFilter, 100);
    },
  });

  const handleStatusChange = async (id: string, status: ContactMessage["status"]) => {
    try {
      const updated = await contactApi.updateStatus(id, status);
      if (updated) {
        toast.success(`Message marked as ${status}`);
        refetch();
      } else {
        toast.error("Failed to update message status");
      }
    } catch (error) {
      console.warn("ContactInbox updateStatus failed (non-blocking):", error);
      toast.error("Failed to update message status");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Inbox className="h-6 w-6" aria-hidden="true" />
            Messages Inbox
          </h2>
          <p className="text-sm text-muted-foreground">Contact form submissions from customers and partners.</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
            <SelectTrigger className="w-[180px]" aria-label="Filter by status">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s === "all" ? "All statuses" : s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            {isFetching ? "Refreshing…" : "Refresh"}
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {statusFilter === "all" ? "All messages" : `Status: ${statusFilter}`}
            {typeof messages?.length === "number" ? ` (${messages.length})` : ""}
          </CardTitle>
          <CardDescription>Newest first. Restaurant context shown when provided.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900" />
            </div>
          ) : !messages || messages.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-8">No messages found.</p>
          ) : (
            <div className="space-y-3">
              {messages.map((m) => (
                <div key={m.id} className="border rounded-md p-4 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="font-medium">
                      {m.subject} <span className="text-xs text-muted-foreground">· {m.type}</span>
                    </div>
                    <Badge variant={m.status === "new" ? "default" : "outline"}>{m.status}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {m.name} ({m.email})
                  </p>
                  <p className="text-sm">{m.message}</p>
                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <span title="Created at">{new Date(m.created_at).toLocaleString()}</span>
                    {m.restaurant_id ? (
                      <span title="Restaurant ID" className="font-mono">
                        restaurant: {m.restaurant_id.substring(0, 8)}…
                      </span>
                    ) : (
                      <span>no restaurant context</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {m.status === "new" && (
                      <Button variant="ghost" size="sm" onClick={() => handleStatusChange(m.id, "read")} title="Mark read">
                        <Eye className="h-4 w-4 mr-1" /> Mark read
                      </Button>
                    )}
                    {m.status !== "resolved" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-green-600 hover:text-green-700"
                        onClick={() => handleStatusChange(m.id, "resolved")}
                        title="Mark resolved"
                      >
                        <CheckCircle className="h-4 w-4 mr-1" /> Resolve
                      </Button>
                    )}
                    {m.status !== "archived" && (
                      <Button variant="ghost" size="sm" onClick={() => handleStatusChange(m.id, "archived")} title="Archive">
                        <Archive className="h-4 w-4 mr-1" /> Archive
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default ContactInbox;
