import { auth, defineMcp } from "@lovable.dev/mcp-js";
import { env } from "@/config/env";
import searchRestaurantsTool from "./tools/search-restaurants";
import getRestaurantMenuTool from "./tools/get-restaurant-menu";
import listMyReservationsTool from "./tools/list-my-reservations";
import createReservationTool from "./tools/create-reservation";
import cancelReservationTool from "./tools/cancel-reservation";

// Must be the direct Supabase host, built from the project ref (never SUPABASE_URL).
const projectRef = env.supabaseProjectId || "project-ref-unset";

export default defineMcp({
  name: "reservatoo-saas",
  title: "reservatoo-saas",
  version: "0.1.0",
  instructions:
    "Tools for Reservatoo, a restaurant reservation platform. Use `search_restaurants` to find a restaurant, `get_restaurant_menu` to inspect its menu, and `create_reservation` / `list_my_reservations` / `cancel_reservation` to manage the signed-in user's bookings. All reservation tools act as the connected user.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [
    searchRestaurantsTool,
    getRestaurantMenuTool,
    listMyReservationsTool,
    createReservationTool,
    cancelReservationTool,
  ],
});
