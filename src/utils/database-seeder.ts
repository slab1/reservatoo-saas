import { supabase } from '@/integrations/supabase/client';

interface SeedData {
  restaurants: any[];
  locations: any[];
  tables: any[];
  menuCategories: any[];
  menuItems: any[];
  profiles: any[];
  userRoles: any[];
}

export class DatabaseSeeder {
  async seedDatabase(): Promise<void> {
    console.log('Starting database seeding...');

    try {
      // Clear existing data (optional - remove if you want to keep existing data)
      await this.clearExistingData();

      // Seed data in order due to foreign key dependencies
      await this.seedProfiles();
      await this.seedUserRoles();
      await this.seedRestaurants();
      await this.seedLocations();
      await this.seedTables();
      await this.seedMenuCategories();
      await this.seedMenuItems();

      console.log('Database seeding completed successfully!');
    } catch (error) {
      console.error('Error seeding database:', error);
      throw error;
    }
  }

  private async clearExistingData(): Promise<void> {
    console.log('Clearing existing data...');
    
    // Delete in reverse order of dependencies
    const tables = [
      'menu_items',
      'menu_categories', 
      'reservations',
      'tables',
      'restaurant_locations',
      'restaurants',
      'user_roles'
    ];

    for (const tableName of tables) {
      try {
        await supabase.from(tableName as any).delete().neq('id', '00000000-0000-0000-0000-000000000000');
      } catch (error) {
        console.warn(`Could not clear table ${tableName}:`, error);
      }
    }
  }

  private async seedProfiles(): Promise<void> {
    console.log('Seeding profiles...');

    const profiles = [
      {
        id: '11111111-1111-1111-1111-111111111111',
        first_name: 'John',
        last_name: 'Restaurant Owner',
        email: 'owner@example.com',
        phone: '555-0123',
        address: '123 Business St, City, State 12345'
      },
      {
        id: '22222222-2222-2222-2222-222222222222',
        first_name: 'Jane',
        last_name: 'Customer',
        email: 'customer@example.com',
        phone: '555-0124',
        address: '456 Main St, City, State 12345'
      }
    ];

    for (const profile of profiles) {
      const { error } = await supabase.from('profiles').upsert(profile);
      if (error) console.warn('Profile seeding error:', error);
    }
  }

  private async seedUserRoles(): Promise<void> {
    console.log('Seeding user roles...');

    const userRoles = [
      {
        user_id: '11111111-1111-1111-1111-111111111111',
        role: 'admin'
      },
      {
        user_id: '22222222-2222-2222-2222-222222222222',
        role: 'user'
      }
    ];

    for (const userRole of userRoles) {
      const { error } = await (supabase as any).from('user_roles').upsert(userRole as any);
      if (error) console.warn('User role seeding error:', error);
    }
  }

  private async seedRestaurants(): Promise<void> {
    console.log('Seeding restaurants...');

    const restaurants = [
      {
        id: 'rest-1111-1111-1111-111111111111',
        name: 'The Golden Fork',
        cuisine: 'Italian',
        description: 'Authentic Italian cuisine in an elegant atmosphere with fresh ingredients imported directly from Italy.',
        price: '$$$',
        image_url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800',
        rating: 4.5,
        features: '["Outdoor Seating", "Private Dining", "Wine Bar", "Valet Parking"]',
        opening_hours: {
          "monday": "11:00-22:00",
          "tuesday": "11:00-22:00", 
          "wednesday": "11:00-22:00",
          "thursday": "11:00-22:00",
          "friday": "11:00-23:00",
          "saturday": "10:00-23:00",
          "sunday": "10:00-21:00"
        },
        admin_id: '11111111-1111-1111-1111-111111111111'
      },
      {
        id: 'rest-2222-2222-2222-222222222222',
        name: 'Ocean Breeze Bistro',
        cuisine: 'Seafood',
        description: 'Fresh seafood and coastal cuisine with stunning waterfront views and sustainable sourcing.',
        price: '$$$$',
        image_url: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=800',
        rating: 4.7,
        features: '["Waterfront Views", "Fresh Seafood", "Outdoor Terrace", "Private Events"]',
        opening_hours: {
          "monday": "17:00-22:00",
          "tuesday": "17:00-22:00",
          "wednesday": "17:00-22:00", 
          "thursday": "17:00-22:00",
          "friday": "17:00-23:00",
          "saturday": "16:00-23:00",
          "sunday": "16:00-21:00"
        },
        admin_id: '11111111-1111-1111-1111-111111111111'
      },
      {
        id: 'rest-3333-3333-3333-333333333333',
        name: 'Spice Garden',
        cuisine: 'Indian',
        description: 'Traditional Indian flavors with modern presentation, featuring spices sourced directly from India.',
        price: '$$',
        image_url: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=800',
        rating: 4.3,
        features: '["Vegetarian Options", "Halal", "Takeout", "Delivery"]',
        opening_hours: {
          "monday": "11:30-21:30",
          "tuesday": "11:30-21:30",
          "wednesday": "11:30-21:30",
          "thursday": "11:30-21:30", 
          "friday": "11:30-22:00",
          "saturday": "11:30-22:00",
          "sunday": "12:00-21:00"
        },
        admin_id: '11111111-1111-1111-1111-111111111111'
      }
    ];

    for (const restaurant of restaurants) {
      const { error } = await (supabase as any).from('restaurants').upsert(restaurant as any);
      if (error) console.warn('Restaurant seeding error:', error);
    }
  }

