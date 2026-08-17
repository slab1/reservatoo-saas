import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { MemoryRouter } from "react-router-dom";
import Contact from "./Contact";

const mockSubmit = jest.fn();

jest.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: null }),
}));

jest.mock("sonner", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

jest.mock("@/components/seo/SEO", () => ({
  SEO: () => null,
}));

jest.mock("@/api/contact", () => ({
  contactApi: { submit: (...args: any[]) => mockSubmit(...args) },
}));

// Only used when ?restaurant= is present (name resolution).
jest.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          maybeSingle: jest.fn(() =>
            Promise.resolve({ data: { name: "Test Bistro" }, error: null })
          ),
        })),
      })),
    })),
  },
}));

jest.mock("lucide-react", () => {
  const React = require("react");
  const icon = () => React.createElement("span", null);
  return {
    MapPin: icon,
    Phone: icon,
    Mail: icon,
    Clock: icon,
    Send: icon,
    Loader2: icon,
  };
});

// Lightweight UI mocks (Input/Label/Textarea/Button/Card/Badge/Alert/Select)
jest.mock("@/components/ui/input", () => {
  const React = require("react");
  return { Input: (p: any) => React.createElement("input", p) };
});
jest.mock("@/components/ui/label", () => {
  const React = require("react");
  return { Label: (p: any) => React.createElement("label", p) };
});
jest.mock("@/components/ui/textarea", () => {
  const React = require("react");
  return { Textarea: (p: any) => React.createElement("textarea", p) };
});
jest.mock("@/components/ui/button", () => {
  const React = require("react");
  return {
    Button: ({ children, onClick, disabled, type, ...props }: any) =>
      React.createElement("button", { onClick, disabled, type, ...props }, children),
  };
});
jest.mock("@/components/ui/card", () => {
  const React = require("react");
  const div = (p: any) => React.createElement("div", null, p.children);
  return {
    Card: div,
    CardContent: div,
    CardDescription: div,
    CardHeader: div,
    CardTitle: div,
  };
});
jest.mock("@/components/ui/badge", () => {
  const React = require("react");
  return { Badge: (p: any) => React.createElement("span", null, p.children) };
});
jest.mock("@/components/ui/alert", () => {
  const React = require("react");
  return {
    Alert: (p: any) => React.createElement("div", null, p.children),
    AlertDescription: (p: any) => React.createElement("div", null, p.children),
  };
});
jest.mock("@/components/ui/select", () => {
  const React = require("react");
  return {
    Select: ({ children }: any) => React.createElement("div", null, children),
    SelectTrigger: ({ children }: any) => React.createElement("div", null, children),
    SelectValue: () => React.createElement("span", null),
    SelectContent: ({ children }: any) => React.createElement("div", null, children),
    SelectItem: ({ children }: any) => React.createElement("div", null, children),
  };
});

const renderWithRouter = (ui: React.ReactElement, initialEntries = ["/contact"]) =>
  render(<MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>);

const fillForm = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(screen.getByLabelText(/name/i), "Ada Lovelace");
  await user.type(screen.getByLabelText(/email/i), "ada@test.dev");
  await user.type(screen.getByLabelText(/subject/i), "Table for two");
  await user.type(screen.getByLabelText(/message/i), "Can we book a window seat?");
};

describe("Contact Page", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSubmit.mockResolvedValue({
      id: "",
      name: "Ada Lovelace",
      email: "ada@test.dev",
      subject: "Table for two",
      message: "Can we book a window seat?",
      type: "general",
      status: "new",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  });

  it("should render the contact form with all fields", () => {
    renderWithRouter(<Contact />);

    expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/subject/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/message/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /send message/i })).toBeInTheDocument();
  });

  it("should block empty submissions (native required validation + API backstop)", async () => {
    // All fields carry `required`, so jsdom's constraint validation blocks the
    // submit before onSubmit runs — nothing (API or toast) should fire.
    const user = userEvent.setup();
    renderWithRouter(<Contact />);

    await user.click(screen.getByRole("button", { name: /send message/i }));

    expect(mockSubmit).not.toHaveBeenCalled();
    const { toast } = require("sonner");
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("should submit with type 'general' and show success toast", async () => {
    const user = userEvent.setup();
    renderWithRouter(<Contact />);
    await fillForm(user);

    await user.click(screen.getByRole("button", { name: /send message/i }));

    await waitFor(() => {
      expect(mockSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Ada Lovelace",
          email: "ada@test.dev",
          type: "general",
          restaurant_id: null,
        })
      );
    });
    const { toast } = require("sonner");
    expect(toast.success).toHaveBeenCalledWith(
      "Message sent successfully! We'll get back to you soon."
    );
  });

  it("should show an error toast when submission fails", async () => {
    mockSubmit.mockResolvedValueOnce(null);
    const user = userEvent.setup();
    renderWithRouter(<Contact />);
    await fillForm(user);

    await user.click(screen.getByRole("button", { name: /send message/i }));

    const { toast } = require("sonner");
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Failed to send message. Please try again.");
    });
  });

  it("should route a ?restaurant= message to the restaurant (type + restaurant_id)", async () => {
    const user = userEvent.setup();
    renderWithRouter(<Contact />, ["/contact?restaurant=abc-123"]);

    // Restaurant name context should resolve and render
    await waitFor(() => {
      expect(screen.getByText(/Test Bistro/)).toBeInTheDocument();
    });

    await fillForm(user);
    await user.click(screen.getByRole("button", { name: /send message/i }));

    await waitFor(() => {
      expect(mockSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "restaurant",
          restaurant_id: "abc-123",
        })
      );
    });
    const { toast } = require("sonner");
    expect(toast.success).toHaveBeenCalledWith(
      "Message sent to Test Bistro! The restaurant will get back to you soon."
    );
  });
});