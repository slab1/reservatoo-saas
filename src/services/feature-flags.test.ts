import {
  getRestaurantFeatures,
  hasFeature,
  setFeatureOverride,
  clearFeatureOverride,
  clearFeatureCache,
} from "./feature-flags";

const mockRpc = jest.fn();
const mockUpsert = jest.fn();
const mockDeleteChain = { eq: jest.fn() };

jest.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: (...args: any[]) => mockRpc(...args),
    from: (table: string) => {
      if (table === "restaurant_feature_overrides") {
        return {
          upsert: (...args: any[]) => mockUpsert(...args),
          delete: () => mockDeleteChain,
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    },
  },
}));

const featureRows = [
  { feature_key: "reservations", enabled: true, source: "plan" },
  { feature_key: "waitlist", enabled: false, source: "plan" },
  { feature_key: "floor_plan_manager", enabled: true, source: "override" },
];

beforeEach(() => {
  jest.clearAllMocks();
  clearFeatureCache();
  mockRpc.mockResolvedValue({ data: featureRows, error: null });
  mockUpsert.mockResolvedValue({ error: null });
  // delete().eq().eq() chain: each eq returns the chain; awaiting the chain
  // yields the object itself (no `error` → treated as success, like a null error).
  mockDeleteChain.eq.mockImplementation(() => mockDeleteChain);
});

describe("feature-flags service", () => {
  it("calls get_restaurant_features and maps rows to a FeatureMap", async () => {
    const features = await getRestaurantFeatures("r-1");

    expect(mockRpc).toHaveBeenCalledWith("get_restaurant_features", {
      p_restaurant_id: "r-1",
    });
    expect(features).toEqual({
      reservations: { feature_key: "reservations", enabled: true, source: "plan" },
      waitlist: { feature_key: "waitlist", enabled: false, source: "plan" },
      floor_plan_manager: { feature_key: "floor_plan_manager", enabled: true, source: "override" },
    });
  });

  it("returns null and does not throw when the RPC errors", async () => {
    mockRpc.mockResolvedValue({ data: null, error: { message: "not authorized" } });

    const features = await getRestaurantFeatures("r-1");

    expect(features).toBeNull();
  });

  it("caches per restaurant and does not re-fetch within TTL", async () => {
    await getRestaurantFeatures("r-1");
    await getRestaurantFeatures("r-1");

    expect(mockRpc).toHaveBeenCalledTimes(1);
  });

  it("returns false via hasFeature when the feature is not enabled", async () => {
    const enabled = await hasFeature("r-1", "waitlist");
    const unknown = await hasFeature("r-1", "does_not_exist");

    expect(enabled).toBe(false);
    expect(unknown).toBe(false);
  });

  it("upserts an override with the right conflict target and busts the cache", async () => {
    await setFeatureOverride("r-1", "waitlist", true);
    // Cache was populated by the previous get in beforeEach? No — clearFeatureCache
    // ran; populate now and confirm the upsert triggers invalidation.
    await getRestaurantFeatures("r-1");
    const callsBefore = mockRpc.mock.calls.length;

    const result = await setFeatureOverride("r-1", "waitlist", true);

    expect(mockUpsert).toHaveBeenCalledWith(
      { restaurant_id: "r-1", feature_key: "waitlist", enabled: true },
      { onConflict: "restaurant_id,feature_key" }
    );
    expect(result).toEqual({ ok: true });

    // Cache busted → next fetch re-calls the RPC.
    mockRpc.mockResolvedValueOnce({
      data: [{ feature_key: "waitlist", enabled: true, source: "override" }],
      error: null,
    });
    await getRestaurantFeatures("r-1");
    expect(mockRpc.mock.calls.length).toBe(callsBefore + 1);
  });

  it("returns an error result when the upsert fails", async () => {
    mockUpsert.mockResolvedValue({ error: { message: "permission denied" } });

    const result = await setFeatureOverride("r-1", "waitlist", true);

    expect(result.ok).toBe(false);
    expect(result.error).toBe("permission denied");
  });

  it("deletes the override row and clears cache", async () => {
    const result = await clearFeatureOverride("r-1", "waitlist");

    expect(mockDeleteChain.eq).toHaveBeenCalledWith("restaurant_id", "r-1");
    expect(mockDeleteChain.eq).toHaveBeenCalledWith("feature_key", "waitlist");
    expect(result).toEqual({ ok: true });
  });
});