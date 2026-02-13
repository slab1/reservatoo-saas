import { OpenAPIHono, createRoute, z } from "https://esm.sh/@hono/zod-openapi@0.18.3";
import { swaggerUI } from "https://esm.sh/@hono/swagger-ui@0.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

// --- Types & Schemas ---

type Variables = {
  key_id: string;
  user_id: string;
  scopes: string[];
};

const RestaurantSchema = z.object({
  id: z.string().uuid().openapi({ example: "123e4567-e89b-12d3-a456-426614174000" }),
  name: z.string().openapi({ example: "The Gourmet Kitchen" }),
  address: z.string().openapi({ example: "123 Foodie St, Gourmet City" }),
  cuisine: z.string().openapi({ example: "Italian" }),
  rating: z.number().openapi({ example: 4.8 }),
}).openapi("Restaurant");

const ErrorSchema = z.object({
  error: z.string().openapi({ example: "Unauthorized" }),
}).openapi("Error");

// --- Hono App Setup ---

const app = new OpenAPIHono<{ Variables: Variables }>();

// --- CORS Configuration ---
const corsHeaders = {
  'Access-Control-Allow-Origin': '*', // For an external API, '*' is common, but you can restrict it
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-API-KEY, Authorization',
};

app.options("*", (c) => c.body(null, 204, corsHeaders));

// Initialize Supabase Admin
const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL") || "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
  { auth: { persistSession: false } }
);

// --- Middleware: API Key Auth ---

app.use("/v1/*", async (c, next) => {
  // Add CORS headers to every response
  Object.entries(corsHeaders).forEach(([k, v]) => c.header(k, v));

  const apiKey = c.req.header("X-API-KEY");
  
  if (!apiKey) {
    return c.json({ error: "API Key missing" }, 401);
  }

  // Real verification logic:
  // 1. Hash the incoming API key (SHA-256)
  const msgUint8 = new TextEncoder().encode(apiKey);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

  // 2. Query the 'api_keys' table for the hash
  const { data: keyData, error: keyError } = await supabaseAdmin
    .from("api_keys")
    .select("id, user_id, scopes, is_active, request_count, monthly_quota, expires_at, allowed_ips")
    .eq("key_hash", hashHex)
    .single();

  if (keyError || !keyData) {
    console.error("Invalid API Key attempt:", apiKey.substring(0, 5) + "...");
    return c.json({ error: "Invalid API Key" }, 401);
  }

  if (!keyData.is_active) {
    return c.json({ error: "API Key is inactive" }, 403);
  }

  // 3. Expiration Check
  if (keyData.expires_at && new Date(keyData.expires_at) < new Date()) {
    return c.json({ error: "API Key has expired" }, 403);
  }

  // 4. IP Whitelisting
  if (keyData.allowed_ips && keyData.allowed_ips.length > 0) {
    const clientIp = c.req.header("x-forwarded-for")?.split(",")[0].trim() || 
                     c.req.header("remote-addr");
    
    if (clientIp && !keyData.allowed_ips.includes(clientIp)) {
      console.warn(`Unauthorized IP attempt: ${clientIp} for key ${keyData.id}`);
      return c.json({ error: "IP address not whitelisted" }, 403);
    }
  }

  // 5. Simple Rate Limiting / Quota Check
  if (keyData.request_count >= keyData.monthly_quota) {
    return c.json({ error: "Monthly quota exceeded" }, 429);
  }

  // Store user info in context for later use
  c.set('key_id', keyData.id);
  c.set('user_id', keyData.user_id);
  c.set('scopes', keyData.scopes);

  // Update last_used_at and increment request_count
  await supabaseAdmin
    .from("api_keys")
    .update({ 
      last_used_at: new Date().toISOString(),
      request_count: (keyData.request_count || 0) + 1
    })
    .eq("id", keyData.id);

  // Log usage (asynchronously to not block response)
  supabaseAdmin
    .from("api_usage_logs")
    .insert({
      api_key_id: keyData.id,
      endpoint: c.req.path,
      method: c.req.method,
      status_code: 200, // We'll assume success for now, or use a post-middleware
      user_id: keyData.user_id
    }).then(({ error }) => error && console.error("Usage log error:", error));

  await next();
});

// --- Routes ---

// 1. GET /v1/restaurants
const getRestaurantsRoute = createRoute({
  method: "get",
  path: "/v1/restaurants",
  summary: "List all restaurants",
  description: "Returns a list of all active restaurants in the system.",
  responses: {
    200: {
      content: {
        "application/json": {
          schema: z.array(RestaurantSchema),
        },
      },
      description: "List of restaurants",
    },
    401: {
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
      description: "Unauthorized access",
    },
    500: {
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
      description: "Internal server error",
    },
  },
});

app.openapi(getRestaurantsRoute, async (c) => {
  // Fetch data from Supabase
  const { data, error } = await supabaseAdmin
    .from("restaurants")
    .select("id, name, address, cuisine_type, rating")
    .limit(10);

  if (error) {
    return c.json({ error: error.message }, 500);
  }

  // Map to schema
  const restaurants = (data || []).map(r => ({
    id: r.id,
    name: r.name,
    address: r.address,
    cuisine: r.cuisine_type,
    rating: r.rating || 0,
  }));

  return c.json(restaurants, 200);
});

// 2. GET /v1/restaurants/:id
const getRestaurantByIdRoute = createRoute({
  method: "get",
  path: "/v1/restaurants/{id}",
  summary: "Get restaurant by ID",
  description: "Returns detailed information about a single restaurant.",
  request: {
    params: z.object({
      id: z.string().uuid().openapi({ example: "123e4567-e89b-12d3-a456-426614174000" }),
    }),
  },
  responses: {
    200: {
      content: {
        "application/json": {
          schema: RestaurantSchema,
        },
      },
      description: "Restaurant details",
    },
    404: {
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
      description: "Restaurant not found",
    },
  },
});

app.openapi(getRestaurantByIdRoute, async (c) => {
  const id = c.req.param("id");

  const { data, error } = await supabaseAdmin
    .from("restaurants")
    .select("id, name, address, cuisine_type, rating")
    .eq("id", id)
    .single();

  if (error || !data) {
    return c.json({ error: "Restaurant not found" }, 404);
  }

  return c.json({
    id: data.id,
    name: data.name,
    address: data.address,
    cuisine: data.cuisine_type,
    rating: data.rating || 0,
  }, 200);
});

// --- Swagger Documentation ---

// Generate OpenAPI JSON
app.doc("/doc", {
  openapi: "3.0.0",
  info: {
    version: "1.0.0",
    title: "Reservatoo External API",
    description: "External API for third-party integrations with Reservatoo SaaS.",
  },
  servers: [
    {
      url: "https://reewcfpjlnufktvahtii.supabase.co/functions/v1/external-api",
      description: "Production Server",
    },
  ],
});

// Serve Swagger UI
app.get("/swagger-ui", swaggerUI({ url: "/functions/v1/external-api/doc" }));

// --- Serve ---

Deno.serve(app.fetch);
