// Type definitions for our models
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json }
  | Json[];

// User roles and types - aligned with restaurant booking system
export type UserRole = 
  | 'customer' 
  | 'restaurant_staff' 
  | 'inventory_manager'
  | 'restaurant_manager' 
  | 'restaurant_owner' 
  | 'system_admin' 
  | 'superadmin';

export type RoleGroup = 'customer' | 'restaurant_staff' | 'partner' | 'admin';

export type User = 'customer' | 'partner';

export interface RoleHierarchy {
  role: UserRole;
  group: RoleGroup;
  level: number;
  description: string;
}

// Standardized API error response type
export interface ApiErrorResponse {
  error: string;
}

// Updated to return proper error type instead of void
export type HandleApiErrorReturnType<T = null> = ApiErrorResponse;

export interface Profile {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  address: string;
  avatar_url?: string;
  staff_role?: string;
  employment_status?: 'active' | 'inactive' | 'terminated';
  hire_date?: string;
  termination_date?: string;
  role?: string;
  created_at: string;
  updated_at: string;
  reservations?: Reservation[];
}

export interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  description?: string;
  price: string;
  image_url?: string;
  rating?: number;
  features?: string;
  opening_hours: Json;
  created_at?: string;
  updated_at: string;
  admin_id: string;
  locations?: RestaurantLocation[];
  restaurant_locations?: RestaurantLocation[];
  menuCategories?: MenuCategory[];
  gallery?: RestaurantGalleryImage[];
}

export interface RestaurantGalleryImage {
  id: string;
  restaurant_id: string;
  url: string;
  caption?: string;
  created_at: string;
}

export interface RestaurantLocation {
  id: string;
  restaurant_id: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  email?: string;
  operating_hours?: Json;
  created_at: string;
  updated_at: string;
  deleted_at?: string;
  restaurant?: Restaurant;
  tables?: Table[];
  reservations?: Reservation[];
}

export interface Table {
  id: string;
  restaurant_location_id: string;
  table_number: string;
  capacity: number;
  is_available: boolean;
  section?: string;
  created_at: string;
  updated_at: string;
  location?: RestaurantLocation;
  reservations?: Reservation[];
}

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  image_url?: string;
  category_id?: string;
  restaurant_id?: string;
  is_available: boolean;
  created_at: string;
  updated_at: string;
  category?: MenuCategory;
}

export interface MenuCategory {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
  items?: MenuItem[];
  menu_items?: MenuItem[];
}

export interface Reservation {
  id: string;
  user_id?: string;
  restaurant_location_id?: string;
  restaurant_id?: string;
  table_id?: string;
  reservation_date: string;
  reservation_time: string;
  guest_count: number;
  status: string;
  special_requests?: string;
  contact_info?: Json;
  estimated_duration?: number;
  created_at: string;
  updated_at: string;
  user?: Profile;
  location?: RestaurantLocation;
  table?: Table;
  restaurant?: Restaurant;
}

export interface ReservationInput {
  user_id?: string;
  restaurant_id?: string;
  table_id?: string;
  reservation_date: string;
  reservation_time: string;
  guest_count: number;
  special_requests?: string;
  status?: string;
  contact_info?: Json;
  estimated_duration?: number;
}

// Restaurant deletion log
export interface RestaurantDeletionLog {
  id: string;
  restaurant_id: string;
  reason: string;
  deleted_at: string;
  deleted_by?: string;
}

// Payment related types
export interface PaymentIntent {
  id: string;
  client_secret: string;
  amount: number;
  currency: string;
  status: string;
  created_at: number;
}

export interface PartnershipPlan {
  id: string;
  name: string;
  price: number;
  features: string[];
  is_popular?: boolean;
}

// Loyalty related types
export interface LoyaltyPoints {
  id: string;
  customer_id: string;
  points: number;
  tier: string;
  created_at: string;
  updated_at: string;
  transaction_history?: LoyaltyTransaction[];
}

