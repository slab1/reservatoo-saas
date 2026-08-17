import { useState, useEffect, useCallback } from "react";
import { FeatureMap, FeatureState, getRestaurantFeatures, clearFeatureCache } from "@/services/feature-flags";

/**
 * Gate hook for the owner dashboard. Loads the feature set for the selected
 * restaurant once (cached in the service layer, TTL 60s) and exposes
 * isEnabled(tab) so gated tabs can be hidden.
 */
export function useFeatureGate(restaurantId?: string | null) {
  const [features, setFeatures] = useState<FeatureMap | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(restaurantId));

  useEffect(() => {
    let active = true;

    if (!restaurantId) {
      setFeatures(null);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    getRestaurantFeatures(restaurantId)
      .then((result) => {
        if (!active) return;
        setFeatures(result);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setFeatures(null);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [restaurantId]);

  const isEnabled = useCallback(
    (featureKey: string): boolean => features?.[featureKey]?.enabled ?? false,
    [features]
  );

  const getState = useCallback(
    (featureKey: string): FeatureState | undefined => features?.[featureKey],
    [features]
  );

  return {
    features,
    loading,
    isEnabled,
    getState,
    refresh: () => {
      if (restaurantId) {
        clearFeatureCache(restaurantId);
        setLoading(true);
        getRestaurantFeatures(restaurantId).then((result) => {
          setFeatures(result);
          setLoading(false);
        });
      }
    },
  };
}