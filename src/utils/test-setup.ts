
// Global test setup and configuration
import '@testing-library/jest-dom';

// Mock window methods
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(), // deprecated
    removeListener: jest.fn(), // deprecated
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// Mock IntersectionObserver
global.IntersectionObserver = class IntersectionObserver {
  constructor() {}
  observe() { return null; }
  disconnect() { return null; }
  unobserve() { return null; }
};

// Mock ResizeObserver
global.ResizeObserver = class ResizeObserver {
  constructor() {}
  observe() { return null; }
  disconnect() { return null; }
  unobserve() { return null; }
};

// Mock performance.now for consistency
Object.defineProperty(global.performance, 'now', {
  writable: true,
  value: jest.fn(() => Date.now()),
});

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
global.localStorage = localStorageMock;

// Mock sessionStorage
const sessionStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
global.sessionStorage = sessionStorageMock;

// Mock fetch
global.fetch = jest.fn();

// Setup console spies to catch console errors in tests
const originalError = console.error;
beforeAll(() => {
  console.error = (...args: any[]) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes('Warning: ReactDOM.render is no longer supported')
    ) {
      return;
    }
    originalError.call(console, ...args);
  };
});

afterAll(() => {
  console.error = originalError;
});

// Clean up after each test
afterEach(() => {
  jest.clearAllMocks();
  localStorageMock.clear();
  sessionStorageMock.clear();
});

// Custom matchers
expect.extend({
  toBeAccessible(received) {
    // Custom accessibility matcher
    const missingAltText = received.querySelectorAll('img:not([alt])').length;
    const missingLabels = received.querySelectorAll('input:not([aria-label]):not([aria-labelledby])').length;
    
    const pass = missingAltText === 0 && missingLabels === 0;
    
    return {
      pass,
      message: () => 
        pass 
          ? 'Expected element to not be accessible'
          : `Expected element to be accessible. Found ${missingAltText} images without alt text and ${missingLabels} inputs without labels`,
    };
  },

  toHavePerformantRender(received, maxTime = 100) {
    const start = performance.now();
    // Trigger a re-render
    received.rerender();
    const renderTime = performance.now() - start;
    
    const pass = renderTime <= maxTime;
    
    return {
      pass,
      message: () => 
        pass 
          ? `Expected render time to be greater than ${maxTime}ms`
          : `Expected render time to be less than ${maxTime}ms, but was ${renderTime}ms`,
    };
  },
});

// Global test utilities
export const testConfig = {
  timeout: 10000,
  retries: 2,
  setupTimeout: 30000,
};

// Test data factories
export const createTestData = {
  restaurant: (overrides = {}) => ({
    id: 'test-id',
    name: 'Test Restaurant',
    description: 'Test description',
    cuisine: 'Italian',
    rating: 4.5,
    price: '$$' as const,
    image_url: '/test-image.jpg',
    features: 'WiFi, Parking',
    opening_hours: { monday: '9:00-22:00' },
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    admin_id: 'admin-id',
    locations: [],
    ...overrides,
  }),

  user: (overrides = {}) => ({
    id: 'user-id',
    email: 'test@example.com',
    first_name: 'Test',
    last_name: 'User',
    phone: '555-0123',
    created_at: '2024-01-01T00:00:00Z',
    ...overrides,
  }),

  reservation: (overrides = {}) => ({
    id: 'reservation-id',
    restaurant_id: 'restaurant-id',
    user_id: 'user-id',
    party_size: 4,
    date: '2024-12-25',
    time: '19:00',
    status: 'confirmed' as const,
    special_requests: 'Window seat please',
    created_at: '2024-01-01T00:00:00Z',
    ...overrides,
  }),
};

// Test environment setup
if (process.env.NODE_ENV === 'test') {
  // Disable console.log in tests unless specifically needed
  global.console = {
    ...console,
    log: jest.fn(),
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
  };
}

export default {};
