// supabase function: mcp
// Bundled from src/lib/mcp/index.ts by @lovable.dev/mcp-js.
// src/lib/mcp/index.ts
import { auth, defineMcp } from "npm:@lovable.dev/mcp-js@0.26.1";

// src/lib/mcp/tools/search-restaurants.ts
import { defineTool } from "npm:@lovable.dev/mcp-js@0.26.1";
import { z } from "npm:zod@^3.25.76";

// src/lib/mcp/supabase.ts
import { createClient } from "npm:@supabase/supabase-js@^2.50.0";
function runtimeEnv(name) {
  const runtime = globalThis;
  return runtime.Deno?.env?.get?.(name) ?? runtime.process?.env?.[name];
}
function configuredEnv(names) {
  for (const name of names) {
    const value = runtimeEnv(name)?.trim();
    if (value) return value;
  }
  return void 0;
}
function supabaseProjectUrl() {
  const url = configuredEnv(["SUPABASE_URL", "VITE_SUPABASE_URL"]);
  if (!url) throw new Error("SUPABASE_URL (or VITE_SUPABASE_URL) is required");
  return url;
}
function supabasePublishableKey() {
  const direct = configuredEnv([
    "SUPABASE_PUBLISHABLE_KEY",
    "VITE_SUPABASE_PUBLISHABLE_KEY"
  ]);
  if (direct) return direct;
  const keyset = runtimeEnv("SUPABASE_PUBLISHABLE_KEYS");
  if (keyset) {
    try {
      const parsed = JSON.parse(keyset);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const keys = parsed;
        const key = [keys.default, ...Object.values(keys)].find((v) => typeof v === "string" && v.trim().startsWith("sb_publishable_"))?.trim();
        if (key) return key;
      }
    } catch {
      // ignore malformed publishable keys
    }
  }
  const legacy = configuredEnv(["SUPABASE_ANON_KEY", "VITE_SUPABASE_ANON_KEY"]);
  if (legacy) return legacy;
  throw new Error(
    "SUPABASE_PUBLISHABLE_KEY, SUPABASE_PUBLISHABLE_KEYS, or SUPABASE_ANON_KEY is required"
  );
}
function supabaseForUser(ctx) {
  const token = ctx.getToken();
  if (!token) throw new Error("supabaseForUser requires a verified OAuth token");
  return createClient(supabaseProjectUrl(), supabasePublishableKey(), {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false }
  });
}
function notAuthenticated() {
  return {
    content: [{ type: "text", text: "Not authenticated. Reconnect this MCP server and sign in." }],
    isError: true
  };
}

// src/lib/mcp/tools/search-restaurants.ts
const search_restaurants_default = defineTool({
  name: "search_restaurants",
  title: "Search restaurants",
  description: "Search bookable restaurants by name, cuisine, or city. Returns id, name, cuisine, price range and rating.",
  inputSchema: {
    query: z.string().trim().optional().describe("Free-text match on restaurant name or cuisine."),
    cuisine: z.string().trim().optional().describe("Filter by cuisine, e.g. 'Italian'."),
    limit: z.number().int().min(1).max(50).default(10).describe("Maximum number of restaurants to return.")
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ query, cuisine, limit }, ctx) => {
    if (!ctx.isAuthenticated()) return notAuthenticated();
    const supabase = supabaseForUser(ctx);
    let request = supabase.from("restaurants").select("id, name, description, cuisine, price_range, rating, address, phone, website").limit(limit ?? 10);
    if (query) request = request.or(`name.ilike.%${query}%,cuisine.ilike.%${query}%`);
    if (cuisine) request = request.ilike("cuisine", `%${cuisine}%`);
    const { data, error } = await request;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? [], null, 2) }],
      structuredContent: { restaurants: data ?? [] }
    };
  }
});

// src/lib/mcp/tools/get-restaurant-menu.ts
import { defineTool as defineTool2 } from "npm:@lovable.dev/mcp-js@0.26.1";
import { z as z2 } from "npm:zod@^3.25.76";
const get_restaurant_menu_default = defineTool2({
  name: "get_restaurant_menu",
  title: "Get restaurant menu",
  description: "List the available menu items for a restaurant, with prices and dietary tags.",
  inputSchema: {
    restaurant_id: z2.string().uuid().describe("The restaurant id returned by search_restaurants.")
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ restaurant_id }, ctx) => {
    if (!ctx.isAuthenticated()) return notAuthenticated();
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase.from("menu_items").select("id, name, description, price, currency_code, dietary_tags, allergens, is_available").eq("restaurant_id", restaurant_id).eq("is_available", true).order("sort_order", { ascending: true }).limit(200);
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? [], null, 2) }],
      structuredContent: { items: data ?? [] }
    };
  }
});

