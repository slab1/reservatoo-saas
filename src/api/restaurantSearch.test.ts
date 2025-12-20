import { restaurantSearchApi, SearchFilters } from './restaurantSearch';
import { supabase } from '@/integrations/supabase/client';

// Mock the supabase client
jest.mock('@/integrations/supabase/client');

describe('restaurantSearchApi', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('search', () => {
    it('should perform basic search without filters', async () => {
      const mockResponse = {
        data: [
          {
            id: '1',
            name: 'Test Restaurant',
            cuisine: 'Italian',
            rating: 4.5,
            restaurant_locations: [{
              id: 'loc1',
              address: '123 Main St',
              city: 'Test City',
              state: 'Test State'
            }]
          }
        ],
        error: null,
        count: 1
      };

      // Mock the chain of Supabase calls
      const mockOrder = jest.fn().mockReturnThis();
      const mockLimit = jest.fn().mockReturnThis();
      const mockRange = jest.fn().mockResolvedValue(mockResponse);
      const mockSelect = jest.fn().mockReturnValue({
        order: mockOrder,
        limit: mockLimit,
        range: mockRange
      });
      const mockFrom = jest.fn().mockReturnValue({
        select: mockSelect
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: mockSelect
      });

      const filters: SearchFilters = { limit: 20 };
      const result = await restaurantSearchApi.search(filters);

      expect(result.restaurants).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.restaurants[0].name).toBe('Test Restaurant');
    });

    it('should apply cuisine filter', async () => {
      const mockIn = jest.fn().mockReturnThis();
      const mockOrder = jest.fn().mockReturnThis();
      const mockRange = jest.fn().mockResolvedValue({
        data: [],
        error: null,
        count: 0
      });

      const mockSelect = jest.fn().mockReturnValue({
        in: mockIn,
        order: mockOrder,
        range: mockRange
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: mockSelect
      });

      const filters: SearchFilters = {
        cuisine: ['Italian', 'Chinese'],
        limit: 20
      };

      await restaurantSearchApi.search(filters);

      expect(mockIn).toHaveBeenCalledWith('cuisine', ['Italian', 'Chinese']);
    });

    it('should apply text search', async () => {
      const mockOr = jest.fn().mockReturnThis();
      const mockOrder = jest.fn().mockReturnThis();
      const mockRange = jest.fn().mockResolvedValue({
        data: [],
        error: null,
        count: 0
      });

      const mockSelect = jest.fn().mockReturnValue({
        or: mockOr,
        order: mockOrder,
        range: mockRange
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: mockSelect
      });

      const filters: SearchFilters = {
        query: 'pizza',
        limit: 20
      };

      await restaurantSearchApi.search(filters);

      expect(mockOr).toHaveBeenCalledWith("name.ilike.%pizza%,cuisine.ilike.%pizza%,description.ilike.%pizza%");
    });

    it('should handle search errors gracefully', async () => {
      const mockRange = jest.fn().mockResolvedValue({
        data: null,
        error: { message: 'Database error' },
        count: null
      });

      const mockSelect = jest.fn().mockReturnValue({
        order: jest.fn().mockReturnThis(),
        range: mockRange
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: mockSelect
      });

      const filters: SearchFilters = { limit: 20 };
      const result = await restaurantSearchApi.search(filters);

      expect(result.restaurants).toEqual([]);
      expect(result.total).toBe(0);
    });
  });

  describe('getAvailableFilters', () => {
    it('should return available filter options', async () => {
      const mockCuisines = [
        { cuisine: 'Italian' },
        { cuisine: 'Chinese' },
        { cuisine: 'Italian' }
      ];

      const mockPrices = [
        { price: '$' },
        { price: '$$' },
        { price: '$$$' }
      ];

      // Mock cuisine query
      const mockCuisinesSelect = jest.fn().mockResolvedValue({
        data: mockCuisines,
        error: null
      });

      // Mock price query
      const mockPricesSelect = jest.fn().mockResolvedValue({
        data: mockPrices,
        error: null
      });

      // Mock features query
      const mockFeaturesSelect = jest.fn().mockResolvedValue({
        data: [],
        error: null
      });

      // Mock count query
      const mockCountSelect = jest.fn().mockResolvedValue({
        count: 25,
        error: null
      });

      let callCount = 0;
      (supabase.from as jest.Mock).mockImplementation((table) => {
        callCount++;
        if (callCount === 1) { // cuisines
          return { select: mockCuisinesSelect };
        } else if (callCount === 2) { // prices
          return { select: mockPricesSelect };
        } else if (callCount === 3) { // features
          return { select: mockFeaturesSelect };
        } else { // count
          return { select: jest.fn().mockResolvedValue({ count: 25, error: null }) };
        }
      });

      const result = await restaurantSearchApi.getAvailableFilters();

      expect(result.availableCuisines).toEqual(['Italian', 'Chinese']);
      expect(result.availablePriceRanges).toEqual(['$', '$$', '$$$']);
      expect(result.availableFeatures).toEqual([]);
      expect(result.totalResults).toBe(25);
    });
  });

  describe('compareRestaurants', () => {
    it('should compare multiple restaurants', async () => {
      const mockData = [
        {
          id: '1',
          name: 'Restaurant 1',
          cuisine: 'Italian',
          rating: 4.5,
          price: '$$',
          restaurant_locations: [{
            id: 'loc1',
            city: 'City 1',
            state: 'State 1'
          }]
        },
        {
          id: '2',
          name: 'Restaurant 2',
          cuisine: 'Chinese',
          rating: 4.2,
          price: '$$$',
          restaurant_locations: [{
            id: 'loc2',
            city: 'City 2',
            state: 'State 2'
          }]
        }
      ];

      const mockSelect = jest.fn().mockResolvedValue({
        data: mockData,
        error: null
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: mockSelect
      });

      // Mock auth calls for user reviews
      (supabase.auth.getUser as jest.Mock).mockResolvedValue({
        data: { user: { id: 'test-user' } }
      });

      const result = await restaurantSearchApi.compareRestaurants(['1', '2']);

      expect(result).toHaveLength(2);
      expect(result[0].restaurant.name).toBe('Restaurant 1');
      expect(result[1].restaurant.name).toBe('Restaurant 2');
    });

    it('should reject comparison with too many restaurants', async () => {
      await expect(
        restaurantSearchApi.compareRestaurants(['1', '2', '3', '4', '5'])
      ).rejects.toThrow('Must compare 1-4 restaurants');
    });

    it('should reject comparison with no restaurants', async () => {
      await expect(
        restaurantSearchApi.compareRestaurants([])
      ).rejects.toThrow('Must compare 1-4 restaurants');
    });
  });

  describe('getNearby', () => {
    it('should find nearby restaurants', async () => {
      const mockData = [
        {
          id: '1',
          name: 'Nearby Restaurant',
          restaurant_locations: [{
            latitude: 40.7128,
            longitude: -74.0060
          }]
        }
      ];

      const mockSelect = jest.fn().mockResolvedValue({
        data: mockData,
        error: null
      });

      const mockGte = jest.fn().mockReturnThis();
      const mockLte = jest.fn().mockReturnThis();
      const mockOrder = jest.fn().mockReturnThis();
      const mockLimit = jest.fn().mockReturnValue({
        select: mockSelect
      });

      (supabase.from as jest.Mock).mockReturnValue({
        select: jest.fn().mockReturnValue({
          gte: mockGte,
          lte: mockLte,
          order: mockOrder,
          limit: mockLimit
        })
      });

      const result = await restaurantSearchApi.getNearby(40.7128, -74.0060, 10, 20);

      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('Nearby Restaurant');
    });
  });
});
