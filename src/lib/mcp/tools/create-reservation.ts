import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { notAuthenticated, supabaseForUser } from "../supabase";

function confirmationCode() {
  return `RSV-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

export default defineTool({
  name: "create_reservation",
  title: "Create reservation",
  description:
    "Book a table at a restaurant for the signed-in user. Returns the new reservation and its confirmation code.",
  inputSchema: {
    restaurant_id: z.string().uuid().describe("The restaurant to book."),
    reservation_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Date in YYYY-MM-DD format."),
    reservation_time: z
      .string()
      .regex(/^\d{2}:\d{2}(:\d{2})?$/)
      .describe("Local time in HH:MM (24-hour) format."),
    guest_count: z.number().int().min(1).max(50).describe("Number of guests."),
    special_requests: z.string().trim().max(500).optional().describe("Optional notes for the restaurant."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  handler: async (
    { restaurant_id, reservation_date, reservation_time, guest_count, special_requests },
    ctx,
  ) => {
    if (!ctx.isAuthenticated()) return notAuthenticated();
    const supabase = supabaseForUser(ctx);

    const { data, error } = await supabase
      .from("reservations")
      .insert({
        user_id: ctx.getUserId(),
        restaurant_id,
        reservation_date,
        reservation_time: reservation_time.length === 5 ? `${reservation_time}:00` : reservation_time,
        guest_count,
        party_size: guest_count,
        special_requests: special_requests ?? null,
        status: "pending",
        confirmation_code: confirmationCode(),
      })
      .select("id, restaurant_id, reservation_date, reservation_time, guest_count, status, confirmation_code")
      .single();

    if (error) return { content: [{ type: "text", text: error.message }], isError: true };

    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      structuredContent: { reservation: data },
    };
  },
});