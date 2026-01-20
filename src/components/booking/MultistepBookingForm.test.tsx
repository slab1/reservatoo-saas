import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import MultistepBookingForm from "./MultistepBookingForm";
import { supabase } from "@/integrations/supabase/client";
import { BrowserRouter, useNavigate } from "react-router-dom";
import { tableApi } from "@/api/table";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";

// Mock useNavigate
const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

// Mock useAuth
jest.mock("@/hooks/use-auth", () => ({
  useAuth: jest.fn(() => ({
    user: { id: "test-user-id", email: "test@example.com" },
    loading: false,
  })),
}));

// Mock sonner toast
jest.mock("sonner", () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
    info: jest.fn(),
  },
}));

// Mock tableApi
jest.mock("@/api/table", () => ({
  tableApi: {
    getAvailableTables: jest.fn(),
    getByRestaurantId: jest.fn(),
  },
}));

// Mock Supabase
jest.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: jest.fn(() => ({
      insert: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: null, error: null }),
      delete: jest.fn().mockReturnThis(),
      update: jest.fn().mockReturnThis(),
      gte: jest.fn().mockReturnThis(),
      lte: jest.fn().mockReturnThis(),
    })),
    auth: {
      getUser: jest.fn().mockResolvedValue({ data: { user: { id: "test-user-id" } }, error: null }),
    },
    functions: {
      invoke: jest.fn().mockResolvedValue({ data: { clientSecret: "test-client-secret" }, error: null }),
    },
  },
}));



// Mock UI components
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, onValueChange, defaultValue }: any) => (
    <select 
      onChange={(e) => onValueChange(e.target.value)} 
      defaultValue={defaultValue}
      data-testid="mock-select"
    >
      <option value="">Select...</option>
      {children}
    </select>
  ),
  SelectTrigger: ({ children }: any) => <>{children}</>,
  SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
  SelectContent: ({ children }: any) => <>{children}</>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
}));

jest.mock("@/components/ui/calendar", () => ({
  Calendar: ({ onSelect, selected }: any) => (
    <div data-testid="mock-calendar">
      <button onClick={() => onSelect(new Date("2026-12-25"))}>Select Dec 25</button>
      <button onClick={() => onSelect(new Date("2026-12-26"))}>Select Dec 26</button>
      <button onClick={() => onSelect(new Date("2020-01-01"))}>Select Past Date</button>
    </div>
  ),
}));

jest.mock("./GuestSelector", () => ({
  GuestSelector: ({ guests, setGuests }: any) => (
    <select data-testid="guest-selector" value={guests} onChange={(e) => setGuests(e.target.value)}>
      <option value="1">1 person</option>
      <option value="2">2 people</option>
      <option value="3">3 people</option>
      <option value="4">4 people</option>
    </select>
  ),
}));

jest.mock("./SpecialRequestsField", () => ({
  SpecialRequestsField: ({ specialRequests, setSpecialRequests }: any) => (
    <textarea 
      data-testid="special-requests" 
      value={specialRequests} 
      onChange={(e) => setSpecialRequests(e.target.value)}
      placeholder="Any special requests?"
    />
  ),
}));

jest.mock("./TableSelectionStep", () => ({
  TableSelectionStep: ({ availableTables, selectedTable, setSelectedTable }: any) => (
    <div>
      <h3>Table Selection</h3>
      <div data-testid="table-selection">
        {availableTables.map((table: any) => (
          <button 
            key={table.id} 
            onClick={() => setSelectedTable(table.id)}
            data-testid={`table-${table.table_number}`}
          >
            Table {table.table_number} (Capacity: {table.capacity})
          </button>
        ))}
      </div>
    </div>
  ),
}));

jest.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: any) => <>{children}</>,
  PopoverTrigger: ({ children }: any) => <>{children}</>,
  PopoverContent: ({ children }: any) => <>{children}</>,
}));

jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div className="card">{children}</div>,
  CardHeader: ({ children }: any) => <div className="card-header">{children}</div>,
  CardTitle: ({ children }: any) => <h3 className="card-title">{children}</h3>,
  CardDescription: ({ children }: any) => <p className="card-description">{children}</p>,
  CardContent: ({ children }: any) => <div className="card-content">{children}</div>,
}));

jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children }: any) => <span className="badge">{children}</span>,
}));

const renderWithRouter = (ui: React.ReactElement) => {
  return render(ui, { wrapper: BrowserRouter });
};

describe("MultistepBookingForm", () => {
  const user = userEvent.setup();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const mockRestaurant = {
    id: "test-restaurant-id",
    name: "Test Restaurant",
    description: "Test description",
    cuisine_type: "Italian",
    price_range: "$$",
    seating_capacity: 100,
    opening_hours: {
      monday: { open: "09:00", close: "22:00" },
      tuesday: { open: "09:00", close: "22:00" },
      wednesday: { open: "09:00", close: "22:00" },
      thursday: { open: "09:00", close: "22:00" },
      friday: { open: "09:00", close: "23:00" },
      saturday: { open: "09:00", close: "23:00" },
      sunday: { open: "10:00", close: "21:00" },
    },
  };

  const defaultProps = {
    locationId: "test-location-id",
    restaurantId: "test-restaurant-id",
    restaurantName: "Test Restaurant",
    restaurant: mockRestaurant,
  };

  const mockTables = [
    {
      id: "table-1",
      table_number: "1",
      capacity: 2,
      location_id: "test-location-id",
      is_available: true,
    },
    {
      id: "table-2", 
      table_number: "2",
      capacity: 4,
      location_id: "test-location-id",
      is_available: true,
    },
  ];

  it("renders the first step (date and time selection) correctly", () => {
    renderWithRouter(
      <MultistepBookingForm 
        {...defaultProps}
      />
    );
    
    expect(screen.getByText(/Select Date and Time/i)).toBeInTheDocument();
    expect(screen.getByTestId("mock-calendar")).toBeInTheDocument();
  });

  it("completes the full booking flow successfully", async () => {
    const user = userEvent.setup();
    
    // Mock successful API responses
    const mockSupabase = supabase;
    // tableApi is already imported at the top
    
    // Mock table availability check
    tableApi.getAvailableTables.mockResolvedValue(mockTables);
    tableApi.getByRestaurantId.mockResolvedValue(mockTables);
    
    // Mock reservation creation
    mockSupabase.from.mockImplementation((table: string) => {
      if (table === "reservations") {
        return {
          insert: jest.fn().mockReturnThis(),
          select: jest.fn().mockResolvedValue({
            data: { 
              id: "test-reservation-id",
              customer_id: "test-user-id",
              restaurant_id: "test-restaurant-id",
              table_id: "table-1",
              reservation_date: "2024-02-15",
              reservation_time: "19:00",
              party_size: 2,
              status: "pending",
            },
            error: null,
          }),
          single: jest.fn().mockReturnThis(),
        };
      }
      return {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: null, error: null }),
      };
    });

    renderWithRouter(
      <MultistepBookingForm 
        {...defaultProps}
      />
    );

    // Step 1: Select date and time
    const dateButton = screen.getByText("Select Dec 25");
    await user.click(dateButton);

    const timeSelect = screen.getByTestId("mock-select");
    await user.selectOptions(timeSelect, "19:00");

    const nextButton = screen.getByText(/Next/i);
    await user.click(nextButton);

    // Step 2: Party details
    await waitFor(() => {
      expect(screen.getByText(/Party Details/i)).toBeInTheDocument();
    });

    const guestSelector = await screen.findByTestId("guest-selector");
    await user.selectOptions(guestSelector, "2");

    await user.click(screen.getByText(/Next/i));

    // Step 3: Table selection
    await waitFor(() => {
      expect(screen.getByText(/Table Selection/i)).toBeInTheDocument();
    });

    // Select a table
    const tableButton = await screen.findByTestId("table-1");
    await user.click(tableButton);

    await user.click(screen.getByText(/Next/i));

    // Step 4: Confirmation
    await waitFor(() => {
      expect(screen.getByText(/Confirm Reservation/i)).toBeInTheDocument();
    });

    // Verify reservation details are displayed
    expect(screen.getAllByText(/Test Restaurant/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/December 25, 2026/i)).toBeInTheDocument();
    expect(screen.getByText(/19:00/i)).toBeInTheDocument();
    expect(screen.getByText(/2 guests/i)).toBeInTheDocument();

    // Mock the final reservation creation
    (supabase.from as jest.Mock).mockImplementation(() => ({
      insert: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({
        data: {
          id: "test-reservation-id",
          customer_id: "test-user-id",
          restaurant_id: "test-restaurant-id",
          table_id: "table-1",
          reservation_date: "2026-12-25",
          reservation_time: "19:00",
          party_size: 2,
          status: "pending",
          deposit_required: false,
        },
        error: null,
      }),
    }));

    // Complete the reservation
    const confirmButton = screen.getByText(/Confirm Reservation/i);
    await user.click(confirmButton);

    // Verify that the reservation was created successfully
    await waitFor(() => {
      expect(supabase.from).toHaveBeenCalledWith("reservations");
    });

    // Verify the reservation data was inserted correctly
    const insertCall = (supabase.from as jest.Mock).mock.results.find(
      r => r.value && r.value.insert
    ).value.insert.mock.calls[0][0];
    expect(insertCall).toMatchObject({
      customer_id: "test-user-id",
      restaurant_id: "test-restaurant-id",
      restaurant_location_id: "test-location-id",
      table_id: "table-1",
      reservation_date: "2026-12-25",
      reservation_time: "19:00",
      guest_count: 2,
    });
  });

  it("shows error when user is not authenticated", async () => {
    const user = userEvent.setup();
    
    // Mock no authenticated user
    (useAuth as jest.Mock).mockReturnValue({
      user: null,
      loading: false,
    });

    // Mock successful API responses for table availability
    // tableApi is already imported at the top
    tableApi.getAvailableTables.mockResolvedValue(mockTables);
    tableApi.getByRestaurantId.mockResolvedValue(mockTables);

    renderWithRouter(
      <MultistepBookingForm 
        {...defaultProps}
      />
    );

    // Try to complete the booking flow without being authenticated
    const dateButton = screen.getByText("Select Dec 25");
    await user.click(dateButton);

    const timeSelect = screen.getByTestId("mock-select");
    await user.selectOptions(timeSelect, "19:00");

    // Continue through the steps...
    await user.click(screen.getByText(/Next/i));

    const guestSelector = await screen.findByTestId("guest-selector");
    await user.selectOptions(guestSelector, "2");

    await user.click(screen.getByText(/Next/i));

    // Wait for table selection to load
    await waitFor(() => {
      expect(screen.getByTestId("table-selection")).toBeInTheDocument();
    });

    const tableButton = screen.getByTestId("table-1");
    await user.click(tableButton);

    await user.click(screen.getByText(/Next/i));

    // Try to confirm reservation - should show "Sign in to Book"
    const signInButton = screen.getByText(/Sign in to Book/i);
    await user.click(signInButton);

    // Should redirect to login
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/login', expect.any(Object));
    });
  });

  it("handles table availability errors gracefully", async () => {
    const user = userEvent.setup();

    // Mock the table API to return empty tables
    // tableApi is already imported at the top
    tableApi.getAvailableTables.mockResolvedValue([]);
    tableApi.getByRestaurantId.mockResolvedValue([]);

    renderWithRouter(
      <MultistepBookingForm 
        {...defaultProps}
      />
    );

    // Step 1: Select date and time - use a FUTURE date
    const dateButton = screen.getByText("Select Dec 25");
    await user.click(dateButton);

    const timeSelect = screen.getByTestId("mock-select");
    await user.selectOptions(timeSelect, "19:00");

    await user.click(screen.getByText(/Next/i));

    // Step 2: Select party details
    const guestSelector = await screen.findByTestId("guest-selector");
    await user.selectOptions(guestSelector, "2");

    await user.click(screen.getByText(/Next/i));

    // Should show error about table availability
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("No tables available for the selected time and party size. Please try a different time or date.");
    });
  });

  it("validates required fields before proceeding", async () => {
    const user = userEvent.setup();
    
    renderWithRouter(
      <MultistepBookingForm 
        {...defaultProps}
      />
    );

    // Test: Try to proceed with a past date (past date validation)
    const pastDateButton = screen.getByText("Select Past Date");
    await user.click(pastDateButton);

    const nextButton = screen.getByText(/Next/i);
    await user.click(nextButton);

    // Should show validation error for past date/time and stay on step 1
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Please select a future date and time");
    });

    // Verify we're still on step 1
    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();
  });
});