import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';
import { useNavigate } from 'react-router-dom';
import { specialEventApi } from '@/api/specialEvent';
import { SpecialEventBooking } from './SpecialEventBooking';

// Stable mock user defined INSIDE the factory (outer refs hit TDZ from jest hoisting).
jest.mock('@/hooks/use-auth', () => ({
  useAuth: jest.fn(() => ({
    user: { id: 'test-user-id', email: 'test@example.com' },
    loading: false,
  })),
}));

jest.mock('react-router-dom', () => ({
  useNavigate: jest.fn(() => jest.fn()),
}));

jest.mock('@/api/specialEvent', () => ({
  specialEventApi: {
    create: jest.fn(),
  },
}));

jest.mock('@/components/payment/PaymentModal', () => ({
  PaymentModal: ({ open, specialEventId }: { open: boolean; specialEventId?: string }) =>
    open ? <div data-testid="payment-modal" data-special-event-id={specialEventId ?? ''} /> : null,
}));

const mockedUseAuth = useAuth as jest.Mock;
const mockedCreate = specialEventApi.create as jest.Mock;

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
    // Modal must not open on failure.
    expect(screen.queryByTestId('payment-modal')).not.toBeInTheDocument();
    errorToast.mockRestore();
  });
});