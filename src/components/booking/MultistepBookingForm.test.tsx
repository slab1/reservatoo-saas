import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';
import { tableApi } from '@/api/table';
import { reservationApi } from '@/api/reservation';
import { NotificationService } from '@/services/notification-service';
import { supabase } from '@/integrations/supabase/client';
import MultistepBookingForm from './MultistepBookingForm';

// Stable mock user defined INSIDE the factory (outer refs hit TDZ from jest hoisting).
jest.mock('@/hooks/use-auth', () => ({
  useAuth: jest.fn(() => ({
    user: { id: 'test-user-id', email: 'test@example.com' },
    loading: false,
  })),
}));

// Stable navigate mock: the factory only *creates* the callback lazily, so the
// outer const is initialized by the time the component calls useNavigate().
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  useNavigate: jest.fn(() => mockNavigate),
}));

jest.mock('@/api/table', () => ({
  tableApi: {
    getAvailableTablesEnhanced: jest.fn(),
    getByRestaurantId: jest.fn(),
  },
}));

jest.mock('@/api/reservation', () => ({
  reservationApi: {
    create: jest.fn(),
  },
}));

jest.mock('@/services/notification-service', () => ({
  NotificationService: {
    sendBookingNotifications: jest.fn(),
  },
}));

// Overrides the global supabase mock from src/test/setup.ts with a chainable
// query builder that is table-aware (payments queries resolve at .limit()).
const supabaseState = {
  payments: { data: [] as any[], error: null },
};
jest.mock('@/integrations/supabase/client', () => ({
  supabase: { from: jest.fn() },
}));

// Child steps are mocked so the test drives the state machine, not Radix UI.
jest.mock('./DateTimeStep', () => ({
  DateTimeStep: () => <div data-testid="datetime-step" />,
}));
jest.mock('./PartyDetailsStep', () => ({
  PartyDetailsStep: () => <div data-testid="party-step" />,
}));
jest.mock('./TableSelectionStep', () => ({
  TableSelectionStep: () => <div data-testid="table-step" />,
}));
jest.mock('./ConfirmReservationStep', () => ({
  ConfirmReservationStep: () => <div data-testid="confirm-step" />,
}));
jest.mock('../payment/StripePaymentForm', () => ({
  StripePaymentForm: () => <div data-testid="stripe-form" />,
}));

const mockedUseAuth = useAuth as jest.Mock;
const mockedFrom = supabase.from as jest.Mock;

const availableTable = {
  id: 't1',
  restaurant_id: 'r1',
  table_number: 'T1',
  capacity: 4,
  is_available: true,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const restaurantWithDeposit = {
  id: 'r1',
  name: 'Test Restaurant',
  settings: { deposit_amount: 25 },
} as any;

/** Seed a draft at the review step (step 4) so the component restores directly
 *  to the submit button (same code path a returning user hits). */
const seedDraftToReviewStep = (restaurantId: string) => {
  sessionStorage.setItem(`booking_state_${restaurantId}`, JSON.stringify({
    step: 4,
    date: new Date('2026-12-25T19:00:00').toISOString(),
    time: '19:00',
    guests: '4',
    specialRequests: '',
    selectedTable: 't1',
    selectedCombinationId: null,
    restaurantId,
  }));
};

/** Seed a draft at the party-details step (step 2) to exercise nextStep. */
const seedDraftToStep2 = (restaurantId: string) => {
  sessionStorage.setItem(`booking_state_${restaurantId}`, JSON.stringify({
    step: 2,
    date: new Date('2026-12-25T19:00:00').toISOString(),
    time: '19:00',
    guests: '4',
    specialRequests: '',
    selectedTable: null,
    selectedCombinationId: null,
    restaurantId,
  }));
};

const renderForm = (restaurantId = 'restaurant-A') =>
  render(
    <MultistepBookingForm
      locationId="loc-1"
      restaurantId={restaurantId}
      restaurantName="Test Restaurant"
      restaurant={restaurantWithDeposit}
    />
  );

beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  supabaseState.payments = { data: [], error: null };
  (tableApi.getAvailableTablesEnhanced as jest.Mock).mockResolvedValue([availableTable]);
  (tableApi.getByRestaurantId as jest.Mock).mockResolvedValue([availableTable]);
  (reservationApi.create as jest.Mock).mockResolvedValue({ id: 'res-1', status: 'pending' });
  (NotificationService.sendBookingNotifications as jest.Mock).mockResolvedValue(undefined);
  mockedFrom.mockImplementation((table: string) => {
    const query: any = {
      select: jest.fn(() => query),
      eq: jest.fn(() => query),
      order: jest.fn(() => query),
      update: jest.fn(() => query),
      insert: jest.fn(() => query),
      limit: jest.fn(() => (table === 'payments' ? Promise.resolve(supabaseState.payments) : query)),
      maybeSingle: jest.fn(() => Promise.resolve({ data: null, error: null })),
      single: jest.fn(() => Promise.resolve({ data: null, error: null })),
    };
    return query;
  });
});

