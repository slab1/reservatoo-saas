import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';
import { useNavigate } from 'react-router-dom';
import { specialEventApi } from '@/api/specialEvent';
import { supabase } from '@/integrations/supabase/client';
import { SpecialEventBooking } from './SpecialEventBooking';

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

jest.mock('@/api/specialEvent', () => ({
  specialEventApi: {
    create: jest.fn(),
  },
}));

// Overrides the global supabase mock from src/test/setup.ts with a chainable
// query builder that is table-aware (payments queries resolve at .limit()).
const supabaseState = {
  payments: { data: [] as any[], error: null },
  maybeSingle: { data: null as any, error: null },
};
const supabaseMocks = {
  specialEventsUpdate: null as jest.Mock | null,
};
jest.mock('@/integrations/supabase/client', () => ({
  supabase: { from: jest.fn() },
}));

// Mock renders the modal shell always (so tests can drive onSuccess directly)
// and exposes the bound specialEventId for assertions.
jest.mock('@/components/payment/PaymentModal', () => ({
  PaymentModal: ({ open, onSuccess, specialEventId }: any) => (
    <div data-testid="payment-modal" data-special-event-id={specialEventId ?? ''}>
      <button type="button" onClick={() => onSuccess?.()}>mock-confirm-payment</button>
    </div>
  ),
}));

const mockedUseAuth = useAuth as jest.Mock;
const mockedCreate = specialEventApi.create as jest.Mock;
const mockedFrom = supabase.from as jest.Mock;

const restaurant = {
  id: 'test-restaurant-id',
  name: 'Test Restaurant',
  price: '$$',
  locations: [{ id: 'test-location-id', address: '123 Test St', city: 'Test' }],
};

/** Seed a complete draft so the component restores directly to the review step
 *  (same code path a returning user hits; avoids driving Radix Calendar/Select). */
const seedDraftToReviewStep = (restaurantId = 'test-restaurant-id') => {
  sessionStorage.setItem(`special_event_state_${restaurantId}`, JSON.stringify({
    currentStep: 4,
    eventType: 'wedding',
    guestCount: '30',
    eventDate: new Date('2026-12-25T19:00:00').toISOString(),
    eventTime: '19:00',
    contactName: 'John Doe',
    contactEmail: 'john@test.com',
    contactPhone: '+1234567890',
    eventDetails: 'Winter wonderland theme',
    dietaryRequirements: 'None',
  }));
};

beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  supabaseState.payments = { data: [], error: null };
  supabaseState.maybeSingle = { data: null, error: null };
  supabaseMocks.specialEventsUpdate = null;
  mockedFrom.mockImplementation((table: string) => {
    const query: any = {
      select: jest.fn(() => query),
      eq: jest.fn(() => query),
      order: jest.fn(() => query),
      update: jest.fn(() => query),
      insert: jest.fn(() => query),
      limit: jest.fn(() => (table === 'payments' ? Promise.resolve(supabaseState.payments) : query)),
      maybeSingle: jest.fn(() => Promise.resolve(supabaseState.maybeSingle)),
      single: jest.fn(() => Promise.resolve(supabaseState.maybeSingle)),
    };
    if (table === 'special_events') {
      supabaseMocks.specialEventsUpdate = query.update;
    }
    return query;
  });
});

