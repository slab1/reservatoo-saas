export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      chef_access_logs: {
        Row: {
          access_type: string
          accessed_by: string | null
          chef_id: string | null
          created_at: string | null
          id: string
          ip_address: unknown | null
          user_agent: string | null
        }
        Insert: {
          access_type: string
          accessed_by?: string | null
          chef_id?: string | null
          created_at?: string | null
          id?: string
          ip_address?: unknown | null
          user_agent?: string | null
        }
        Update: {
          access_type?: string
          accessed_by?: string | null
          chef_id?: string | null
          created_at?: string | null
          id?: string
          ip_address?: unknown | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chef_access_logs_chef_id_fkey"
            columns: ["chef_id"]
            isOneToOne: false
            referencedRelation: "chefs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chef_access_logs_chef_id_fkey"
            columns: ["chef_id"]
            isOneToOne: false
            referencedRelation: "chefs_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chef_access_logs_chef_id_fkey"
            columns: ["chef_id"]
            isOneToOne: false
            referencedRelation: "chefs_public_secure"
            referencedColumns: ["id"]
          },
        ]
      }
      chef_bookings: {
        Row: {
          booking_date: string
          booking_time: string
          chef_id: string
          created_at: string
          duration: number
          guest_count: number
          id: number
          location: string
          menu_description: string | null
          payment_status: string | null
          special_requests: string | null
          status: string
          total_amount: number
          updated_at: string
          user_id: string
        }
        Insert: {
          booking_date: string
          booking_time: string
          chef_id: string
          created_at?: string
          duration: number
          guest_count: number
          id?: never
          location: string
          menu_description?: string | null
          payment_status?: string | null
          special_requests?: string | null
          status?: string
          total_amount: number
          updated_at?: string
          user_id: string
        }
        Update: {
          booking_date?: string
          booking_time?: string
          chef_id?: string
          created_at?: string
          duration?: number
          guest_count?: number
          id?: never
          location?: string
          menu_description?: string | null
          payment_status?: string | null
          special_requests?: string | null
          status?: string
          total_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chef_bookings_chef_id_fkey"
            columns: ["chef_id"]
            isOneToOne: false
            referencedRelation: "chefs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chef_bookings_chef_id_fkey"
            columns: ["chef_id"]
            isOneToOne: false
            referencedRelation: "chefs_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chef_bookings_chef_id_fkey"
            columns: ["chef_id"]
            isOneToOne: false
            referencedRelation: "chefs_public_secure"
            referencedColumns: ["id"]
          },
        ]
      }
      chefs: {
        Row: {
          available_dates: string[] | null
          bio: string | null
          created_at: string
          hourly_rate: number
          id: string
          image: string | null
          languages: string[] | null
          location: string
          name: string
          signature_dishes: string[] | null
          specialty: string
          updated_at: string
          user_id: string
          years_experience: number
        }
        Insert: {
          available_dates?: string[] | null
          bio?: string | null
          created_at?: string
          hourly_rate: number
          id?: string
          image?: string | null
          languages?: string[] | null
          location: string
          name: string
          signature_dishes?: string[] | null
          specialty: string
          updated_at?: string
          user_id: string
          years_experience: number
        }
        Update: {
          available_dates?: string[] | null
          bio?: string | null
          created_at?: string
          hourly_rate?: number
          id?: string
          image?: string | null
          languages?: string[] | null
          location?: string
          name?: string
          signature_dishes?: string[] | null
          specialty?: string
          updated_at?: string
          user_id?: string
          years_experience?: number
        }
        Relationships: []
      }
      floor_plans: {
        Row: {
          created_at: string
          id: number
          layout: Json | null
          name: string
          restaurant_location_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: never
          layout?: Json | null
          name: string
          restaurant_location_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: never
          layout?: Json | null
          name?: string
          restaurant_location_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "floor_plans_restaurant_location_id_fkey"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      ingredients: {
        Row: {
          category: string | null
          cost_per_unit: number | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean | null
          maximum_stock_level: number | null
          minimum_stock_level: number | null
          name: string
          supplier_id: string | null
          unit_of_measure: string
          updated_at: string
        }
        Insert: {
          category?: string | null
          cost_per_unit?: number | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          maximum_stock_level?: number | null
          minimum_stock_level?: number | null
          name: string
          supplier_id?: string | null
          unit_of_measure: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          cost_per_unit?: number | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          maximum_stock_level?: number | null
          minimum_stock_level?: number | null
          name?: string
          supplier_id?: string | null
          unit_of_measure?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ingredients_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      loyalty_points: {
        Row: {
          created_at: string
          id: string
          points: number
          tier: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          points?: number
          tier?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          points?: number
          tier?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      loyalty_redemptions: {
        Row: {
          created_at: string
          id: string
          points_used: number
          reward_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          points_used: number
          reward_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          points_used?: number
          reward_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_redemptions_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "loyalty_rewards"
            referencedColumns: ["id"]
          },
        ]
      }
      loyalty_rewards: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          points_required: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          points_required: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          points_required?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      loyalty_transactions: {
        Row: {
          created_at: string
          id: string
          points: number
          reason: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          points: number
          reason: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          points?: number
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      marketing_campaigns: {
        Row: {
          budget: number | null
          campaign_type: string
          created_at: string
          description: string | null
          end_date: string
          id: string
          restaurant_id: string
          start_date: string
          status: string
          target_audience: string | null
          title: string
          updated_at: string
        }
        Insert: {
          budget?: number | null
          campaign_type: string
          created_at?: string
          description?: string | null
          end_date: string
          id?: string
          restaurant_id: string
          start_date: string
          status?: string
          target_audience?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          budget?: number | null
          campaign_type?: string
          created_at?: string
          description?: string | null
          end_date?: string
          id?: string
          restaurant_id?: string
          start_date?: string
          status?: string
          target_audience?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_campaigns_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_subscribers: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string | null
          phone: string | null
          preferences: Json | null
          restaurant_id: string
          status: string
          subscribed_at: string
          unsubscribed_at: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          name?: string | null
          phone?: string | null
          preferences?: Json | null
          restaurant_id: string
          status?: string
          subscribed_at?: string
          unsubscribed_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string | null
          phone?: string | null
          preferences?: Json | null
          restaurant_id?: string
          status?: string
          subscribed_at?: string
          unsubscribed_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_subscribers_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      menu_items: {
        Row: {
          category_id: string | null
          chef_user_id: string | null
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_available: boolean
          name: string
          price: number
          restaurant_id: string | null
          updated_at: string
        }
        Insert: {
          category_id?: string | null
          chef_user_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          name: string
          price: number
          restaurant_id?: string | null
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          chef_user_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          name?: string
          price?: number
          restaurant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_menu_items_category"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "menu_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_menu_items_restaurant"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "menu_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "menu_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_restaurants: {
        Row: {
          created_at: string | null
          id: string
          partner_id: string | null
          restaurant_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          partner_id?: string | null
          restaurant_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          partner_id?: string | null
          restaurant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_restaurants_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "restaurant_partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_restaurants_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      permissions: {
        Row: {
          category: string | null
          created_at: string | null
          description: string | null
          id: number
          name: string
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: never
          name: string
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: never
          name?: string
        }
        Relationships: []
      }
      plan_features: {
        Row: {
          created_at: string | null
          feature_id: string | null
          id: string
          limit_value: number | null
          plan_id: string | null
        }
        Insert: {
          created_at?: string | null
          feature_id?: string | null
          id?: string
          limit_value?: number | null
          plan_id?: string | null
        }
        Update: {
          created_at?: string | null
          feature_id?: string | null
          id?: string
          limit_value?: number | null
          plan_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plan_features_feature_id_fkey"
            columns: ["feature_id"]
            isOneToOne: false
            referencedRelation: "subscription_features"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_features_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          employment_status: string | null
          first_name: string
          hire_date: string | null
          id: string
          last_name: string
          phone: string | null
          role: string | null
          staff_role: string | null
          termination_date: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          employment_status?: string | null
          first_name: string
          hire_date?: string | null
          id?: string
          last_name: string
          phone?: string | null
          role?: string | null
          staff_role?: string | null
          termination_date?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          employment_status?: string | null
          first_name?: string
          hire_date?: string | null
          id?: string
          last_name?: string
          phone?: string | null
          role?: string | null
          staff_role?: string | null
          termination_date?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      promotions: {
        Row: {
          created_at: string
          description: string | null
          discount_type: string
          discount_value: number
          end_date: string
          id: string
          max_discount_amount: number | null
          min_order_value: number | null
          promo_code: string | null
          restaurant_id: string
          start_date: string
          status: string
          title: string
          updated_at: string
          usage_count: number | null
          usage_limit: number | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          discount_type: string
          discount_value: number
          end_date: string
          id?: string
          max_discount_amount?: number | null
          min_order_value?: number | null
          promo_code?: string | null
          restaurant_id: string
          start_date: string
          status?: string
          title: string
          updated_at?: string
          usage_count?: number | null
          usage_limit?: number | null
        }
        Update: {
          created_at?: string
          description?: string | null
          discount_type?: string
          discount_value?: number
          end_date?: string
          id?: string
          max_discount_amount?: number | null
          min_order_value?: number | null
          promo_code?: string | null
          restaurant_id?: string
          start_date?: string
          status?: string
          title?: string
          updated_at?: string
          usage_count?: number | null
          usage_limit?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "promotions_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      recipes: {
        Row: {
          created_at: string
          id: string
          ingredient_id: string | null
          menu_item_id: string | null
          notes: string | null
          quantity_needed: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          ingredient_id?: string | null
          menu_item_id?: string | null
          notes?: string | null
          quantity_needed: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          ingredient_id?: string | null
          menu_item_id?: string | null
          notes?: string | null
          quantity_needed?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipes_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipes_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
        ]
      }
      reservations: {
        Row: {
          created_at: string
          id: string
          party_size: number
          reservation_date: string
          reservation_time: string
          restaurant_location_id: string | null
          special_requests: string | null
          status: string
          table_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          party_size: number
          reservation_date: string
          reservation_time: string
          restaurant_location_id?: string | null
          special_requests?: string | null
          status?: string
          table_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          party_size?: number
          reservation_date?: string
          reservation_time?: string
          restaurant_location_id?: string | null
          special_requests?: string | null
          status?: string
          table_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_reservations_location"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_restaurant_location_id_fkey"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "tables"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_deletion_logs: {
        Row: {
          deleted_at: string
          deleted_by: string | null
          id: string
          reason: string
          restaurant_id: string
        }
        Insert: {
          deleted_at: string
          deleted_by?: string | null
          id?: string
          reason: string
          restaurant_id: string
        }
        Update: {
          deleted_at?: string
          deleted_by?: string | null
          id?: string
          reason?: string
          restaurant_id?: string
        }
        Relationships: []
      }
      restaurant_gallery: {
        Row: {
          caption: string | null
          created_at: string
          created_by: string | null
          id: string
          restaurant_id: string
          url: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          restaurant_id: string
          url: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          restaurant_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_gallery_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_locations: {
        Row: {
          address: string
          city: string
          created_at: string
          deleted_at: string | null
          email: string | null
          id: string
          operating_hours: Json | null
          phone: string
          restaurant_id: string
          state: string
          updated_at: string
          zip: string
        }
        Insert: {
          address: string
          city: string
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          id?: string
          operating_hours?: Json | null
          phone: string
          restaurant_id: string
          state: string
          updated_at?: string
          zip: string
        }
        Update: {
          address?: string
          city?: string
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          id?: string
          operating_hours?: Json | null
          phone?: string
          restaurant_id?: string
          state?: string
          updated_at?: string
          zip?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_restaurant_locations_restaurant"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_partners: {
        Row: {
          address: Json | null
          business_email: string
          business_license: string | null
          business_name: string
          business_phone: string
          contact_name: string
          created_at: string | null
          id: string
          onboarding_completed: boolean | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          subscription_end_date: string | null
          subscription_plan_id: string | null
          subscription_start_date: string | null
          subscription_status: string | null
          tax_id: string | null
          trial_end_date: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          address?: Json | null
          business_email: string
          business_license?: string | null
          business_name: string
          business_phone: string
          contact_name: string
          created_at?: string | null
          id?: string
          onboarding_completed?: boolean | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscription_end_date?: string | null
          subscription_plan_id?: string | null
          subscription_start_date?: string | null
          subscription_status?: string | null
          tax_id?: string | null
          trial_end_date?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          address?: Json | null
          business_email?: string
          business_license?: string | null
          business_name?: string
          business_phone?: string
          contact_name?: string
          created_at?: string | null
          id?: string
          onboarding_completed?: boolean | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscription_end_date?: string | null
          subscription_plan_id?: string | null
          subscription_start_date?: string | null
          subscription_status?: string | null
          tax_id?: string | null
          trial_end_date?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_partners_subscription_plan_id_fkey"
            columns: ["subscription_plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_reviews: {
        Row: {
          comment: string | null
          created_at: string
          helpful_count: number
          id: string
          owner_response: string | null
          owner_response_at: string | null
          rating: number
          restaurant_id: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          comment?: string | null
          created_at?: string
          helpful_count?: number
          id?: string
          owner_response?: string | null
          owner_response_at?: string | null
          rating: number
          restaurant_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string
          helpful_count?: number
          id?: string
          owner_response?: string | null
          owner_response_at?: string | null
          rating?: number
          restaurant_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_reviews_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants: {
        Row: {
          admin_id: string | null
          created_at: string
          cuisine: string | null
          description: string | null
          features: string | null
          id: string
          image_url: string | null
          name: string
          opening_hours: Json | null
          price: string | null
          rating: number | null
          updated_at: string
        }
        Insert: {
          admin_id?: string | null
          created_at?: string
          cuisine?: string | null
          description?: string | null
          features?: string | null
          id?: string
          image_url?: string | null
          name: string
          opening_hours?: Json | null
          price?: string | null
          rating?: number | null
          updated_at?: string
        }
        Update: {
          admin_id?: string | null
          created_at?: string
          cuisine?: string | null
          description?: string | null
          features?: string | null
          id?: string
          image_url?: string | null
          name?: string
          opening_hours?: Json | null
          price?: string | null
          rating?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      review_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      review_criteria: {
        Row: {
          category_id: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_criteria_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "review_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      review_images: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          review_id: string | null
          url: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          review_id?: string | null
          url: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          review_id?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_images_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "restaurant_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      review_likes: {
        Row: {
          created_at: string
          id: string
          review_id: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          review_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          review_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "review_likes_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "restaurant_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      review_reports: {
        Row: {
          created_at: string
          description: string | null
          id: string
          reason: string
          review_id: string | null
          status: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          reason: string
          review_id?: string | null
          status?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          reason?: string
          review_id?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "review_reports_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "restaurant_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      review_responses: {
        Row: {
          comment: string | null
          created_at: string
          criteria_id: string | null
          id: string
          rating: number
          review_id: string | null
          updated_at: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          criteria_id?: string | null
          id?: string
          rating: number
          review_id?: string | null
          updated_at?: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          criteria_id?: string | null
          id?: string
          rating?: number
          review_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_responses_criteria_id_fkey"
            columns: ["criteria_id"]
            isOneToOne: false
            referencedRelation: "review_criteria"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_responses_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "restaurant_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      role_change_audit: {
        Row: {
          changed_at: string | null
          changed_by: string | null
          id: string
          new_role: string | null
          old_role: string | null
          reason: string | null
          user_id: string
        }
        Insert: {
          changed_at?: string | null
          changed_by?: string | null
          id?: string
          new_role?: string | null
          old_role?: string | null
          reason?: string | null
          user_id: string
        }
        Update: {
          changed_at?: string | null
          changed_by?: string | null
          id?: string
          new_role?: string | null
          old_role?: string | null
          reason?: string | null
          user_id?: string
        }
        Relationships: []
      }
      role_permissions: {
        Row: {
          permission_id: number
          role_id: number
        }
        Insert: {
          permission_id: number
          role_id: number
        }
        Update: {
          permission_id?: number
          role_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          created_at: string
          id: number
          role: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id: number
          role: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: number
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      schedule_preferences: {
        Row: {
          availability: boolean | null
          created_at: string
          day_of_week: string
          id: string
          preferred_shift_type_id: string | null
          staff_id: string | null
          updated_at: string
        }
        Insert: {
          availability?: boolean | null
          created_at?: string
          day_of_week: string
          id?: string
          preferred_shift_type_id?: string | null
          staff_id?: string | null
          updated_at?: string
        }
        Update: {
          availability?: boolean | null
          created_at?: string
          day_of_week?: string
          id?: string
          preferred_shift_type_id?: string | null
          staff_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_preferences_preferred_shift_type_id_fkey"
            columns: ["preferred_shift_type_id"]
            isOneToOne: false
            referencedRelation: "shift_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_preferences_shift_type_id_fkey"
            columns: ["preferred_shift_type_id"]
            isOneToOne: false
            referencedRelation: "shift_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_preferences_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      shift_types: {
        Row: {
          color: string
          created_at: string
          end_time: string
          id: string
          name: string
          start_time: string
          updated_at: string
        }
        Insert: {
          color: string
          created_at?: string
          end_time: string
          id?: string
          name: string
          start_time: string
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          end_time?: string
          id?: string
          name?: string
          start_time?: string
          updated_at?: string
        }
        Relationships: []
      }
      staff_profiles: {
        Row: {
          created_at: string
          employment_status: string
          hire_date: string
          id: string
          staff_role: string
          termination_date: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          employment_status: string
          hire_date: string
          id?: string
          staff_role: string
          termination_date?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          employment_status?: string
          hire_date?: string
          id?: string
          staff_role?: string
          termination_date?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      staff_schedules: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          schedule_date: string
          shift_type_id: string | null
          staff_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          schedule_date: string
          shift_type_id?: string | null
          staff_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          schedule_date?: string
          shift_type_id?: string | null
          staff_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_schedules_shift_type_id_fkey"
            columns: ["shift_type_id"]
            isOneToOne: false
            referencedRelation: "shift_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_schedules_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_levels: {
        Row: {
          current_quantity: number | null
          id: string
          ingredient_id: string | null
          last_updated: string
          last_updated_by: string | null
          reserved_quantity: number | null
          restaurant_location_id: string | null
        }
        Insert: {
          current_quantity?: number | null
          id?: string
          ingredient_id?: string | null
          last_updated?: string
          last_updated_by?: string | null
          reserved_quantity?: number | null
          restaurant_location_id?: string | null
        }
        Update: {
          current_quantity?: number | null
          id?: string
          ingredient_id?: string | null
          last_updated?: string
          last_updated_by?: string | null
          reserved_quantity?: number | null
          restaurant_location_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_levels_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_levels_last_updated_by_fkey"
            columns: ["last_updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_levels_restaurant_location_id_fkey"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_transactions: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          ingredient_id: string | null
          notes: string | null
          quantity_change: number
          reference_id: string | null
          restaurant_location_id: string | null
          total_cost: number | null
          transaction_type: string
          unit_cost: number | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          ingredient_id?: string | null
          notes?: string | null
          quantity_change: number
          reference_id?: string | null
          restaurant_location_id?: string | null
          total_cost?: number | null
          transaction_type: string
          unit_cost?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          ingredient_id?: string | null
          notes?: string | null
          quantity_change?: number
          reference_id?: string | null
          restaurant_location_id?: string | null
          total_cost?: number | null
          transaction_type?: string
          unit_cost?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_transactions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transactions_ingredient_id_fkey"
            columns: ["ingredient_id"]
            isOneToOne: false
            referencedRelation: "ingredients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transactions_restaurant_location_id_fkey"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_features: {
        Row: {
          category: string | null
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
        }
        Relationships: []
      }
      subscription_plans: {
        Row: {
          analytics_level: string | null
          created_at: string | null
          description: string | null
          features: Json | null
          id: string
          is_active: boolean | null
          max_locations: number | null
          max_staff: number | null
          name: string
          price_monthly: number
          price_yearly: number | null
          updated_at: string | null
        }
        Insert: {
          analytics_level?: string | null
          created_at?: string | null
          description?: string | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          max_locations?: number | null
          max_staff?: number | null
          name: string
          price_monthly: number
          price_yearly?: number | null
          updated_at?: string | null
        }
        Update: {
          analytics_level?: string | null
          created_at?: string | null
          description?: string | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          max_locations?: number | null
          max_staff?: number | null
          name?: string
          price_monthly?: number
          price_yearly?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      subscription_transactions: {
        Row: {
          amount: number
          created_at: string | null
          currency: string | null
          id: string
          partner_id: string | null
          status: string
          stripe_payment_intent_id: string | null
          transaction_type: string
        }
        Insert: {
          amount: number
          created_at?: string | null
          currency?: string | null
          id?: string
          partner_id?: string | null
          status: string
          stripe_payment_intent_id?: string | null
          transaction_type: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          currency?: string | null
          id?: string
          partner_id?: string | null
          status?: string
          stripe_payment_intent_id?: string | null
          transaction_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_transactions_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "restaurant_partners"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string | null
          contact_person: string | null
          created_at: string
          email: string | null
          id: string
          is_active: boolean | null
          name: string
          notes: string | null
          phone: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      table_layouts: {
        Row: {
          created_at: string
          id: string
          is_active: boolean | null
          layout_data: Json
          name: string
          restaurant_location_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean | null
          layout_data?: Json
          name: string
          restaurant_location_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean | null
          layout_data?: Json
          name?: string
          restaurant_location_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "table_layouts_restaurant_location_id_fkey"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      table_sections: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          restaurant_location_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          restaurant_location_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          restaurant_location_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "table_sections_restaurant_location_id_fkey"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      tables: {
        Row: {
          capacity: number
          created_at: string
          dimensions: Json | null
          id: string
          is_available: boolean
          layout_position: Json | null
          restaurant_location_id: string
          section: string | null
          section_id: string | null
          shape: string | null
          table_number: string
          updated_at: string
        }
        Insert: {
          capacity: number
          created_at?: string
          dimensions?: Json | null
          id?: string
          is_available?: boolean
          layout_position?: Json | null
          restaurant_location_id: string
          section?: string | null
          section_id?: string | null
          shape?: string | null
          table_number: string
          updated_at?: string
        }
        Update: {
          capacity?: number
          created_at?: string
          dimensions?: Json | null
          id?: string
          is_available?: boolean
          layout_position?: Json | null
          restaurant_location_id?: string
          section?: string | null
          section_id?: string | null
          shape?: string | null
          table_number?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tables_restaurant_location_id_fkey"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tables_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "table_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      time_off_requests: {
        Row: {
          created_at: string
          end_date: string
          id: string
          reason: string | null
          staff_id: string | null
          start_date: string
          status: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          reason?: string | null
          staff_id?: string | null
          start_date: string
          status?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          reason?: string | null
          staff_id?: string | null
          start_date?: string
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_off_requests_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_favorites: {
        Row: {
          created_at: string
          id: string
          restaurant_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          restaurant_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          restaurant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_favorites_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          profile_id: string | null
          role: string
          role_assigned_at: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          profile_id?: string | null
          role?: string
          role_assigned_at?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          profile_id?: string | null
          role?: string
          role_assigned_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_user_role"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      waitlist: {
        Row: {
          created_at: string
          estimated_wait_time: number | null
          id: string
          name: string
          notification_sent: boolean | null
          party_size: number
          phone: string
          restaurant_id: string
          special_requests: string | null
          status: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          estimated_wait_time?: number | null
          id?: string
          name: string
          notification_sent?: boolean | null
          party_size: number
          phone: string
          restaurant_id: string
          special_requests?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          estimated_wait_time?: number | null
          id?: string
          name?: string
          notification_sent?: boolean | null
          party_size?: number
          phone?: string
          restaurant_id?: string
          special_requests?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "waitlist_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      chefs_public: {
        Row: {
          bio: string | null
          created_at: string | null
          general_location: string | null
          id: string | null
          image: string | null
          languages: string[] | null
          name: string | null
          signature_dishes: string[] | null
          specialty: string | null
          updated_at: string | null
          years_experience: number | null
        }
        Relationships: []
      }
      chefs_public_secure: {
        Row: {
          bio: string | null
          created_at: string | null
          general_location: string | null
          id: string | null
          image: string | null
          languages: string[] | null
          name: string | null
          signature_dishes: string[] | null
          specialty: string | null
          updated_at: string | null
          years_experience: number | null
        }
        Insert: {
          bio?: never
          created_at?: string | null
          general_location?: never
          id?: string | null
          image?: string | null
          languages?: string[] | null
          name?: string | null
          signature_dishes?: string[] | null
          specialty?: string | null
          updated_at?: string | null
          years_experience?: number | null
        }
        Update: {
          bio?: never
          created_at?: string | null
          general_location?: never
          id?: string | null
          image?: string | null
          languages?: string[] | null
          name?: string | null
          signature_dishes?: string[] | null
          specialty?: string | null
          updated_at?: string | null
          years_experience?: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      add_user_role: {
        Args: { p_assigned_by?: string; p_role_name: string; p_user_id: string }
        Returns: undefined
      }
      authorize: {
        Args: { requested_permission: string }
        Returns: boolean
      }
      can_manage_role: {
        Args:
          | Record<PropertyKey, never>
          | { manager_role: string; target_role: string }
          | { target_role: string }
        Returns: boolean
      }
      can_view_all_reservations: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      get_available_roles: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: number
          role: string
        }[]
      }
      get_available_tables: {
        Args: {
          location_id: string
          party_size: number
          reservation_date: string
          reservation_time: string
        }
        Returns: {
          capacity: number
          id: string
          restaurant_location_id: string
          section: string
          table_number: string
        }[]
      }
      get_partner_subscription_status: {
        Args: { partner_user_id: string }
        Returns: {
          features: Json
          has_active_subscription: boolean
          plan_name: string
          subscription_status: string
        }[]
      }
      get_public_restaurant_locations: {
        Args: Record<PropertyKey, never>
        Returns: {
          address: string
          city: string
          created_at: string
          id: string
          operating_hours: Json
          restaurant_id: string
          state: string
          updated_at: string
          zip: string
        }[]
      }
      get_restaurant_contact_info: {
        Args: { location_id: string }
        Returns: {
          email: string
          phone: string
        }[]
      }
      get_restaurant_location_details: {
        Args: { location_id: string }
        Returns: {
          address: string
          city: string
          created_at: string
          email: string
          has_contact_access: boolean
          id: string
          operating_hours: Json
          phone: string
          restaurant_id: string
          state: string
          updated_at: string
          zip: string
        }[]
      }
      get_user_role: {
        Args: Record<PropertyKey, never> | { user_id: string }
        Returns: string
      }
      has_menu_category_permission: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_restaurant_admin: {
        Args: { restaurant_id: string }
        Returns: boolean
      }
      is_staff: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      remove_user_role: {
        Args: { p_role_name: string; p_user_id: string }
        Returns: undefined
      }
      sync_user_roles: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      user_has_role: {
        Args:
          | { required_role: string; user_id: string }
          | { role_name: string; user_id: number }
        Returns: boolean
      }
      user_roles: {
        Args:
          | Record<PropertyKey, never>
          | { required_role: string; user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
