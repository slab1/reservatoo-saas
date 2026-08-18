import {
  APP_LOCAL_STORAGE_KEYS,
  clearAppLocalStorage,
  deleteMyAccount,
  exportMyData,
} from "./data-controls";

const mockRpc = jest.fn();
let removeItemSpy: jest.SpyInstance;
let sessionClearSpy: jest.SpyInstance;

jest.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: (...args: any[]) => mockRpc(...args),
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
  // jsdom's real localStorage wins over the setup.ts mock; spy on the
  // Storage prototype so removeItem calls are observable.
  removeItemSpy = jest
    .spyOn(Storage.prototype, "removeItem")
    .mockImplementation(() => {});
  // Same for sessionStorage — sessionStorage.clear() runs on deletion.
  sessionClearSpy = jest
    .spyOn(Storage.prototype, "clear")
    .mockImplementation(() => {});
});

afterEach(() => {
  removeItemSpy.mockRestore();
  sessionClearSpy.mockRestore();
});

describe("data-controls service", () => {
  describe("exportMyData", () => {
    it("calls export_my_data with no args and returns the payload", async () => {
      const payload = {
        exported_at: "2026-08-18T10:00:00Z",
        user_id: "user-1",
        profile: { first_name: "Ada" },
        reservations: [],
      };
      mockRpc.mockResolvedValue({ data: payload, error: null });

      const data = await exportMyData();

      expect(mockRpc).toHaveBeenCalledWith("export_my_data");
      expect(data).toEqual(payload);
    });

    it("returns null when the RPC returns no payload", async () => {
      mockRpc.mockResolvedValue({ data: null, error: null });

      const data = await exportMyData();

      expect(data).toBeNull();
    });

    it("throws with the RPC error message on failure", async () => {
      mockRpc.mockResolvedValue({
        data: null,
        error: { message: "permission denied" },
      });

      await expect(exportMyData()).rejects.toThrow("permission denied");
    });
  });

  describe("deleteMyAccount", () => {
    it("calls delete_my_account and maps ok:true", async () => {
      mockRpc.mockResolvedValue({
        data: { ok: true, deleted: true },
        error: null,
      });

      const result = await deleteMyAccount();

      expect(mockRpc).toHaveBeenCalledWith("delete_my_account");
      expect(result).toEqual({ ok: true });
    });

    it("maps a blocked response (snake_case → camelCase) without throwing", async () => {
      mockRpc.mockResolvedValue({
        data: {
          ok: false,
          blocked_restaurants: 2,
          blocked_partner: true,
          message:
            "You still manage 2 restaurant(s) and a partner billing account. Transfer or archive them first.",
        },
        error: null,
      });

      const result = await deleteMyAccount();

      expect(result).toEqual({
        ok: false,
        message:
          "You still manage 2 restaurant(s) and a partner billing account. Transfer or archive them first.",
        blockedRestaurants: 2,
        blockedPartner: true,
      });
    });

    it("treats a null payload without an error as a business failure", async () => {
      mockRpc.mockResolvedValue({ data: null, error: null });

      const result = await deleteMyAccount();

      expect(result.ok).toBe(false);
      expect(result.message).toBe("No response from the server.");
    });

    it("throws on transport error only", async () => {
      mockRpc.mockResolvedValue({
        data: null,
        error: { message: "network error" },
      });

      await expect(deleteMyAccount()).rejects.toThrow("network error");
    });
  });

  describe("clearAppLocalStorage", () => {
    it("removes every app-owned localStorage key", () => {
      clearAppLocalStorage();

      for (const key of APP_LOCAL_STORAGE_KEYS) {
        expect(localStorage.removeItem).toHaveBeenCalledWith(key);
      }
    });

    it("clears sessionStorage (booking drafts, redirect flags, PWA flag)", () => {
      clearAppLocalStorage();

      expect(sessionStorage.clear).toHaveBeenCalledTimes(1);
    });
  });
});
