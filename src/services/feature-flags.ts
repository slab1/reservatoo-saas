import { supabase } from "@/integrations/supabase/client";

/**
 * Feature-flag client backed by the live RPCs:
 *   - get_restaurant_features(restaurant_id) → feature_key, enabled, source
 *   - restaurant_feature_overrides table (superadmin/system_admin force on/off)
 *
 * Plan base drives availability; per-restaurant overrides win. Used by the
 * owner dashboard (useFeatureGate) and the admin FeatureManager.
 */

export interface FeatureState {
  feature_key: string;
  enabled: boolean;
  source: "plan" | "override";
}

export type FeatureMap = Record<string, FeatureState>;

const CACHE_TTL_MS = 60_000;
const cache = new Map<string, { features: FeatureMap; at: number }>();

export function clearFeatureCache(restaurantId?: string): void {
  if (restaurantId) {
    cache.delete(restaurantId);
  } else {
    cache.clear();
  }
}

export async function getRestaurantFeatures(
  restaurantId: string | undefined | null
): Promise<FeatureMap | null> {
  if (!restaurantId) return null;

  const hit = cache.get(restaurantId);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.features;

  const { data, error } = await (supabase as any).rpc("get_restaurant_features", {
    p_restaurant_id: restaurantId,
  });

  if (error) {
    console.error("get_restaurant_features failed:", error);
    return null;
  }

  const features: FeatureMap = {};
  for (const row of (data ?? []) as Array<unknown>) {
    const r = row as { feature_key?: string; enabled?: boolean; source?: string };
    if (!r.feature_key) continue;
    features[r.feature_key] = {
      feature_key: r.feature_key,
      enabled: Boolean(r.enabled),
      source: r.source === "override" ? "override" : "plan",
    };
  }

  cache.set(restaurantId, { features, at: Date.now() });
  return features;
}

export async function hasFeature(
  restaurantId: string | undefined | null,
  featureKey: string
): Promise<boolean> {
  const features = await getRestaurantFeatures(restaurantId);
  return features?.[featureKey]?.enabled ?? false;
}

export interface OverrideResult {
  ok: boolean;
  error?: string;
}

/** Force a feature on/off for one restaurant (superadmin/system_admin only). */
export async function setFeatureOverride(
  restaurantId: string,
  featureKey: string,
  enabled: boolean
): Promise<OverrideResult> {
  const { error } = await supabase
    .from("restaurant_feature_overrides")
    .upsert(
      { restaurant_id: restaurantId, feature_key: featureKey, enabled },
      { onConflict: "restaurant_id,feature_key" }
    );

  if (error) {
    console.error("setFeatureOverride failed:", error);
    return { ok: false, error: error.message };
  }
  clearFeatureCache(restaurantId);
  return { ok: true };
}

/** Remove the override → feature follows the plan again. */
export async function clearFeatureOverride(
  restaurantId: string,
  featureKey: string
): Promise<OverrideResult> {
  const { error } = await supabase
    .from("restaurant_feature_overrides")
    .delete()
    .eq("restaurant_id", restaurantId)
    .eq("feature_key", featureKey);

  if (error) {
    console.error("clearFeatureOverride failed:", error);
    return { ok: false, error: error.message };
  }
  clearFeatureCache(restaurantId);
  return { ok: true };
}