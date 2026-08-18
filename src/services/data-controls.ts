import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

/**
 * Client for the self-service GDPR/CCPA data controls, backed by live RPCs:
 *   - export_my_data()     → full personal-data export (jsonb)
 *   - delete_my_account()  → right to erasure (jsonb { ok, message?, ... })
 *
 * Both RPCs are EXECUTE-authenticated only, so callers must be signed in.
 */

export interface DeleteAccountResult {
  ok: boolean;
  message?: string;
  blockedRestaurants?: number;
  blockedPartner?: boolean;
}

/**
 * App-owned localStorage keys that should be wiped after an account deletion.
 * Verified against actual usage in src/ (UserNav, RestaurantOwner, Admin):
 * only these four are ever written to localStorage.
 */
export const APP_LOCAL_STORAGE_KEYS = [
  "reservatoo:owner:restaurantId",
  "reservatoo:owner:tab",
  "reservatoo:admin:tab",
  "security-cache",
] as const;

/**
 * Remove the app's persisted keys after a successful account deletion.
 * Also clears sessionStorage (booking drafts, post_auth_redirect,
 * pwa-prompt-dismissed, __seeded__ live there) — mirrors the sign-out
 * cleanup in UserNav.handleLogout.
 */
export function clearAppLocalStorage(): void {
  for (const key of APP_LOCAL_STORAGE_KEYS) {
    localStorage.removeItem(key);
  }
  sessionStorage.clear();
}

/**
 * Fetch a full JSON export of the signed-in user's personal data.
 * Throws on RPC error; returns null if the RPC returned no payload.
 */
export async function exportMyData(): Promise<Json | null> {
  const { data, error } = await supabase.rpc("export_my_data");

  if (error) {
    console.error("export_my_data failed:", error);
    throw new Error(error.message);
  }

  return data;
}

/**
 * Request self-service account deletion.
 *
 * Throws ONLY on transport/permission errors (the RPC never ran). A successful
 * RPC that returns ok:false (e.g. the user still manages restaurants) is a
 * business response, not an error — the caller should surface `message`.
 */
export async function deleteMyAccount(): Promise<DeleteAccountResult> {
  const { data, error } = await supabase.rpc("delete_my_account");

  if (error) {
    console.error("delete_my_account failed:", error);
    throw new Error(error.message);
  }

  // A null payload without an error is unexpected; treat it as a failure.
  if (data == null) {
    return { ok: false, message: "No response from the server." };
  }

  const raw = data as Record<string, unknown>;
  return {
    ok: raw.ok === true,
    message: typeof raw.message === "string" ? raw.message : undefined,
    blockedRestaurants:
      typeof raw.blocked_restaurants === "number" ? raw.blocked_restaurants : undefined,
    blockedPartner:
      typeof raw.blocked_partner === "boolean" ? raw.blocked_partner : undefined,
  };
}
