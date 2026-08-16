import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { notAuthenticated, supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_my_reservations",
  title: "List my reservations",
  description: "List the signed-in user's restaurant reservations, newest first.",
  inputSchema: {
    status: z
      .enum(["pending", "confirmed", "cancelled", "completed"])
      .optional()
      .describe("Optional status filter."),
    limit: z.number().int().min(1).max(50).default(10).describe("Maximum number of reservations to return."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ status, limit }, ctx) => {
    if (!ctx.isAuthenticated()) return notAuthenticated();
    const supabase = supabaseForUser(ctx);

    let request = supabase
      .from("reservations")
      .select(
        "id, restaurant_id, reservation_date, reservation_time, guest_count, status, special_requests, confirmation_code",
      )
      .eq("user_id", ctx.getUserId())
      .order("reservation_date", { ascending: false })
      .limit(limit ?? 10);

    if (status) request = request.eq("status", status);

    const { data, error } = await request;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };

    return {
      content: [{ type: "text", text: JSON.stringify(data ?? [], null, 2) }],
      structuredContent: { reservations: data ?? [] },
    };
  },
});