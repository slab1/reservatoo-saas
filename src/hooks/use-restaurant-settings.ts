import { useState, useEffect, useMemo, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

// Ground truth (supabase/migrations/20260101000000_initial_schema.sql):
// - restaurant_settings.restaurant_id is UNIQUE (wide table) → upsert with
//   onConflict "restaurant_id" is safe here.
// - restaurant_waitlist_settings and restaurant_appearance_settings have
//   restaurant_id NOT NULL but NO UNIQUE constraint in the baseline schema,
//   so the same upsert would fail with "there is no unique or exclusion
//   constraint matching the ON CONFLICT specification" until migration
//   20260210000000_fix_settings_constraints.sql adds the UNIQUE constraints.
//   Do NOT add "restaurants" to this union — restaurants is keyed by id, not
//   restaurant_id, and auto_confirm_bookings is written via a direct update
//   in BookingSettingsForm.
type SettingsTable = "restaurant_settings" | "restaurant_waitlist_settings" | "restaurant_appearance_settings";

interface UseRestaurantSettingsOptions<T extends Record<string, unknown>> {
  restaurantId: string;
  queryKey: string;
  table: SettingsTable;
  defaultValues: T;
  /** map raw row -> T */
  fromRow?: (row: Record<string, unknown> | null) => Partial<T>;
  /** map T -> payload for upsert */
  toPayload?: (data: T) => Record<string, unknown>;
  successMessage?: string;
  invalidateKeys?: string[][];
}

// Shared validation helper
function isEqual(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function useRestaurantSettingsForm<T extends Record<string, unknown>>(
  opts: UseRestaurantSettingsOptions<T>
) {
  const { restaurantId, queryKey, table, defaultValues, fromRow, toPayload, successMessage, invalidateKeys } = opts;
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState<T>(defaultValues);
  const [initialData, setInitialData] = useState<T>(defaultValues);

  const { data: row, isLoading } = useQuery({
    queryKey: [queryKey, restaurantId],
    queryFn: async () => {
      const { data, error } = await supabase.from(table).select("*").eq("restaurant_id", restaurantId).maybeSingle();
      if (error) throw error;
      return data as Record<string, unknown> | null;
    },
    enabled: !!restaurantId,
  });

  useEffect(() => {
    if (row) {
      const mapped = fromRow ? { ...defaultValues, ...fromRow(row) } as T : ({ ...defaultValues, ...(row as Partial<T>) } as T);
      setFormData(mapped);
      setInitialData(mapped);
    } else if (row === null) {
      // no row yet – keep defaults but mark initial same
      setFormData(defaultValues);
      setInitialData(defaultValues);
    }
  }, [row]); // eslint-disable-line react-hooks/exhaustive-deps

  const isDirty = useMemo(() => !isEqual(formData, initialData), [formData, initialData]);

  const reset = useCallback(() => {
    setFormData(initialData);
  }, [initialData]);

  const mutation = useMutation({
    mutationFn: async (payload: T) => {
      const raw = toPayload ? toPayload(payload) : (payload as Record<string, unknown>);
      // use upsert with onConflict restaurant_id for atomicity
      const { error } = await supabase.from(table).upsert(
        { ...raw, restaurant_id: restaurantId } as never,
        { onConflict: "restaurant_id" }
      );
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKey, restaurantId] });
      if (invalidateKeys) {
        invalidateKeys.forEach((k) => queryClient.invalidateQueries({ queryKey: k }));
      }
      // also invalidate the cross-table theme cache for appearance
      if (table === "restaurant_appearance_settings") {
        queryClient.invalidateQueries({ queryKey: ["restaurant-appearance", restaurantId] });
        queryClient.invalidateQueries({ queryKey: ["appearance-settings", restaurantId] });
      }
      if (table === "restaurant_waitlist_settings") {
        queryClient.invalidateQueries({ queryKey: ["waitlist-settings", restaurantId] });
      }
      if (table === "restaurant_settings") {
        queryClient.invalidateQueries({ queryKey: ["booking-settings", restaurantId] });
      }
      setInitialData(formData);
      toast.success(successMessage ?? "Settings updated successfully");
    },
    onError: (error: Error) => {
      toast.error(`Failed to update settings: ${error.message}`);
    },
  });

  const save = useCallback(() => {
    mutation.mutate(formData);
  }, [mutation, formData]);

  return {
    formData,
    setFormData,
    initialData,
    isDirty,
    isLoading,
    isPending: mutation.isPending,
    reset,
    save,
    mutation,
    row,
  };
}
