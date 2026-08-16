import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { notAuthenticated, supabaseForUser } from "../supabase";

export default defineTool({
  name: "search_restaurants",
  title: "Search restaurants",
  description:
    "Search bookable restaurants by name, cuisine, or city. Returns id, name, cuisine, price range and rating.",
  inputSchema: {
    query: z.string().trim().optional().describe("Free-text match on restaurant name or cuisine."),
    cuisine: z.string().trim().optional().describe("Filter by cuisine, e.g. 'Italian'."),
    limit: z.number().int().min(1).max(50).default(10).describe("Maximum number of restaurants to return."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ query, cuisine, limit }, ctx) => {
    if (!ctx.isAuthenticated()) return notAuthenticated();
    const supabase = supabaseForUser(ctx);

    let request = supabase
      .from("restaurants")
      .select("id, name, description, cuisine, price_range, rating, address, phone, website")
      .limit(limit ?? 10);

    if (query) request = request.or(`name.ilike.%${query}%,cuisine.ilike.%${query}%`);
    if (cuisine) request = request.ilike("cuisine", `%${cuisine}%`);

    const { data, error } = await request;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };

    return {
      content: [{ type: "text", text: JSON.stringify(data ?? [], null, 2) }],
      structuredContent: { restaurants: data ?? [] },
    };
  },
});