describe('MultistepBookingForm submit flow', () => {
  it('H2: does not create a second reservation when resubmitting with an existing reservationId', async () => {
    mockedUseAuth.mockReturnValue({
      user: { id: 'test-user-id', email: 'test@example.com' },
      loading: false,
    });
    seedDraftToReviewStep('restaurant-A');

    const { rerender } = renderForm('restaurant-A');
    // Restored to the review step.
    expect(await screen.findByTestId('confirm-step')).toBeInTheDocument();

    // First submit creates the reservation and moves to the payment step.
    fireEvent.click(screen.getByRole('button', { name: /go to payment/i }));
    await waitFor(() => {
      expect(reservationApi.create).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByTestId('stripe-form')).toBeInTheDocument();

    // Simulate navigating back to the review step (e.g., browser back) and
    // resubmitting: the reservationId already exists → no second creation.
    seedDraftToReviewStep('restaurant-B');
    rerender(
      <MultistepBookingForm
        locationId="loc-1"
        restaurantId="restaurant-B"
        restaurantName="Test Restaurant"
        restaurant={restaurantWithDeposit}
      />
    );
    expect(await screen.findByTestId('confirm-step')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /go to payment/i }));

    await waitFor(() => {
      expect(reservationApi.create).toHaveBeenCalledTimes(1); // no second reservation
    });
    // Straight back to the payment step.
    expect(await screen.findByTestId('stripe-form')).toBeInTheDocument();
  });

  it('C1: goes straight to confirmation when a succeeded payment already exists on resubmit', async () => {
    mockedUseAuth.mockReturnValue({
      user: { id: 'test-user-id', email: 'test@example.com' },
      loading: false,
    });
    // A succeeded payment already exists for the reservation.
    supabaseState.payments = { data: [{ id: 'pay-1' }], error: null };
    seedDraftToReviewStep('restaurant-A');

    const { rerender } = renderForm('restaurant-A');
    expect(await screen.findByTestId('confirm-step')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /go to payment/i }));
    await waitFor(() => {
      expect(reservationApi.create).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByTestId('stripe-form')).toBeInTheDocument();

    // Resubmit: already paid → skip payment, straight to confirmation.
    seedDraftToReviewStep('restaurant-B');
    rerender(
      <MultistepBookingForm
        locationId="loc-1"
        restaurantId="restaurant-B"
        restaurantName="Test Restaurant"
        restaurant={restaurantWithDeposit}
      />
    );
    expect(await screen.findByTestId('confirm-step')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /go to payment/i }));

    await waitFor(() => {
      expect(reservationApi.create).toHaveBeenCalledTimes(1);
    });
    // Step 6 renders "Reservation Confirmed!" twice (CardTitle + body heading),
    // so match all occurrences; the confirmation screen's distinctive action
    // button proves we landed on confirmation, not the payment step.
    expect((await screen.findAllByText(/Reservation Confirmed!/i)).length).toBeGreaterThanOrEqual(1);
    expect(await screen.findByRole('button', { name: /view reservation details/i })).toBeInTheDocument();
    expect(screen.queryByTestId('stripe-form')).not.toBeInTheDocument();
  });

  it('L3: does not advance to the table step when the availability check fails', async () => {
    mockedUseAuth.mockReturnValue({
      user: { id: 'test-user-id', email: 'test@example.com' },
      loading: false,
    });
    (tableApi.getAvailableTablesEnhanced as jest.Mock).mockRejectedValue(new Error('Network error'));
    seedDraftToStep2('restaurant-A');

    renderForm('restaurant-A');
    // Restored to the party-details step.
    expect(await screen.findByTestId('party-step')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^next$/i }));

    await waitFor(() => {
      expect(tableApi.getAvailableTablesEnhanced).toHaveBeenCalled();
    });
    // L3: stay on the current step — the table step must NOT render.
    expect(screen.getByTestId('party-step')).toBeInTheDocument();
    expect(screen.queryByTestId('table-step')).not.toBeInTheDocument();
  });
});