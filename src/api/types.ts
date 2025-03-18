
// Type definitions for our models
export type UserRole = 'superadmin' | 'admin' | 'manager' | 'staff' | 'user';

export type Profile = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  created_at: string;
  updated_at: string;
};

export type Restaurant = {
  id: string;
  name: string;
  description?: string;
  image_url?: string;
  created_at: string;
  updated_at: string;
  locations?: RestaurantLocation[];
};

export type RestaurantLocation = {
  id: string;
  restaurant_id: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  email?: string;
  operating_hours?: Record<string, string>;
  created_at: string;
  updated_at: string;
  restaurant?: Restaurant;
  tables?: Table[];
};

export type Table = {
  id: string;
  restaurant_location_id: string;
  table_number: string;
  capacity: number;
  is_available: boolean;
  section?: string;
  created_at: string;
  updated_at: string;
  location?: RestaurantLocation;
};

export type MenuItem = {
  id: string;
  name: string;
  description?: string;
  price: number;
  image_url?: string;
  category_id?: string;
  is_available: boolean;
  created_at: string;
  updated_at: string;
  category?: MenuCategory;
};

export type MenuCategory = {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
  items?: MenuItem[];
};

export type Reservation = {
  id: string;
  user_id: string;
  restaurant_location_id?: string;
  table_id?: string;
  reservation_date: string;
  reservation_time: string;
  party_size: number;
  status: string;
  special_requests?: string;
  created_at: string;
  updated_at: string;
  user?: Profile;
  location?: RestaurantLocation;
  table?: Table;
};