  private async seedLocations(): Promise<void> {
    console.log('Seeding restaurant locations...');

    const locations = [
      {
        id: 'loc-1111-1111-1111-111111111111',
        restaurant_id: 'rest-1111-1111-1111-111111111111',
        address: '123 Italian Way',
        city: 'San Francisco',
        state: 'CA',
        zip: '94102',
        phone: '(415) 555-0101',
        email: 'reservations@goldenfork.com'
      },
      {
        id: 'loc-2222-2222-2222-222222222222', 
        restaurant_id: 'rest-2222-2222-2222-222222222222',
        address: '456 Harbor Drive',
        city: 'Seattle',
        state: 'WA', 
        zip: '98101',
        phone: '(206) 555-0202',
        email: 'bookings@oceanbreezebnb.com'
      },
      {
        id: 'loc-3333-3333-3333-333333333333',
        restaurant_id: 'rest-3333-3333-3333-333333333333',
        address: '789 Spice Street',
        city: 'New York',
        state: 'NY',
        zip: '10001', 
        phone: '(212) 555-0303',
        email: 'info@spicegarden.com'
      }
    ];

    for (const location of locations) {
      const { error } = await supabase.from('restaurant_locations').upsert(location);
      if (error) console.warn('Location seeding error:', error);
    }
  }

  private async seedTables(): Promise<void> {
    console.log('Seeding tables...');

    const tables = [];
    const locations = [
      'loc-1111-1111-1111-111111111111',
      'loc-2222-2222-2222-222222222222', 
      'loc-3333-3333-3333-333333333333'
    ];

    // Create tables for each location
    locations.forEach((locationId, locIndex) => {
      for (let i = 1; i <= 12; i++) {
        tables.push({
          id: `table-${locIndex + 1}-${i.toString().padStart(3, '0')}`,
          restaurant_location_id: locationId,
          table_number: `T${i.toString().padStart(2, '0')}`,
          capacity: i <= 4 ? 2 : i <= 8 ? 4 : i <= 10 ? 6 : 8,
          is_available: true,
          section: i <= 6 ? 'Main Dining' : 'Private Section'
        });
      }
    });

    for (const table of tables) {
      const { error } = await supabase.from('tables').upsert(table);
      if (error) console.warn('Table seeding error:', error);
    }
  }

  private async seedMenuCategories(): Promise<void> {
    console.log('Seeding menu categories...');

    const categories = [
      {
        id: 'cat-1111-1111-1111-111111111111',
        name: 'Appetizers',
        description: 'Start your meal with our delicious appetizers'
      },
      {
        id: 'cat-2222-2222-2222-222222222222', 
        name: 'Main Courses',
        description: 'Our signature main dishes'
      },
      {
        id: 'cat-3333-3333-3333-333333333333',
        name: 'Desserts', 
        description: 'Sweet endings to your perfect meal'
      },
      {
        id: 'cat-4444-4444-4444-444444444444',
        name: 'Beverages',
        description: 'Refreshing drinks and specialty cocktails'
      }
    ];

    for (const category of categories) {
      const { error } = await supabase.from('menu_categories').upsert(category);
      if (error) console.warn('Menu category seeding error:', error);
    }
  }

  private async seedMenuItems(): Promise<void> {
    console.log('Seeding menu items...');

    const menuItems = [
      // Appetizers
      {
        id: 'item-1111-1111-1111-111111111111',
        name: 'Bruschetta Trio',
        description: 'Three varieties of our signature bruschetta with fresh tomatoes, basil, and mozzarella',
        price: 14.99,
        category_id: 'cat-1111-1111-1111-111111111111',
        restaurant_id: 'rest-1111-1111-1111-111111111111',
        is_available: true,
        image_url: 'https://images.unsplash.com/photo-1572695157366-5e585ab2b69f?w=400'
      },
      {
        id: 'item-2222-2222-2222-222222222222',
        name: 'Oyster Selection',
        description: 'Fresh daily selection of Pacific and Atlantic oysters',
        price: 18.99,
        category_id: 'cat-1111-1111-1111-111111111111',
        restaurant_id: 'rest-2222-2222-2222-222222222222',
        is_available: true,
        image_url: 'https://images.unsplash.com/photo-1566060575258-82a21b5a49e3?w=400'
      },
      // Main Courses
      {
        id: 'item-3333-3333-3333-333333333333',
        name: 'Osso Buco',
        description: 'Slow-braised veal shanks with saffron risotto and gremolata',
        price: 42.99,
        category_id: 'cat-2222-2222-2222-222222222222',
        restaurant_id: 'rest-1111-1111-1111-111111111111',
        is_available: true,
        image_url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400'
      },
      {
        id: 'item-4444-4444-4444-444444444444',
        name: 'Grilled Salmon',
        description: 'Wild-caught salmon with lemon herb butter and seasonal vegetables',
        price: 34.99,
        category_id: 'cat-2222-2222-2222-222222222222',
        restaurant_id: 'rest-2222-2222-2222-222222222222',
        is_available: true,
        image_url: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=400'
      },
      {
        id: 'item-5555-5555-5555-555555555555',
        name: 'Butter Chicken',
        description: 'Tender chicken in rich tomato and cream sauce with basmati rice',
        price: 24.99,
        category_id: 'cat-2222-2222-2222-222222222222',
        restaurant_id: 'rest-3333-3333-3333-333333333333',
        is_available: true,
        image_url: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400'
      }
    ];

    for (const item of menuItems) {
      const { error } = await supabase.from('menu_items').upsert(item);
      if (error) console.warn('Menu item seeding error:', error);
    }
  }
}

export const databaseSeeder = new DatabaseSeeder();
