import { render, screen, fireEvent } from '@testing-library/react';
import { TableSelectionStep } from './TableSelectionStep';
import { Table } from '@/api/types';

// TableSelector renders table options; a light mock keeps the test focused on
// TableSelectionStep's state machine (empty / error / options).
jest.mock('./TableSelector', () => ({
  TableSelector: () => <div data-testid="table-selector" />,
}));

const table = (overrides: Partial<Table>): Table => ({
  id: 't1',
  restaurant_id: 'r1',
  table_number: 'T1',
  capacity: 4,
  is_available: true,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  ...overrides,
});

const baseProps = {
  selectedTable: null as string | null,
  setSelectedTable: jest.fn(),
  checkAvailability: jest.fn().mockResolvedValue(undefined),
};

afterEach(() => jest.clearAllMocks());

describe('TableSelectionStep', () => {
  it('shows the loading skeleton while a check is in flight', () => {
    render(<TableSelectionStep {...baseProps} isSubmitting={true} />);
    expect(document.querySelectorAll('.animate-pulse').length).toBeGreaterThan(0);
    expect(screen.queryByText('No Tables Available')).not.toBeInTheDocument();
  });

  it('renders the red error card with Try Again when availabilityError is set', async () => {
    const retry = jest.fn().mockResolvedValue(undefined);
    render(
      <TableSelectionStep
        {...baseProps}
        availabilityError="Failed to check table availability. Please try again."
        checkAvailability={retry}
      />
    );

    expect(screen.getByText("Couldn't Check Availability")).toBeInTheDocument();
    expect(screen.getByText(/Failed to check table availability/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('shows the empty amber card when there are no tables or combinations (and no error)', () => {
    render(<TableSelectionStep {...baseProps} />);
    expect(screen.getByText('No Tables Available')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /check again/i })).toBeInTheDocument();
  });

  it('renders the TableSelector when tables are available', () => {
    render(<TableSelectionStep {...baseProps} availableTables={[table({})]} />);
    expect(screen.getByTestId('table-selector')).toBeInTheDocument();
    expect(screen.getByText('1 options available')).toBeInTheDocument();
  });

  it('renders the TableSelector when only combinations are available (combos-only edge case)', () => {
    render(
      <TableSelectionStep
        {...baseProps}
        availableCombinations={[{ id: 'c1', capacity: 8, is_combination: true, table_ids: ['t1', 't2'] }]}
      />
    );
    expect(screen.getByTestId('table-selector')).toBeInTheDocument();
    expect(screen.getByText('1 options available')).toBeInTheDocument();
  });

  it('auto-checks availability on mount when there are no tables and no error', () => {
    render(<TableSelectionStep {...baseProps} />);
    expect(baseProps.checkAvailability).toHaveBeenCalledTimes(1);
  });

  it('does NOT auto-check when a previous check failed (must be retried explicitly)', () => {
    render(<TableSelectionStep {...baseProps} availabilityError="Some failure" />);
    expect(baseProps.checkAvailability).not.toHaveBeenCalled();
  });

  it('Refresh button re-runs the check when options exist', async () => {
    render(<TableSelectionStep {...baseProps} availableTables={[table({})]} />);
    fireEvent.click(screen.getByRole('button', { name: /refresh/i }));
    // Once on mount (auto-check, even with data? no — auto-check only fires when
    // count is 0, so the only call here is the Refresh click).
    expect(baseProps.checkAvailability).toHaveBeenCalledTimes(1);
  });
});