// src/lib/mcp/tools/list-my-reservations.ts
import { defineTool as defineTool3 } from "npm:@lovable.dev/mcp-js@0.26.1";
import { z as z3 } from "npm:zod@^3.25.76";
const list_my_reservations_default = defineTool3({
  name: "list_my_reservations",
  title: "List my reservations",
  description: "List the signed-in user's restaurant reservations, newest first.",
  inputSchema: {
    status: z3.enum(["pending", "confirmed", "cancelled", "completed"]).optional().describe("Optional status filter."),
    limit: z3.number().int().min(1).max(50).default(10).describe("Maximum number of reservations to return.")
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ status, limit }, ctx) => {
    if (!ctx.isAuthenticated()) return notAuthenticated();
    const supabase = supabaseForUser(ctx);
    let request = supabase.from("reservations").select(
      "id, restaurant_id, reservation_date, reservation_time, guest_count, status, special_requests, confirmation_code"
    ).eq("user_id", ctx.getUserId()).order("reservation_date", { ascending: false }).limit(limit ?? 10);
    if (status) request = request.eq("status", status);
    const { data, error } = await request;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? [], null, 2) }],
      structuredContent: { reservations: data ?? [] }
    };
  }
});

// src/lib/mcp/tools/create-reservation.ts
import { defineTool as defineTool4 } from "npm:@lovable.dev/mcp-js@0.26.1";
import { z as z4 } from "npm:zod@^3.25.76";
function confirmationCode() {
  return `RSV-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}
const create_reservation_default = defineTool4({
  name: "create_reservation",
  title: "Create reservation",
  description: "Book a table at a restaurant for the signed-in user. Returns the new reservation and its confirmation code.",
  inputSchema: {
    restaurant_id: z4.string().uuid().describe("The restaurant to book."),
    reservation_date: z4.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe("Date in YYYY-MM-DD format."),
    reservation_time: z4.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).describe("Local time in HH:MM (24-hour) format."),
    guest_count: z4.number().int().min(1).max(50).describe("Number of guests."),
    special_requests: z4.string().trim().max(500).optional().describe("Optional notes for the restaurant.")
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  handler: async ({ restaurant_id, reservation_date, reservation_time, guest_count, special_requests }, ctx) => {
    if (!ctx.isAuthenticated()) return notAuthenticated();
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase.from("reservations").insert({
      user_id: ctx.getUserId(),
      restaurant_id,
      reservation_date,
      reservation_time: reservation_time.length === 5 ? `${reservation_time}:00` : reservation_time,
      guest_count,
      party_size: guest_count,
      special_requests: special_requests ?? null,
      status: "pending",
      confirmation_code: confirmationCode()
    }).select("id, restaurant_id, reservation_date, reservation_time, guest_count, status, confirmation_code").single();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      structuredContent: { reservation: data }
    };
  }
});

// src/lib/mcp/tools/cancel-reservation.ts
import { defineTool as defineTool5 } from "npm:@lovable.dev/mcp-js@0.26.1";
import { z as z5 } from "npm:zod@^3.25.76";
const cancel_reservation_default = defineTool5({
  name: "cancel_reservation",
  title: "Cancel reservation",
  description: "Cancel one of the signed-in user's reservations by id.",
  inputSchema: {
    reservation_id: z5.string().uuid().describe("The reservation id to cancel.")
  },
  annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ reservation_id }, ctx) => {
    if (!ctx.isAuthenticated()) return notAuthenticated();
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase.from("reservations").update({ status: "cancelled", cancelled_at: (/* @__PURE__ */ new Date()).toISOString() }).eq("id", reservation_id).eq("user_id", ctx.getUserId()).select("id, status, cancelled_at").maybeSingle();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    if (!data) {
      return {
        content: [{ type: "text", text: "No matching reservation found for this account." }],
        isError: true
      };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      structuredContent: { reservation: data }
    };
  }
});

// src/lib/mcp/index.ts
const projectRef = "reewcfpjlnufktvahtii";
const mcp_default = defineMcp({
  name: "reservatoo-saas",
  title: "reservatoo-saas",
  version: "0.1.0",
  instructions: "Tools for Reservatoo, a restaurant reservation platform. Use `search_restaurants` to find a restaurant, `get_restaurant_menu` to inspect its menu, and `create_reservation` / `list_my_reservations` / `cancel_reservation` to manage the signed-in user's bookings. All reservation tools act as the connected user.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated"
  }),
  tools: [
    search_restaurants_default,
    get_restaurant_menu_default,
    list_my_reservations_default,
    create_reservation_default,
    cancel_reservation_default
  ]
});

// lovable-mcp-supabase-entry.ts
import { createSupabaseHandler } from "npm:@lovable.dev/mcp-js@0.26.1/stacks/supabase";
Deno.serve(createSupabaseHandler(mcp_default, { functionName: "mcp" }));
