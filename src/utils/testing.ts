import { render } from '@testing-library/react';
import { screen, fireEvent, waitFor } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from 'next-themes';
import React from 'react';
import { createMockFn } from './test-setup';

// Test utilities for React Testing Library
export const testUtils = {
  // Custom render function with providers
  renderWithProviders: (
    ui: React.ReactElement,
    options: {
      queryClient?: QueryClient;
      initialRoute?: string;
      theme?: string;
    } = {}
  ) => {
    const {
      queryClient = new QueryClient({
        defaultOptions: {
          queries: { retry: false },
          mutations: { retry: false },
        },
      }),
      initialRoute = '/',
      theme = 'light',
    } = options;

    // Set initial route
    if (initialRoute !== '/') {
      window.history.pushState({}, 'Test page', initialRoute);
    }

    const AllTheProviders = ({ children }: { children: React.ReactNode }) => {
      return React.createElement(
        QueryClientProvider,
        { client: queryClient },
        React.createElement(
          BrowserRouter,
          {},
          React.createElement(
            ThemeProvider,
            { 
              attribute: 'class', 
              defaultTheme: theme,
              children
            },
            children
          )
        )
      );
    };

    return render(ui, { wrapper: AllTheProviders, ...options });
  },

  // User event setup
  setupUser: () => userEvent.setup(),

  // Common test utilities
  findByTestId: (testId: string) => screen.findByTestId(testId),
  getByTestId: (testId: string) => screen.getByTestId(testId),
  queryByTestId: (testId: string) => screen.queryByTestId(testId),

  // Form testing utilities
  fillForm: async (formData: Record<string, string>) => {
    const user = userEvent.setup();
    
    for (const [fieldName, value] of Object.entries(formData)) {
      const field = screen.getByLabelText(new RegExp(fieldName, 'i'));
      await user.clear(field);
      await user.type(field, value);
    }
  },

  // Wait for loading states
  waitForLoadingToFinish: () => 
    waitFor(() => {
      const loadingElement = screen.queryByText(/loading/i);
      if (loadingElement) {
        throw new Error('Still loading');
      }
    }),

  // Mock API responses
  mockApiResponse: (data: any, delay = 0) => 
    new Promise(resolve => setTimeout(() => resolve({ data }), delay)),

  // Error boundary testing
  expectErrorBoundary: () => {
    const errorElement = screen.queryByText(/something went wrong/i);
    if (!errorElement) {
      throw new Error('Error boundary not found');
    }
  },
};

// Mock data generators
export const mockDataGenerators = {
  restaurant: (overrides = {}) => ({
    id: 'test-restaurant-1',
    name: 'Test Restaurant',
    description: 'A test restaurant for testing purposes',
    cuisine: 'Italian',
    rating: 4.5,
    price: '$$',
    image_url: '/test-image.jpg',
    features: 'WiFi, Parking',
    opening_hours: { monday: '9:00-22:00' },
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    admin_id: 'test-admin-1',
    locations: [mockDataGenerators.location()],
    ...overrides,
  }),

  location: (overrides = {}) => ({
    id: 'test-location-1',
    address: '123 Test Street',
    city: 'Test City',
    state: 'Test State',
    zip: '12345',
    phone: '555-0123',
    operating_hours: { monday: '9:00-22:00' },
    ...overrides,
  }),

  reservation: (overrides = {}) => ({
    id: 'test-reservation-1',
    restaurant_id: 'test-restaurant-1',
    user_id: 'test-user-1',
    party_size: 4,
    date: '2024-12-25',
    time: '19:00',
    status: 'confirmed',
    special_requests: 'Window seat please',
    created_at: '2024-01-01T00:00:00Z',
    ...overrides,
  }),

  user: (overrides = {}) => ({
    id: 'test-user-1',
    email: 'test@example.com',
    first_name: 'Test',
    last_name: 'User',
    phone: '555-0123',
    created_at: '2024-01-01T00:00:00Z',
    ...overrides,
  }),
};

// Performance testing utilities
export const performanceTestUtils = {
  // Measure component render time
  measureRenderTime: async (componentRenderer: () => Promise<void>) => {
    const start = performance.now();
    await componentRenderer();
    const end = performance.now();
    return end - start;
  },

  // Measure API call time
  measureApiCall: async (apiCall: () => Promise<any>) => {
    const start = performance.now();
    const result = await apiCall();
    const end = performance.now();
    return { result, duration: end - start };
  },

  // Memory usage tracking
  measureMemoryUsage: () => {
    if ('memory' in performance) {
      return (performance as any).memory;
    }
    return null;
  },

  // Bundle size analysis
  analyzeBundleSize: () => {
    const scripts = Array.from(document.querySelectorAll('script[src]'));
    return scripts.map(script => ({
      src: script.getAttribute('src'),
      size: script.textContent?.length || 0,
    }));
  },
};

