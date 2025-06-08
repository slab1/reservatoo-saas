
// Global test setup and configuration
import '@testing-library/jest-dom';

// Create mock functions that work without Jest
const createMockFn = () => {
  const fn = (...args: any[]) => fn.mockReturnValue;
  fn.mockReturnValue = undefined;
  fn.mockImplementation = (impl: Function) => {
    fn.mockReturnValue = impl;
    return fn;
  };
  fn.mockReturnThis = () => {
    fn.mockReturnValue = fn;
    return fn;
  };
  fn.mockResolvedValue = (value: any) => {
    fn.mockReturnValue = Promise.resolve(value);
    return fn;
  };
  fn.mockRejectedValue = (value: any) => {
    fn.mockReturnValue = Promise.reject(value);
    return fn;
  };
  return fn;
};

// Mock window methods
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: createMockFn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: createMockFn(),
    removeListener: createMockFn(),
    addEventListener: createMockFn(),
    removeEventListener: createMockFn(),
    dispatchEvent: createMockFn(),
  })),
});

// Mock IntersectionObserver
(global as any).IntersectionObserver = class MockIntersectionObserver {
  constructor() {}
  observe() { return null; }
  disconnect() { return null; }
  unobserve() { return null; }
  root = null;
  rootMargin = '';
  thresholds = [];
  takeRecords() { return []; }
};

// Mock ResizeObserver
(global as any).ResizeObserver = class MockResizeObserver {
  constructor() {}
  observe() { return null; }
  disconnect() { return null; }
  unobserve() { return null; }
};

// Mock performance.now for consistency
Object.defineProperty(global.performance, 'now', {
  writable: true,
  value: createMockFn().mockImplementation(() => Date.now()),
});

// Mock localStorage with proper Storage interface
const createStorageMock = (): Storage => {
  const storage: Record<string, string> = {};
  return {
    getItem: createMockFn().mockImplementation((key: string) => storage[key] || null),
    setItem: createMockFn().mockImplementation((key: string, value: string) => {
      storage[key] = value;
    }),
    removeItem: createMockFn().mockImplementation((key: string) => {
      delete storage[key];
    }),
    clear: createMockFn().mockImplementation(() => {
      Object.keys(storage).forEach(key => delete storage[key]);
    }),
    get length() {
      return Object.keys(storage).length;
    },
    key: createMockFn().mockImplementation((index: number) => {
      const keys = Object.keys(storage);
      return keys[index] || null;
    }),
  };
};

global.localStorage = createStorageMock();
global.sessionStorage = createStorageMock();

// Mock fetch
(global as any).fetch = createMockFn();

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

// Test configuration
export const testConfig = {
  timeout: 10000,
  retries: 2,
  setupTimeout: 30000,
};

export { createMockFn };
export default {};