export interface LoyaltyReward {
  id: string;
  name: string;
  description?: string;
  points_required: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LoyaltyRedemption {
  id: string;
  customer_id: string;
  reward_id: string;
  points_used: number;
  created_at: string;
  reward?: LoyaltyReward;
}

export interface LoyaltyTransaction {
  id: string;
  customer_id: string;
  points: number;
  description?: string;
  transaction_type: string;
  restaurant_id?: string;
  program_id?: string;
  created_at: string;
}

// Waitlist types - Updated to match database
export interface WaitlistEntry {
  id?: string;
  restaurant_id: string;
  name: string;
  phone: string;
  party_size: number;
  special_requests?: string;
  status: 'waiting' | 'seated' | 'cancelled' | 'no_show';
  estimated_wait_time?: number;
  created_at?: string;
  updated_at?: string;
  notification_sent?: boolean;
  user_id?: string;
}

// Chef Booking types - Updated to match database schema
export interface ChefBooking {
  id: string;
  chef_id: string;
  user_id: string;
  booking_date: string;
  booking_time: string;
  duration: number;
  guest_count: number;
  location: string;
  special_requests?: string;
  menu_description?: string;
  total_amount: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  payment_status: 'pending' | 'paid' | 'refunded';
  created_at: string;
  updated_at: string;
  chef_name?: string;
  specialty?: string;
  image?: string;
  hourly_rate?: number;
  user?: Profile;
}

export interface ChefBookingInput {
  chef_id: string;
  booking_date: string;
  booking_time: string;
  duration: number;
  guest_count: number;
  location: string;
  special_requests?: string;
  menu_description?: string;
}

// Chef types
export interface Chef {
  id: string;
  name: string;
  image: string | null;
  specialty: string;
  years_experience: number;
  location: string;
  hourly_rate: number;
  bio: string | null;
  available_dates: string[] | null;
  signature_dishes: string[] | null;
  languages: string[] | null;
  created_at: string;
  updated_at: string;
  user_id: string;
}

// Review types - aligned with database schema
export interface Review {
  id: string;
  restaurant_id: string;
  user_id: string;
  rating: number;
  title?: string;
  content?: string;
  created_at: string;
  updated_at: string;
  helpful_count: number;
  is_verified?: boolean;
}

export interface ReviewWithUser extends Review {
  user: {
    first_name: string;
    last_name: string;
    avatar_url?: string;
  };
  user_has_liked?: boolean;
}

export type UserType = {
  id: string;
  email: string;
  name: string;
  role: string;
  phone?: string;
  address?: string;
  avatar_url?: string;
  reservations?: unknown[];
  createdAt?: string;
  user_metadata?: {
    first_name?: string;
    last_name?: string;
    phone?: string;
    [key: string]: Json;
  };
} | null;

export type StaffRole = 'waiter' | 'chef' | 'manager' | 'host' | 'bartender' | 'cleaner' | 'other';

export interface StaffProfile extends Profile {
  id: string;
  staff_role: StaffRole;
  employment_status: 'active' | 'inactive' | 'terminated';
  hire_date: string;
  termination_date?: string;
  schedule?: StaffSchedule[];
  preferences?: StaffSchedulePreference[];
  time_off_requests?: StaffTimeOffRequest[];
}

export interface StaffSchedule {
  id: string;
  staff_id: string;
  schedule_date: string;
  shift_type_id?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface StaffSchedulePreference {
  id: string;
  staff_id: string;
  day_of_week: string;
  preferred_shift_type_id?: string;
  availability?: boolean;
  created_at: string;
  updated_at: string;
}

export interface StaffTimeOffRequest {
  id: string;
  staff_id: string;
  start_date: string;
  end_date: string;
  reason?: string;
  status: 'pending' | 'approved' | 'denied';
  created_at: string;
  updated_at: string;
}
