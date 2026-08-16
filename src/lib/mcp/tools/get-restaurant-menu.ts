import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { notAuthenticated, supabaseForUser } from "../supabase";

export default defineTool({
  name: "get_restaurant_menu",
  title: "Get restaurant menu",
  description: "List the available menu items for a restaurant, with prices and dietary tags.",
  inputSchema: {
    restaurant_id: z.string().uuid().describe("The restaurant id returned by search_restaurants."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ restaurant_id }, ctx) => {
    if (!ctx.isAuthenticated()) return notAuthenticated();
    const supabase = supabaseForUser(ctx);

    const { data, error } = await supabase
      .from("menu_items")
      .select("id, name, description, price, currency_code, dietary_tags, allergens, is_available")
      .eq("restaurant_id", restaurant_id)
      .eq("is_available", true)
      .order("sort_order", { ascending: true })
      .limit(200);

    if (error) return { content: [{ type: "text", text: error.message }], isError: true };

    return {
      content: [{ type: "text", text: JSON.stringify(data ?? [], null, 2) }],
      structuredContent: { items: data ?? [] },
    };
  },
});