describe('SpecialEventBooking submit flow', () => {
  it('restores a draft at the review step and passes specialEventId to the payment modal', async () => {
    mockedUseAuth.mockReturnValue({
      user: { id: 'test-user-id', email: 'test@example.com' },
      loading: false,
    });
    mockedCreate.mockResolvedValue({ id: 'special-event-1' });
    sessionStorage.setItem('__seeded__', '1');
    seedDraftToReviewStep();

    render(<SpecialEventBooking restaurantId="test-restaurant-id" restaurant={restaurant as any} />);

    // Restored draft lands on the review step.
    expect(await screen.findByText(/Review your event/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /submit & pay/i }));

    await waitFor(() => {
      expect(mockedCreate).toHaveBeenCalledTimes(1);
    });
    expect(mockedCreate.mock.calls[0][0]).toMatchObject({
      restaurant_id: 'test-restaurant-id',
      user_id: 'test-user-id',
      status: 'pending',
      payment_status: 'unpaid',
    });

    // The C1 root: the payment modal must receive specialEventId (not reservationId).
    await waitFor(() => {
      const modal = screen.getByTestId('payment-modal');
      expect(modal).toBeInTheDocument();
      expect(modal.getAttribute('data-special-event-id')).toBe('special-event-1');
    });
  });

  it('does NOT create a duplicate record on rapid double-submit', async () => {
    mockedUseAuth.mockReturnValue({
      user: { id: 'test-user-id', email: 'test@example.com' },
      loading: false,
    });
    mockedCreate.mockResolvedValue({ id: 'ev-event-2' });
    seedDraftToReviewStep();

    render(<SpecialEventBooking restaurantId="test-restaurant-id" restaurant={restaurant as any} />);
    expect(await screen.findByText(/Review your event/i)).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: /submit & pay/i });
    // Two synchronous clicks before any state update renders: the ref lock must
    // swallow the second create.
    fireEvent.click(submitBtn);
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockedCreate).toHaveBeenCalledTimes(1);
    });
  });

  it('shows submission toast on create failure (create returns null)', async () => {
    mockedUseAuth.mockReturnValue({
      user: { id: 'test-user-id', email: 'test@example.com' },
      loading: false,
    });
    mockedCreate.mockResolvedValue(null);
    const errorToast = jest.spyOn(toast, 'error').mockImplementation(() => '' as any);
    seedDraftToReviewStep();

    render(<SpecialEventBooking restaurantId="test-restaurant-id" restaurant={restaurant as any} />);
    expect(await screen.findByText(/Review your event/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /submit & pay/i }));

    await waitFor(() => {
      expect(errorToast).toHaveBeenCalledWith('Failed to submit event request');
    });
    // No event was created → the payment modal must not render at all
    // (SpecialEventBooking only opens it after a successful create).
    expect(screen.queryByTestId('payment-modal')).not.toBeInTheDocument();
    errorToast.mockRestore();
  });

  it('confirmation failure after payment shows honest error and does NOT navigate', async () => {
    mockedUseAuth.mockReturnValue({
      user: { id: 'test-user-id', email: 'test@example.com' },
      loading: false,
    });
    mockedCreate.mockResolvedValue({ id: 'special-event-1' });
    const errorToast = jest.spyOn(toast, 'error').mockImplementation(() => '' as any);
    const successToast = jest.spyOn(toast, 'success').mockImplementation(() => '' as any);
    seedDraftToReviewStep();

    render(<SpecialEventBooking restaurantId="test-restaurant-id" restaurant={restaurant as any} />);
    expect(await screen.findByText(/Review your event/i)).toBeInTheDocument();

    // Submit creates the event and opens the payment modal (createdEventId set).
    fireEvent.click(screen.getByRole('button', { name: /submit & pay/i }));
    await waitFor(() => {
      expect(mockedCreate).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByTestId('payment-modal')).toBeInTheDocument();

    // The deposit charge succeeded but the DB confirmation fails: make the
    // special_events UPDATE return an error (chainable so .eq() resolves it).
    // Override from() so the failure applies to whichever query object the
    // component builds when it runs the confirmation update (from() creates a
    // fresh query per call, so wiring the shared mock would be clobbered).
    const originalFrom = mockedFrom.getMockImplementation()!;
    mockedFrom.mockImplementation((table: string) => {
      const query = originalFrom(table);
      if (table === 'special_events') {
        query.update = jest.fn(() => ({
          eq: jest.fn(() => Promise.resolve({ error: { message: 'db unavailable' } })),
        }));
      }
      return query;
    });

    // Confirm in the modal → handlePaymentCompleted → update fails.
    fireEvent.click(screen.getByRole('button', { name: /mock-confirm-payment/i }));

    await waitFor(() => {
      // toast.error(message, { description }) — the honest-error message is the
      // first argument; the second is the options object.
      expect(errorToast).toHaveBeenCalledWith(
        expect.stringContaining('couldn\'t update your event status'),
        expect.anything()
      );
    });
    // H1: no fake success, no navigation.
    expect(successToast).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
    errorToast.mockRestore();
    successToast.mockRestore();
  });

  it('C1: skips payment and confirms directly when a succeeded payment already exists', async () => {
    mockedUseAuth.mockReturnValue({
      user: { id: 'test-user-id', email: 'test@example.com' },
      loading: false,
    });
    mockedCreate.mockResolvedValue({ id: 'special-event-1' });
    // A succeeded payment already exists for the event.
    supabaseState.payments = { data: [{ id: 'pay-1' }], error: null };
    const successToast = jest.spyOn(toast, 'success').mockImplementation(() => '' as any);
    seedDraftToReviewStep();

    render(<SpecialEventBooking restaurantId="test-restaurant-id" restaurant={restaurant as any} />);
    expect(await screen.findByText(/Review your event/i)).toBeInTheDocument();

    // First submit creates the event and opens the payment modal.
    fireEvent.click(screen.getByRole('button', { name: /submit & pay/i }));
    await waitFor(() => {
      expect(mockedCreate).toHaveBeenCalledTimes(1);
    });

    // Resubmit: a succeeded payment exists → confirm directly, no new charge.
    fireEvent.click(screen.getByRole('button', { name: /submit & pay/i }));

    await waitFor(() => {
      // No duplicate event record.
      expect(mockedCreate).toHaveBeenCalledTimes(1);
      // Confirmation ran (special_events status update) instead of reopening
      // the modal for a second charge.
      expect(supabaseMocks.specialEventsUpdate).toHaveBeenCalled();
    });
    expect(successToast).toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalled();
    successToast.mockRestore();
  });
});