import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Loader2, CheckCircle, Database } from 'lucide-react';

export default function SeedDemoData() {
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState<string[]>([]);

  const seedData = async () => {
    setIsLoading(true);
    setProgress([]);

    try {
      // Get existing restaurant IDs
      setProgress(prev => [...prev, 'Fetching existing restaurants...']);
      const { data: restaurants, error: fetchError } = await (supabase as any)
        .from('restaurants')
        .select('id, name')
        .limit(3);

      if (fetchError) throw fetchError;
      if (!restaurants || restaurants.length === 0) {
        throw new Error('No restaurants found to update');
      }

      const restaurantIds = restaurants.map((r: any) => r.id);
      setProgress(prev => [...prev, `Found ${restaurantIds.length} restaurants`]);

      // Phase 1: Update restaurants
      setProgress(prev => [...prev, 'Updating restaurant details...']);
      const restaurantUpdates = [
        {
          id: restaurantIds[0],
          name: 'The Daily Grind Cafe',
          description: 'A cozy neighborhood cafe serving artisanal coffee, fresh pastries, and wholesome breakfast and lunch options.',
          cuisine: 'American',
          cuisine_type: 'Cafe',
          price_range: 2,
          rating: 4.5,
          image_url: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=800',
          opening_hours: { mon: '7:00-18:00', tue: '7:00-18:00', wed: '7:00-18:00', thu: '7:00-18:00', fri: '7:00-20:00', sat: '8:00-20:00', sun: '8:00-16:00' },
          features: 'WiFi, Outdoor Seating, Pet Friendly, Takeout',
          is_active: true
        },
        {
          id: restaurantIds[1],
          name: 'Spice Garden Restaurant',
          description: 'Experience authentic Indian cuisine with traditional recipes passed down through generations.',
          cuisine: 'Indian',
          cuisine_type: 'Fine Dining',
          price_range: 3,
          rating: 4.8,
          image_url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800',
          opening_hours: { mon: '11:00-22:00', tue: '11:00-22:00', wed: '11:00-22:00', thu: '11:00-22:00', fri: '11:00-23:00', sat: '12:00-23:00', sun: '12:00-21:00' },
          features: 'Private Dining, Vegan Options, Full Bar, Live Music',
          is_active: true
        },
        {
          id: restaurantIds[2],
          name: 'Lagos Fusion Bistro',
          description: 'A sophisticated fusion of African and international cuisines in an elegant setting.',
          cuisine: 'African',
          cuisine_type: 'International Fusion',
          price_range: 4,
          rating: 4.7,
          image_url: 'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?w=800',
          opening_hours: { mon: '17:00-23:00', tue: '17:00-23:00', wed: '17:00-23:00', thu: '17:00-23:00', fri: '17:00-00:00', sat: '12:00-00:00', sun: '12:00-22:00' },
          features: 'Valet Parking, Private Events, Sommelier, Dress Code',
          is_active: true
        }
      ];

      for (const update of restaurantUpdates) {
        await (supabase as any).from('restaurants').update(update).eq('id', update.id);
      }
      setProgress(prev => [...prev, '✓ Updated 3 restaurants']);

      // Phase 2: Create locations
      setProgress(prev => [...prev, 'Creating restaurant locations...']);
      const locations = [
        { restaurant_id: restaurantIds[0], address: { street: '123 Main Street', city: 'San Francisco', state: 'CA', zip: '94102', country: 'USA' }, contact_info: { phone: '+1 (415) 555-0123', email: 'hello@dailygrind.com' }, is_primary: true, timezone: 'America/Los_Angeles' },
        { restaurant_id: restaurantIds[1], address: { street: '456 Spice Avenue', city: 'New York', state: 'NY', zip: '10001', country: 'USA' }, contact_info: { phone: '+1 (212) 555-0456', email: 'reservations@spicegarden.com' }, is_primary: true, timezone: 'America/New_York' },
        { restaurant_id: restaurantIds[2], address: { street: '789 Fusion Boulevard', city: 'Los Angeles', state: 'CA', zip: '90001', country: 'USA' }, contact_info: { phone: '+1 (310) 555-0789', email: 'info@lagosfusion.com' }, is_primary: true, timezone: 'America/Los_Angeles' }
      ];

      for (const loc of locations) {
        await (supabase as any).from('restaurant_locations').upsert(loc, { onConflict: 'restaurant_id' });
      }
      setProgress(prev => [...prev, '✓ Created 3 locations']);

      // Phase 3: Create tables
      setProgress(prev => [...prev, 'Creating tables...']);
      const tableTemplates = [
        { table_number: 'W1', capacity: 2, location: 'Window Section' },
        { table_number: 'W2', capacity: 2, location: 'Window Section' },
        { table_number: 'W3', capacity: 4, location: 'Window Section' },
        { table_number: 'M1', capacity: 4, location: 'Main Dining' },
        { table_number: 'M2', capacity: 4, location: 'Main Dining' },
        { table_number: 'M3', capacity: 6, location: 'Main Dining' },
        { table_number: 'M4', capacity: 6, location: 'Main Dining' },
        { table_number: 'M5', capacity: 4, location: 'Main Dining' },
        { table_number: 'P1', capacity: 8, location: 'Private Area' },
        { table_number: 'P2', capacity: 6, location: 'Private Area' },
        { table_number: 'T1', capacity: 10, location: 'Terrace' },
        { table_number: 'B1', capacity: 4, location: 'Bar Area' }
      ];

      for (const restaurantId of restaurantIds) {
        for (const t of tableTemplates) {
          await (supabase as any).from('tables').upsert({
            ...t,
            restaurant_id: restaurantId,
            is_available: true
          }, { onConflict: 'restaurant_id,table_number' });
        }
      }
      setProgress(prev => [...prev, '✓ Created 36 tables']);

      // Phase 4: Create menu categories
      setProgress(prev => [...prev, 'Creating menu categories...']);
      const categories = [
        { restaurant_id: restaurantIds[0], name: 'Breakfast', description: 'Start your day right', sort_order: 1 },
        { restaurant_id: restaurantIds[0], name: 'Lunch', description: 'Midday favorites', sort_order: 2 },
        { restaurant_id: restaurantIds[0], name: 'Beverages', description: 'Coffee and more', sort_order: 3 },
        { restaurant_id: restaurantIds[0], name: 'Desserts', description: 'Sweet treats', sort_order: 4 },
        { restaurant_id: restaurantIds[1], name: 'Appetizers', description: 'Traditional starters', sort_order: 1 },
        { restaurant_id: restaurantIds[1], name: 'Main Course', description: 'Signature dishes', sort_order: 2 },
        { restaurant_id: restaurantIds[1], name: 'Biryani', description: 'Aromatic rice dishes', sort_order: 3 },
        { restaurant_id: restaurantIds[1], name: 'Bread & Rice', description: 'Fresh naan and more', sort_order: 4 },
        { restaurant_id: restaurantIds[1], name: 'Indian Desserts', description: 'Traditional sweets', sort_order: 5 },
        { restaurant_id: restaurantIds[2], name: 'Starters', description: 'Begin your journey', sort_order: 1 },
        { restaurant_id: restaurantIds[2], name: 'Mains', description: 'Signature entrees', sort_order: 2 },
        { restaurant_id: restaurantIds[2], name: 'Grills', description: 'From our charcoal grill', sort_order: 3 },
        { restaurant_id: restaurantIds[2], name: 'Sides', description: 'Perfect accompaniments', sort_order: 4 },
        { restaurant_id: restaurantIds[2], name: 'Drinks', description: 'Cocktails and beverages', sort_order: 5 }
      ];

      for (const cat of categories) {
        await (supabase as any).from('menu_categories').upsert(cat, { onConflict: 'restaurant_id,name' });
      }
      setProgress(prev => [...prev, '✓ Created 14 menu categories']);

      // Get categories for menu items
      const { data: allCategories } = await (supabase as any).from('menu_categories').select('id, restaurant_id, name');
      const getCategoryId = (restaurantId: string, categoryName: string) => 
        allCategories?.find((c: any) => c.restaurant_id === restaurantId && c.name === categoryName)?.id;

      // Phase 5: Create menu items
      setProgress(prev => [...prev, 'Creating menu items...']);
      const menuItems = [
        // Daily Grind
        { restaurant_id: restaurantIds[0], category_id: getCategoryId(restaurantIds[0], 'Breakfast'), name: 'Classic Eggs Benedict', description: 'Poached eggs, Canadian bacon, hollandaise', price: 14.99, is_available: true },
        { restaurant_id: restaurantIds[0], category_id: getCategoryId(restaurantIds[0], 'Breakfast'), name: 'Avocado Toast', description: 'Smashed avocado, cherry tomatoes, poached egg', price: 12.99, is_available: true },
        { restaurant_id: restaurantIds[0], category_id: getCategoryId(restaurantIds[0], 'Breakfast'), name: 'Buttermilk Pancakes', description: 'Fluffy pancakes with maple syrup and berries', price: 11.99, is_available: true },
        { restaurant_id: restaurantIds[0], category_id: getCategoryId(restaurantIds[0], 'Lunch'), name: 'Grilled Chicken Sandwich', description: 'Herb chicken, lettuce, tomato, aioli', price: 15.99, is_available: true },
        { restaurant_id: restaurantIds[0], category_id: getCategoryId(restaurantIds[0], 'Lunch'), name: 'Caesar Salad', description: 'Romaine, parmesan, croutons', price: 12.99, is_available: true },
        { restaurant_id: restaurantIds[0], category_id: getCategoryId(restaurantIds[0], 'Beverages'), name: 'Artisan Latte', description: 'Double espresso with steamed milk', price: 5.50, is_available: true },
        { restaurant_id: restaurantIds[0], category_id: getCategoryId(restaurantIds[0], 'Beverages'), name: 'Cold Brew', description: '24-hour steeped cold brew', price: 4.99, is_available: true },
        { restaurant_id: restaurantIds[0], category_id: getCategoryId(restaurantIds[0], 'Desserts'), name: 'NY Cheesecake', description: 'Classic creamy cheesecake', price: 8.99, is_available: true },
        // Spice Garden
        { restaurant_id: restaurantIds[1], category_id: getCategoryId(restaurantIds[1], 'Appetizers'), name: 'Samosa', description: 'Crispy pastry with spiced potatoes', price: 8.99, is_available: true },
        { restaurant_id: restaurantIds[1], category_id: getCategoryId(restaurantIds[1], 'Appetizers'), name: 'Chicken Tikka', description: 'Marinated chicken in yogurt spices', price: 12.99, is_available: true },
        { restaurant_id: restaurantIds[1], category_id: getCategoryId(restaurantIds[1], 'Main Course'), name: 'Butter Chicken', description: 'Tender chicken in creamy tomato sauce', price: 18.99, is_available: true },
        { restaurant_id: restaurantIds[1], category_id: getCategoryId(restaurantIds[1], 'Main Course'), name: 'Lamb Rogan Josh', description: 'Slow-cooked lamb in Kashmiri spices', price: 22.99, is_available: true },
        { restaurant_id: restaurantIds[1], category_id: getCategoryId(restaurantIds[1], 'Main Course'), name: 'Palak Paneer', description: 'Cottage cheese in spinach sauce', price: 16.99, is_available: true },
        { restaurant_id: restaurantIds[1], category_id: getCategoryId(restaurantIds[1], 'Biryani'), name: 'Chicken Biryani', description: 'Aromatic rice with spiced chicken', price: 19.99, is_available: true },
        { restaurant_id: restaurantIds[1], category_id: getCategoryId(restaurantIds[1], 'Biryani'), name: 'Lamb Biryani', description: 'Premium lamb with saffron rice', price: 24.99, is_available: true },
        { restaurant_id: restaurantIds[1], category_id: getCategoryId(restaurantIds[1], 'Bread & Rice'), name: 'Garlic Naan', description: 'Soft bread with garlic butter', price: 4.99, is_available: true },
        { restaurant_id: restaurantIds[1], category_id: getCategoryId(restaurantIds[1], 'Indian Desserts'), name: 'Gulab Jamun', description: 'Sweet dumplings in rose syrup', price: 6.99, is_available: true },
        // Lagos Fusion
        { restaurant_id: restaurantIds[2], category_id: getCategoryId(restaurantIds[2], 'Starters'), name: 'Suya Skewers', description: 'Spiced beef with peanut sauce', price: 16.99, is_available: true },
        { restaurant_id: restaurantIds[2], category_id: getCategoryId(restaurantIds[2], 'Starters'), name: 'Pepper Soup', description: 'Spicy traditional goat soup', price: 14.99, is_available: true },
        { restaurant_id: restaurantIds[2], category_id: getCategoryId(restaurantIds[2], 'Mains'), name: 'Jollof Rice Royale', description: 'Signature tomato rice with lobster', price: 42.99, is_available: true },
        { restaurant_id: restaurantIds[2], category_id: getCategoryId(restaurantIds[2], 'Mains'), name: 'Egusi Lamb Shank', description: 'Braised lamb in melon seed sauce', price: 38.99, is_available: true },
        { restaurant_id: restaurantIds[2], category_id: getCategoryId(restaurantIds[2], 'Grills'), name: 'Tomahawk Steak', description: '32oz ribeye with suya spice', price: 89.99, is_available: true },
        { restaurant_id: restaurantIds[2], category_id: getCategoryId(restaurantIds[2], 'Grills'), name: 'Grilled Prawns', description: 'Jumbo prawns with chili butter', price: 34.99, is_available: true },
        { restaurant_id: restaurantIds[2], category_id: getCategoryId(restaurantIds[2], 'Sides'), name: 'Fried Plantains', description: 'Caramelized sweet plantains', price: 8.99, is_available: true },
        { restaurant_id: restaurantIds[2], category_id: getCategoryId(restaurantIds[2], 'Drinks'), name: 'Chapman', description: 'Nigerian fruit cocktail', price: 12.99, is_available: true },
        { restaurant_id: restaurantIds[2], category_id: getCategoryId(restaurantIds[2], 'Drinks'), name: 'Palm Wine Sangria', description: 'Tropical twist on sangria', price: 14.99, is_available: true }
      ].filter(item => item.category_id);

      for (const item of menuItems) {
        await (supabase as any).from('menu_items').upsert(item, { onConflict: 'restaurant_id,name' });
      }
      setProgress(prev => [...prev, `✓ Created ${menuItems.length} menu items`]);

      setProgress(prev => [...prev, '🎉 Demo data seeding complete!']);
      toast.success('Demo data created successfully!');
    } catch (error: any) {
      console.error('Seed error:', error);
      setProgress(prev => [...prev, `❌ Error: ${error.message}`]);
      toast.error('Failed to seed demo data');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-10 px-4 max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-6 w-6" />
            Seed Demo Data
          </CardTitle>
          <CardDescription>
            Create sample restaurants, tables, menus, and locations for testing
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button 
            onClick={seedData} 
            disabled={isLoading}
            className="w-full"
            size="lg"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Seeding Data...
              </>
            ) : (
              'Seed Demo Data'
            )}
          </Button>

          {progress.length > 0 && (
            <div className="mt-4 p-4 bg-muted rounded-lg space-y-1">
              {progress.map((msg, i) => (
                <p key={i} className="text-sm flex items-center gap-2">
                  {msg.startsWith('✓') && <CheckCircle className="h-4 w-4 text-green-500" />}
                  {msg}
                </p>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
