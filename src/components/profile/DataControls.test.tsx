import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { toast } from "sonner";
import DataControls from "./DataControls";

const mockRpc = jest.fn();
const mockSignOut = jest.fn();
// Stable navigate mock: the factory only *creates* the callback lazily, so the
// outer const is initialized by the time the component calls useNavigate().
const mockNavigate = jest.fn();

jest.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: (...args: any[]) => mockRpc(...args),
    auth: {
      signOut: () => mockSignOut(),
    },
  },
}));

jest.mock("sonner", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock("react-router-dom", () => ({
  useNavigate: jest.fn(() => mockNavigate),
}));

const createObjectURLMock = jest.fn();
const revokeObjectURLMock = jest.fn();
let appendChildSpy: jest.SpyInstance;
let anchorClickSpy: jest.SpyInstance;
let removeItemSpy: jest.SpyInstance;

// jsdom's Blob has no .text(); read through FileReader instead.
const readBlobText = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });

beforeEach(() => {
  jest.clearAllMocks();
  URL.createObjectURL = createObjectURLMock;
  URL.revokeObjectURL = revokeObjectURLMock;
  createObjectURLMock.mockReturnValue("blob:mock-url");
  revokeObjectURLMock.mockImplementation(() => {});
  appendChildSpy = jest.spyOn(document.body, "appendChild");
  anchorClickSpy = jest
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(() => {});
  // jsdom's real localStorage wins over the setup.ts mock; spy on the
  // Storage prototype so removeItem calls from the component are observable.
  removeItemSpy = jest
    .spyOn(Storage.prototype, "removeItem")
    .mockImplementation(() => {});
  mockRpc.mockResolvedValue({ data: null, error: null });
  mockSignOut.mockResolvedValue({ error: null });
});

afterEach(() => {
  appendChildSpy.mockRestore();
  anchorClickSpy.mockRestore();
  removeItemSpy.mockRestore();
});

const exportPayload = {
  exported_at: "2026-08-18T10:00:00Z",
  user_id: "user-1",
  profile: { first_name: "Ada", last_name: "Lovelace" },
  reservations: [],
};

describe("DataControls", () => {
  it("renders the download and delete sections", () => {
    render(<DataControls />);

    expect(screen.getByText(/Download your data/i)).toBeInTheDocument();
    // "Delete my account" appears as both the section heading and the button.
    expect(screen.getAllByText(/Delete my account/i).length).toBeGreaterThan(0);
    expect(
      screen.getByRole("button", { name: /Download my data/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Delete my account/i })
    ).toBeInTheDocument();
  });

  it("downloads a JSON export on success with a dated filename", async () => {
    const user = userEvent.setup();
    mockRpc.mockResolvedValue({ data: exportPayload, error: null });
    render(<DataControls />);

    await user.click(
      screen.getByRole("button", { name: /Download my data/i })
    );

    await waitFor(() => {
      expect(mockRpc).toHaveBeenCalledWith("export_my_data");
    });
    expect(createObjectURLMock).toHaveBeenCalledTimes(1);
    const blob = createObjectURLMock.mock.calls[0][0] as Blob;
    expect(blob.type).toBe("application/json");
    await expect(readBlobText(blob)).resolves.toBe(
      JSON.stringify(exportPayload, null, 2)
    );
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);

    const anchorCall = appendChildSpy.mock.calls.find(
      (call) => call[0] instanceof HTMLAnchorElement
    );
    const anchor = anchorCall?.[0] as HTMLAnchorElement;
    expect(anchor.download).toMatch(/^reservatoo-data-export-\d{4}-\d{2}-\d{2}\.json$/);
    expect(revokeObjectURLMock).toHaveBeenCalledWith("blob:mock-url");
    expect(toast.success).toHaveBeenCalledWith(
      "Your data export is ready — check your downloads."
    );
  });

  it("shows a toast and does not download when the export fails", async () => {
    const user = userEvent.setup();
    mockRpc.mockResolvedValue({
      data: null,
      error: { message: "export unavailable" },
    });
    render(<DataControls />);

    await user.click(
      screen.getByRole("button", { name: /Download my data/i })
    );

    await waitFor(() => {
      expect(anchorClickSpy).not.toHaveBeenCalled();
    });
    expect(createObjectURLMock).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith("export unavailable");
  });

  it("keeps the final delete button disabled until DELETE is typed", async () => {
    const user = userEvent.setup();
    render(<DataControls />);

    await user.click(
      screen.getByRole("button", { name: /Delete my account/i })
    );

    const confirmButton = screen.getByRole("button", {
      name: /Permanently delete my account/i,
    });
    expect(confirmButton).toBeDisabled();

    await user.type(screen.getByLabelText(/Type DELETE to confirm/i), "DELET");
    expect(confirmButton).toBeDisabled();

    await user.type(screen.getByLabelText(/Type DELETE to confirm/i), "E");
    expect(confirmButton).toBeEnabled();
  });

  it("signs out, clears local storage and navigates home on ok:true", async () => {
    const user = userEvent.setup();
    mockRpc.mockResolvedValue({
      data: { ok: true, deleted: true },
      error: null,
    });
    render(<DataControls />);

    await user.click(
      screen.getByRole("button", { name: /Delete my account/i })
    );
    await user.type(
      screen.getByLabelText(/Type DELETE to confirm/i),
      "DELETE"
    );
    await user.click(
      screen.getByRole("button", { name: /Permanently delete my account/i })
    );

    await waitFor(() => {
      expect(mockRpc).toHaveBeenCalledWith("delete_my_account");
    });
    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith("/");
    expect(localStorage.removeItem).toHaveBeenCalledWith(
      "reservatoo:owner:restaurantId"
    );
    expect(localStorage.removeItem).toHaveBeenCalledWith("security-cache");
    expect(toast.success).toHaveBeenCalledWith(
      "Your account and personal data have been deleted."
    );
  });

  it("shows the RPC message and does NOT sign out when deletion is blocked", async () => {
    const user = userEvent.setup();
    mockRpc.mockResolvedValue({
      data: {
        ok: false,
        blocked_restaurants: 2,
        blocked_partner: true,
        message:
          "You still manage 2 restaurant(s) and a partner billing account. Transfer or archive them first, or contact privacy@reservatoo.com for assistance.",
      },
      error: null,
    });
    render(<DataControls />);

    await user.click(
      screen.getByRole("button", { name: /Delete my account/i })
    );
    await user.type(
      screen.getByLabelText(/Type DELETE to confirm/i),
      "DELETE"
    );
    await user.click(
      screen.getByRole("button", { name: /Permanently delete my account/i })
    );

    expect(
      await screen.findByText(/You still manage 2 restaurant/i)
    ).toBeInTheDocument();
    expect(mockSignOut).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
    // The confirmation stays open so the user can transfer/archive and retry.
    expect(
      screen.getByRole("button", { name: /Permanently delete my account/i })
    ).toBeInTheDocument();
  });
});