// Accessibility testing utilities
export const a11yTestUtils = {
  // Check for proper ARIA labels
  checkAriaLabels: (container: HTMLElement) => {
    const interactiveElements = container.querySelectorAll(
      'button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])'
    );
    
    const missingLabels: Element[] = [];
    
    interactiveElements.forEach(element => {
      const hasLabel = element.hasAttribute('aria-label') ||
                      element.hasAttribute('aria-labelledby') ||
                      element.querySelector('label') ||
                      element.textContent?.trim();
      
      if (!hasLabel) {
        missingLabels.push(element);
      }
    });
    
    return missingLabels;
  },

  // Check color contrast
  checkColorContrast: async (element: HTMLElement) => {
    const styles = window.getComputedStyle(element);
    return {
      color: styles.color,
      backgroundColor: styles.backgroundColor,
      warning: 'Manual contrast check required',
    };
  },

  // Check focus management
  checkFocusManagement: (container: HTMLElement) => {
    const focusableElements = container.querySelectorAll(
      'button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])'
    );
    
    return Array.from(focusableElements).map(element => ({
      element,
      tabIndex: element.getAttribute('tabindex'),
      role: element.getAttribute('role'),
    }));
  },
};

// Integration test helpers
export const integrationTestHelpers = {
  // Mock Supabase client
  mockSupabaseClient: () => ({
    from: createMockFn().mockReturnThis(),
    select: createMockFn().mockReturnThis(),
    insert: createMockFn().mockReturnThis(),
    update: createMockFn().mockReturnThis(),
    delete: createMockFn().mockReturnThis(),
    eq: createMockFn().mockReturnThis(),
    gte: createMockFn().mockReturnThis(),
    lte: createMockFn().mockReturnThis(),
    order: createMockFn().mockReturnThis(),
    limit: createMockFn().mockReturnThis(),
    range: createMockFn().mockReturnThis(),
  }),

  // Mock API endpoints
  mockApiEndpoints: () => {
    // Mock fetch for API calls
    (global as any).fetch = createMockFn();
    
    return {
      mockRestaurants: (data: any[]) => {
        ((global as any).fetch as any).mockResolvedValue({
          ok: true,
          json: async () => ({ data }),
        });
      },
      
      mockReservations: (data: any[]) => {
        ((global as any).fetch as any).mockResolvedValue({
          ok: true,
          json: async () => ({ data }),
        });
      },
      
      mockError: (status: number, message: string) => {
        ((global as any).fetch as any).mockRejectedValue(
          new Error(`${status}: ${message}`)
        );
      },
    };
  },

  // Test user flows
  simulateUserFlow: {
    restaurantSearch: async (searchTerm: string) => {
      const user = userEvent.setup();
      const searchInput = screen.getByPlaceholderText(/search restaurants/i);
      
      await user.type(searchInput, searchTerm);
      await user.keyboard('{Enter}');
      
      return waitFor(() => {
        const resultElement = screen.queryByText(/restaurants found/i);
        if (!resultElement) {
          throw new Error('Results not found');
        }
      });
    },

    makeReservation: async (reservationData: Record<string, string>) => {
      const user = userEvent.setup();
      
      // Fill reservation form
      await testUtils.fillForm(reservationData);
      
      // Submit form
      const submitButton = screen.getByRole('button', { name: /confirm reservation/i });
      await user.click(submitButton);
      
      return waitFor(() => {
        const confirmElement = screen.queryByText(/reservation confirmed/i);
        if (!confirmElement) {
          throw new Error('Confirmation not found');
        }
      });
    },

    userLogin: async (email: string, password: string) => {
      const user = userEvent.setup();
      
      await user.type(screen.getByLabelText(/email/i), email);
      await user.type(screen.getByLabelText(/password/i), password);
      await user.click(screen.getByRole('button', { name: /sign in/i }));
      
      return waitFor(() => {
        const welcomeElement = screen.queryByText(/welcome/i);
        if (!welcomeElement) {
          throw new Error('Welcome message not found');
        }
      });
    },
  },
};
