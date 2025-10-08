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
      customer_preferences: {
        Row: {
          accessibility_needs: string[] | null
          created_at: string | null
          customer_id: string | null
          dietary_restrictions: string[] | null
          id: string
          notification_preferences: Json | null
          preferred_cuisines: string[] | null
          seating_preferences: Json | null
          updated_at: string | null
        }
        Insert: {
          accessibility_needs?: string[] | null
          created_at?: string | null
          customer_id?: string | null
          dietary_restrictions?: string[] | null
          id?: string
          notification_preferences?: Json | null
          preferred_cuisines?: string[] | null
          seating_preferences?: Json | null
          updated_at?: string | null
        }
        Update: {
          accessibility_needs?: string[] | null
          created_at?: string | null
          customer_id?: string | null
          dietary_restrictions?: string[] | null
          id?: string
          notification_preferences?: Json | null
          preferred_cuisines?: string[] | null
          seating_preferences?: Json | null
          updated_at?: string | null
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          body_html: string
          body_text: string
          created_at: string | null
          id: string
          is_active: boolean | null
          subject: string
          template_name: string
          updated_at: string | null
          variables: Json | null
        }
        Insert: {
          body_html: string
          body_text: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          subject: string
          template_name: string
          updated_at?: string | null
          variables?: Json | null
        }
        Update: {
          body_html?: string
          body_text?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          subject?: string
          template_name?: string
          updated_at?: string | null
          variables?: Json | null
        }
        Relationships: []
      }
      error_logs: {
        Row: {
          created_at: string | null
          customer_id: string | null
          error_context: Json | null
          error_message: string
          id: string
        }
        Insert: {
          created_at?: string | null
          customer_id?: string | null
          error_context?: Json | null
          error_message: string
          id?: string
        }
        Update: {
          created_at?: string | null
          customer_id?: string | null
          error_context?: Json | null
          error_message?: string
          id?: string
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
          {
            foreignKeyName: "floor_plans_restaurant_location_id_fkey"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations_public"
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
          customer_id: string
          id: string
          points: number
          tier: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          customer_id: string
          id?: string
          points?: number
          tier?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          id?: string
          points?: number
          tier?: string
          updated_at?: string
        }
        Relationships: []
      }
      loyalty_points_transactions: {
        Row: {
          balance_after: number
          created_at: string
          customer_id: string
          description: string | null
          id: string
          points: number
          program_id: string
          restaurant_id: string
          transaction_type: string
        }
        Insert: {
          balance_after: number
          created_at?: string
          customer_id: string
          description?: string | null
          id?: string
          points: number
          program_id: string
          restaurant_id: string
          transaction_type: string
        }
        Update: {
          balance_after?: number
          created_at?: string
          customer_id?: string
          description?: string | null
          id?: string
          points?: number
          program_id?: string
          restaurant_id?: string
          transaction_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_points_transactions_customer_id_profiles_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loyalty_points_transactions_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "restaurant_loyalty_programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loyalty_points_transactions_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loyalty_points_transactions_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
        ]
      }
      loyalty_redemptions: {
        Row: {
          created_at: string
          customer_id: string
          id: string
          points_used: number
          reward_id: string
        }
        Insert: {
          created_at?: string
          customer_id: string
          id?: string
          points_used: number
          reward_id: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          id?: string
          points_used?: number
          reward_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_redemptions_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "user_loyalty_points"
            referencedColumns: ["id"]
          },
        ]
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
          {
            foreignKeyName: "marketing_campaigns_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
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
          {
            foreignKeyName: "marketing_subscribers_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_categories: {
        Row: {
          created_at: string
          description: string | null
          display_order: number | null
          id: string
          name: string
          restaurant_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number | null
          id?: string
          name: string
          restaurant_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number | null
          id?: string
          name?: string
          restaurant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_categories_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "menu_categories_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_items: {
        Row: {
          category_id: string | null
          chef_user_id: string | null
          created_at: string
          description: string | null
          dietary_info: string[] | null
          display_order: number | null
          id: string
          image_url: string | null
          ingredients: string[] | null
          is_available: boolean
          name: string
          prep_time_minutes: number | null
          price: number
          restaurant_id: string | null
          updated_at: string
        }
        Insert: {
          category_id?: string | null
          chef_user_id?: string | null
          created_at?: string
          description?: string | null
          dietary_info?: string[] | null
          display_order?: number | null
          id?: string
          image_url?: string | null
          ingredients?: string[] | null
          is_available?: boolean
          name: string
          prep_time_minutes?: number | null
          price: number
          restaurant_id?: string | null
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          chef_user_id?: string | null
          created_at?: string
          description?: string | null
          dietary_info?: string[] | null
          display_order?: number | null
          id?: string
          image_url?: string | null
          ingredients?: string[] | null
          is_available?: boolean
          name?: string
          prep_time_minutes?: number | null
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
            foreignKeyName: "fk_menu_items_restaurant"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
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
          {
            foreignKeyName: "partner_restaurants_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
        ]
      }
      password_reset_audit: {
        Row: {
          created_at: string | null
          customer_id: string | null
          email: string
          id: string
          ip_address: unknown | null
          reset_completed_at: string | null
          reset_requested_at: string | null
          status: string | null
          user_agent: string | null
        }
        Insert: {
          created_at?: string | null
          customer_id?: string | null
          email: string
          id?: string
          ip_address?: unknown | null
          reset_completed_at?: string | null
          reset_requested_at?: string | null
          status?: string | null
          user_agent?: string | null
        }
        Update: {
          created_at?: string | null
          customer_id?: string | null
          email?: string
          id?: string
          ip_address?: unknown | null
          reset_completed_at?: string | null
          reset_requested_at?: string | null
          status?: string | null
          user_agent?: string | null
        }
        Relationships: []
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
          address: string | null
          avatar_url: string | null
          created_at: string | null
          date_of_birth: string | null
          email: string
          email_verified: boolean | null
          employment_status: string | null
          first_name: string | null
          full_name: string | null
          hire_date: string | null
          id: string
          is_admin: boolean | null
          last_login_at: string | null
          last_name: string | null
          loyalty_points: number | null
          marketing_opt_in: boolean | null
          notification_settings: Json | null
          phone: string | null
          phone_number: string | null
          preferences: Json | null
          role: string | null
          staff_role: string | null
          timezone: string | null
          updated_at: string | null
          user_type: string | null
          verification_status: string | null
          website: string | null
        }
        Insert: {
          address?: string | null
          avatar_url?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          email: string
          email_verified?: boolean | null
          employment_status?: string | null
          first_name?: string | null
          full_name?: string | null
          hire_date?: string | null
          id: string
          is_admin?: boolean | null
          last_login_at?: string | null
          last_name?: string | null
          loyalty_points?: number | null
          marketing_opt_in?: boolean | null
          notification_settings?: Json | null
          phone?: string | null
          phone_number?: string | null
          preferences?: Json | null
          role?: string | null
          staff_role?: string | null
          timezone?: string | null
          updated_at?: string | null
          user_type?: string | null
          verification_status?: string | null
          website?: string | null
        }
        Update: {
          address?: string | null
          avatar_url?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          email?: string
          email_verified?: boolean | null
          employment_status?: string | null
          first_name?: string | null
          full_name?: string | null
          hire_date?: string | null
          id?: string
          is_admin?: boolean | null
          last_login_at?: string | null
          last_name?: string | null
          loyalty_points?: number | null
          marketing_opt_in?: boolean | null
          notification_settings?: Json | null
          phone?: string | null
          phone_number?: string | null
          preferences?: Json | null
          role?: string | null
          staff_role?: string | null
          timezone?: string | null
          updated_at?: string | null
          user_type?: string | null
          verification_status?: string | null
          website?: string | null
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
          {
            foreignKeyName: "promotions_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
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
          {
            foreignKeyName: "recipes_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items_public"
            referencedColumns: ["id"]
          },
        ]
      }
      reservations: {
        Row: {
          booking_source: string | null
          check_in_time: string | null
          check_out_time: string | null
          confirmation_code: string | null
          created_at: string
          customer_id: string
          deposit_amount: number | null
          estimated_duration: number | null
          id: string
          party_size: number
          reservation_date: string
          reservation_time: string
          restaurant_location_id: string | null
          special_requests: string | null
          status: string
          table_id: string | null
          time_slot_id: string | null
          total_amount: number | null
          updated_at: string
        }
        Insert: {
          booking_source?: string | null
          check_in_time?: string | null
          check_out_time?: string | null
          confirmation_code?: string | null
          created_at?: string
          customer_id: string
          deposit_amount?: number | null
          estimated_duration?: number | null
          id?: string
          party_size: number
          reservation_date: string
          reservation_time: string
          restaurant_location_id?: string | null
          special_requests?: string | null
          status?: string
          table_id?: string | null
          time_slot_id?: string | null
          total_amount?: number | null
          updated_at?: string
        }
        Update: {
          booking_source?: string | null
          check_in_time?: string | null
          check_out_time?: string | null
          confirmation_code?: string | null
          created_at?: string
          customer_id?: string
          deposit_amount?: number | null
          estimated_duration?: number | null
          id?: string
          party_size?: number
          reservation_date?: string
          reservation_time?: string
          restaurant_location_id?: string | null
          special_requests?: string | null
          status?: string
          table_id?: string | null
          time_slot_id?: string | null
          total_amount?: number | null
          updated_at?: string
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
            foreignKeyName: "fk_reservations_location"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations_public"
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
            foreignKeyName: "reservations_restaurant_location_id_fkey"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations_public"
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
            foreignKeyName: "reservations_time_slot_id_fkey"
            columns: ["time_slot_id"]
            isOneToOne: false
            referencedRelation: "time_slots"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_analytics: {
        Row: {
          average_party_size: number | null
          cancellations: number | null
          created_at: string | null
          customer_feedback_score: number | null
          date: string
          id: string
          marketing_campaign_effectiveness: Json | null
          menu_item_popularity: Json | null
          no_shows: number | null
          online_bookings: number | null
          peak_hours_data: Json | null
          phone_bookings: number | null
          restaurant_id: string
          revenue: number | null
          staff_performance: Json | null
          table_utilization: Json | null
          total_customers: number | null
          total_reservations: number | null
          updated_at: string | null
          walk_ins: number | null
        }
        Insert: {
          average_party_size?: number | null
          cancellations?: number | null
          created_at?: string | null
          customer_feedback_score?: number | null
          date: string
          id?: string
          marketing_campaign_effectiveness?: Json | null
          menu_item_popularity?: Json | null
          no_shows?: number | null
          online_bookings?: number | null
          peak_hours_data?: Json | null
          phone_bookings?: number | null
          restaurant_id: string
          revenue?: number | null
          staff_performance?: Json | null
          table_utilization?: Json | null
          total_customers?: number | null
          total_reservations?: number | null
          updated_at?: string | null
          walk_ins?: number | null
        }
        Update: {
          average_party_size?: number | null
          cancellations?: number | null
          created_at?: string | null
          customer_feedback_score?: number | null
          date?: string
          id?: string
          marketing_campaign_effectiveness?: Json | null
          menu_item_popularity?: Json | null
          no_shows?: number | null
          online_bookings?: number | null
          peak_hours_data?: Json | null
          phone_bookings?: number | null
          restaurant_id?: string
          revenue?: number | null
          staff_performance?: Json | null
          table_utilization?: Json | null
          total_customers?: number | null
          total_reservations?: number | null
          updated_at?: string | null
          walk_ins?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_analytics_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_analytics_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_branches: {
        Row: {
          address: string
          capacity: number | null
          created_at: string | null
          email: string
          id: string
          is_active: boolean | null
          name: string
          operating_hours: Json
          phone_number: string
          restaurant_id: string
          restaurant_manager_id: string | null
          timezone: string
          updated_at: string | null
        }
        Insert: {
          address: string
          capacity?: number | null
          created_at?: string | null
          email: string
          id?: string
          is_active?: boolean | null
          name: string
          operating_hours: Json
          phone_number: string
          restaurant_id: string
          restaurant_manager_id?: string | null
          timezone: string
          updated_at?: string | null
        }
        Update: {
          address?: string
          capacity?: number | null
          created_at?: string | null
          email?: string
          id?: string
          is_active?: boolean | null
          name?: string
          operating_hours?: Json
          phone_number?: string
          restaurant_id?: string
          restaurant_manager_id?: string | null
          timezone?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_branches_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_branches_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_branches_restaurant_manager_id_profiles_fkey"
            columns: ["restaurant_manager_id"]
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
      restaurant_feedback: {
        Row: {
          comment: string | null
          created_at: string | null
          customer_id: string
          feedback_date: string | null
          id: string
          rating: number
          reservation_id: string | null
          responded: boolean | null
          response_date: string | null
          response_text: string | null
          restaurant_id: string
          updated_at: string | null
        }
        Insert: {
          comment?: string | null
          created_at?: string | null
          customer_id: string
          feedback_date?: string | null
          id?: string
          rating: number
          reservation_id?: string | null
          responded?: boolean | null
          response_date?: string | null
          response_text?: string | null
          restaurant_id: string
          updated_at?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string | null
          customer_id?: string
          feedback_date?: string | null
          id?: string
          rating?: number
          reservation_id?: string | null
          responded?: boolean | null
          response_date?: string | null
          response_text?: string | null
          restaurant_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_feedback_customer_id_profiles_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_feedback_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "bookings_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_feedback_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_feedback_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_feedback_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
        ]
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
          {
            foreignKeyName: "restaurant_gallery_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_locations: {
        Row: {
          address: string
          city: string
          country: string | null
          created_at: string
          deleted_at: string | null
          email: string | null
          id: string
          latitude: number | null
          longitude: number | null
          operating_hours: Json | null
          phone: string
          phone_number: string | null
          restaurant_id: string
          state: string
          updated_at: string
          zip: string
          zip_code: string | null
        }
        Insert: {
          address: string
          city: string
          country?: string | null
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          operating_hours?: Json | null
          phone: string
          phone_number?: string | null
          restaurant_id: string
          state: string
          updated_at?: string
          zip: string
          zip_code?: string | null
        }
        Update: {
          address?: string
          city?: string
          country?: string | null
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          operating_hours?: Json | null
          phone?: string
          phone_number?: string | null
          restaurant_id?: string
          state?: string
          updated_at?: string
          zip?: string
          zip_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_restaurant_locations_restaurant"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_restaurant_locations_restaurant"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_loyalty_programs: {
        Row: {
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          is_active: boolean
          name: string
          points_multiplier: number
          redemption_rules: Json
          restaurant_id: string
          signup_bonus_points: number
          start_date: string
          terms_and_conditions_url: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean
          name: string
          points_multiplier?: number
          redemption_rules: Json
          restaurant_id: string
          signup_bonus_points?: number
          start_date: string
          terms_and_conditions_url?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean
          name?: string
          points_multiplier?: number
          redemption_rules?: Json
          restaurant_id?: string
          signup_bonus_points?: number
          start_date?: string
          terms_and_conditions_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_loyalty_programs_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_loyalty_programs_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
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
          customer_id: string | null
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
        }
        Insert: {
          address?: Json | null
          business_email: string
          business_license?: string | null
          business_name: string
          business_phone: string
          contact_name: string
          created_at?: string | null
          customer_id?: string | null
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
        }
        Update: {
          address?: Json | null
          business_email?: string
          business_license?: string | null
          business_name?: string
          business_phone?: string
          contact_name?: string
          created_at?: string | null
          customer_id?: string | null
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
      restaurant_photos: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          restaurant_id: string
          updated_at: string | null
          uploaded_at: string | null
          uploaded_by: string
          url: string
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          restaurant_id: string
          updated_at?: string | null
          uploaded_at?: string | null
          uploaded_by: string
          url: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          restaurant_id?: string
          updated_at?: string | null
          uploaded_at?: string | null
          uploaded_by?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_photos_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_photos_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_photos_uploaded_by_profiles_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_reviews: {
        Row: {
          comment: string | null
          created_at: string
          customer_id: string | null
          helpful_count: number
          id: string
          owner_response: string | null
          owner_response_at: string | null
          rating: number
          restaurant_id: string | null
          updated_at: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          customer_id?: string | null
          helpful_count?: number
          id?: string
          owner_response?: string | null
          owner_response_at?: string | null
          rating: number
          restaurant_id?: string | null
          updated_at?: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          customer_id?: string | null
          helpful_count?: number
          id?: string
          owner_response?: string | null
          owner_response_at?: string | null
          rating?: number
          restaurant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_reviews_customer_id_profiles_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_reviews_customer_id_profiles_fkey_2"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_reviews_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_reviews_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_settings: {
        Row: {
          accepts_online_orders: boolean | null
          auto_confirm_reservations: boolean | null
          cancellation_policy: string | null
          created_at: string | null
          currency: string | null
          id: string
          max_party_size: number | null
          min_party_size: number | null
          no_show_policy: string | null
          online_payment_enabled: boolean | null
          reservation_buffer_time_minutes: number | null
          restaurant_id: string
          service_charge_rate: number | null
          table_turn_time_minutes: number | null
          tax_rate: number | null
          updated_at: string | null
        }
        Insert: {
          accepts_online_orders?: boolean | null
          auto_confirm_reservations?: boolean | null
          cancellation_policy?: string | null
          created_at?: string | null
          currency?: string | null
          id?: string
          max_party_size?: number | null
          min_party_size?: number | null
          no_show_policy?: string | null
          online_payment_enabled?: boolean | null
          reservation_buffer_time_minutes?: number | null
          restaurant_id: string
          service_charge_rate?: number | null
          table_turn_time_minutes?: number | null
          tax_rate?: number | null
          updated_at?: string | null
        }
        Update: {
          accepts_online_orders?: boolean | null
          auto_confirm_reservations?: boolean | null
          cancellation_policy?: string | null
          created_at?: string | null
          currency?: string | null
          id?: string
          max_party_size?: number | null
          min_party_size?: number | null
          no_show_policy?: string | null
          online_payment_enabled?: boolean | null
          reservation_buffer_time_minutes?: number | null
          restaurant_id?: string
          service_charge_rate?: number | null
          table_turn_time_minutes?: number | null
          tax_rate?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_settings_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: true
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_settings_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: true
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_staff: {
        Row: {
          created_at: string | null
          hire_date: string | null
          id: string
          is_active: boolean | null
          profile_id: string
          restaurant_id: string
          role: string
          salary: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          hire_date?: string | null
          id?: string
          is_active?: boolean | null
          profile_id: string
          restaurant_id: string
          role: string
          salary?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          hire_date?: string | null
          id?: string
          is_active?: boolean | null
          profile_id?: string
          restaurant_id?: string
          role?: string
          salary?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_staff_profile_id_profiles_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_staff_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_staff_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants: {
        Row: {
          address: Json | null
          admin_id: string | null
          amenities: string[] | null
          booking_settings: Json | null
          cancellation_policy: Json | null
          capacity: number | null
          contact_info: Json | null
          created_at: string
          cuisine: string | null
          cuisine_type: string | null
          description: string | null
          features: string | null
          id: string
          image_url: string | null
          images: Json | null
          is_active: boolean | null
          name: string
          opening_hours: Json | null
          operating_hours: Json | null
          price: string | null
          price_range: number | null
          rating: number | null
          rating_avg: number | null
          rating_count: number | null
          restaurant_location_id: string | null
          slug: string
          social_media: Json | null
          timezone: string | null
          updated_at: string
        }
        Insert: {
          address?: Json | null
          admin_id?: string | null
          amenities?: string[] | null
          booking_settings?: Json | null
          cancellation_policy?: Json | null
          capacity?: number | null
          contact_info?: Json | null
          created_at?: string
          cuisine?: string | null
          cuisine_type?: string | null
          description?: string | null
          features?: string | null
          id?: string
          image_url?: string | null
          images?: Json | null
          is_active?: boolean | null
          name: string
          opening_hours?: Json | null
          operating_hours?: Json | null
          price?: string | null
          price_range?: number | null
          rating?: number | null
          rating_avg?: number | null
          rating_count?: number | null
          restaurant_location_id?: string | null
          slug: string
          social_media?: Json | null
          timezone?: string | null
          updated_at?: string
        }
        Update: {
          address?: Json | null
          admin_id?: string | null
          amenities?: string[] | null
          booking_settings?: Json | null
          cancellation_policy?: Json | null
          capacity?: number | null
          contact_info?: Json | null
          created_at?: string
          cuisine?: string | null
          cuisine_type?: string | null
          description?: string | null
          features?: string | null
          id?: string
          image_url?: string | null
          images?: Json | null
          is_active?: boolean | null
          name?: string
          opening_hours?: Json | null
          operating_hours?: Json | null
          price?: string | null
          price_range?: number | null
          rating?: number | null
          rating_avg?: number | null
          rating_count?: number | null
          restaurant_location_id?: string | null
          slug?: string
          social_media?: Json | null
          timezone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurants_restaurant_location_id_fkey"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurants_restaurant_location_id_fkey"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations_public"
            referencedColumns: ["id"]
          },
        ]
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
          customer_id: string | null
          id: string
          review_id: string | null
        }
        Insert: {
          created_at?: string
          customer_id?: string | null
          id?: string
          review_id?: string | null
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          id?: string
          review_id?: string | null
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
          customer_id: string | null
          description: string | null
          id: string
          reason: string
          review_id: string | null
          status: string
        }
        Insert: {
          created_at?: string
          customer_id?: string | null
          description?: string | null
          id?: string
          reason: string
          review_id?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          description?: string | null
          id?: string
          reason?: string
          review_id?: string | null
          status?: string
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
          customer_id: string
          id: string
          new_role: string | null
          old_role: string | null
          reason: string | null
        }
        Insert: {
          changed_at?: string | null
          changed_by?: string | null
          customer_id: string
          id?: string
          new_role?: string | null
          old_role?: string | null
          reason?: string | null
        }
        Update: {
          changed_at?: string | null
          changed_by?: string | null
          customer_id?: string
          id?: string
          new_role?: string | null
          old_role?: string | null
          reason?: string | null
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
      staff_schedule_preferences: {
        Row: {
          availability: boolean | null
          created_at: string | null
          day_of_week: string
          id: string
          preferred_shift_type_id: string | null
          staff_id: string | null
          updated_at: string | null
        }
        Insert: {
          availability?: boolean | null
          created_at?: string | null
          day_of_week: string
          id?: string
          preferred_shift_type_id?: string | null
          staff_id?: string | null
          updated_at?: string | null
        }
        Update: {
          availability?: boolean | null
          created_at?: string | null
          day_of_week?: string
          id?: string
          preferred_shift_type_id?: string | null
          staff_id?: string | null
          updated_at?: string | null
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
        ]
      }
      staff_time_off_requests: {
        Row: {
          created_at: string | null
          end_date: string
          id: string
          reason: string | null
          staff_id: string | null
          start_date: string
          status: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          end_date: string
          id?: string
          reason?: string | null
          staff_id?: string | null
          start_date: string
          status: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          end_date?: string
          id?: string
          reason?: string | null
          staff_id?: string | null
          start_date?: string
          status?: string
          updated_at?: string | null
        }
        Relationships: []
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
            foreignKeyName: "stock_levels_restaurant_location_id_fkey"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_levels_restaurant_location_id_fkey"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations_public"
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
          {
            foreignKeyName: "stock_transactions_restaurant_location_id_fkey"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations_public"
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
          {
            foreignKeyName: "table_layouts_restaurant_location_id_fkey"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations_public"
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
          {
            foreignKeyName: "table_sections_restaurant_location_id_fkey"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations_public"
            referencedColumns: ["id"]
          },
        ]
      }
      tables: {
        Row: {
          capacity: number
          combinable_with: string[] | null
          created_at: string
          dimensions: Json | null
          features: string[] | null
          id: string
          is_available: boolean
          layout_position: Json | null
          max_party_size: number | null
          min_party_size: number | null
          position_data: Json | null
          pricing_multiplier: number | null
          restaurant_location_id: string
          section: string | null
          section_id: string | null
          shape: string | null
          table_number: string
          table_type: string | null
          updated_at: string
        }
        Insert: {
          capacity: number
          combinable_with?: string[] | null
          created_at?: string
          dimensions?: Json | null
          features?: string[] | null
          id?: string
          is_available?: boolean
          layout_position?: Json | null
          max_party_size?: number | null
          min_party_size?: number | null
          position_data?: Json | null
          pricing_multiplier?: number | null
          restaurant_location_id: string
          section?: string | null
          section_id?: string | null
          shape?: string | null
          table_number: string
          table_type?: string | null
          updated_at?: string
        }
        Update: {
          capacity?: number
          combinable_with?: string[] | null
          created_at?: string
          dimensions?: Json | null
          features?: string[] | null
          id?: string
          is_available?: boolean
          layout_position?: Json | null
          max_party_size?: number | null
          min_party_size?: number | null
          position_data?: Json | null
          pricing_multiplier?: number | null
          restaurant_location_id?: string
          section?: string | null
          section_id?: string | null
          shape?: string | null
          table_number?: string
          table_type?: string | null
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
            foreignKeyName: "tables_restaurant_location_id_fkey"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations_public"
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
        Relationships: []
      }
      time_slots: {
        Row: {
          capacity: number | null
          created_at: string | null
          day_of_week: number
          end_time: string
          id: string
          is_bookable: boolean | null
          restaurant_id: string
          start_time: string
          updated_at: string | null
        }
        Insert: {
          capacity?: number | null
          created_at?: string | null
          day_of_week: number
          end_time: string
          id?: string
          is_bookable?: boolean | null
          restaurant_id: string
          start_time: string
          updated_at?: string | null
        }
        Update: {
          capacity?: number | null
          created_at?: string | null
          day_of_week?: number
          end_time?: string
          id?: string
          is_bookable?: boolean | null
          restaurant_id?: string
          start_time?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "time_slots_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "time_slots_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
        ]
      }
      user_favorites: {
        Row: {
          created_at: string
          customer_id: string
          id: string
          restaurant_id: string
        }
        Insert: {
          created_at?: string
          customer_id: string
          id?: string
          restaurant_id: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          id?: string
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_favorites_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_favorites_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
        ]
      }
      user_loyalty_points: {
        Row: {
          created_at: string
          customer_id: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          points_required: number
          restaurant_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          customer_id: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          points_required: number
          restaurant_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          points_required?: number
          restaurant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_loyalty_points_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_loyalty_points_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
        ]
      }
      user_payment_methods: {
        Row: {
          account_identifier: string
          created_at: string
          customer_id: string
          expires_at: string | null
          id: string
          is_default: boolean
          payment_method_type: string
          provider: string
          updated_at: string
        }
        Insert: {
          account_identifier: string
          created_at?: string
          customer_id: string
          expires_at?: string | null
          id?: string
          is_default?: boolean
          payment_method_type: string
          provider: string
          updated_at?: string
        }
        Update: {
          account_identifier?: string
          created_at?: string
          customer_id?: string
          expires_at?: string | null
          id?: string
          is_default?: boolean
          payment_method_type?: string
          provider?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_payment_methods_customer_id_profiles_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          customer_id: string
          id: string
          profile_id: string | null
          restaurant_id: string | null
          role: string
          role_assigned_at: string
          role_id: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          customer_id?: string
          id?: string
          profile_id?: string | null
          restaurant_id?: string | null
          role?: string
          role_assigned_at?: string
          role_id: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          id?: string
          profile_id?: string | null
          restaurant_id?: string | null
          role?: string
          role_assigned_at?: string
          role_id?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      waitlist_entries: {
        Row: {
          created_at: string
          customer_id: string | null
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
        }
        Insert: {
          created_at?: string
          customer_id?: string | null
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
        }
        Update: {
          created_at?: string
          customer_id?: string | null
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
        }
        Relationships: [
          {
            foreignKeyName: "waitlist_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "waitlist_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      bookings_view: {
        Row: {
          created_at: string | null
          id: string | null
          party_size: number | null
          reservation_date: string | null
          reservation_time: string | null
          restaurant_location_id: string | null
          special_requests: string | null
          status: string | null
          table_id: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string | null
          party_size?: number | null
          reservation_date?: string | null
          reservation_time?: string | null
          restaurant_location_id?: string | null
          special_requests?: string | null
          status?: string | null
          table_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          party_size?: number | null
          reservation_date?: string | null
          reservation_time?: string | null
          restaurant_location_id?: string | null
          special_requests?: string | null
          status?: string | null
          table_id?: string | null
          updated_at?: string | null
          user_id?: string | null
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
            foreignKeyName: "fk_reservations_location"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations_public"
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
            foreignKeyName: "reservations_restaurant_location_id_fkey"
            columns: ["restaurant_location_id"]
            isOneToOne: false
            referencedRelation: "restaurant_locations_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "tables"
            referencedColumns: ["id"]
          },
        ]
      }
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
        Insert: {
          bio?: string | null
          created_at?: string | null
          general_location?: string | null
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
          bio?: string | null
          created_at?: string | null
          general_location?: string | null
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
      loyalty_balances: {
        Row: {
          customer_id: string | null
          loyalty_program_id: string | null
          restaurant_id: string | null
          total_points: number | null
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_points_transactions_customer_id_profiles_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loyalty_points_transactions_program_id_fkey"
            columns: ["loyalty_program_id"]
            isOneToOne: false
            referencedRelation: "restaurant_loyalty_programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loyalty_points_transactions_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loyalty_points_transactions_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_items_public: {
        Row: {
          description: string | null
          id: string | null
          item_name: string | null
          price: number | null
          restaurant_id: string | null
          restaurant_name: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_menu_items_restaurant"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_menu_items_restaurant"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_locations_public: {
        Row: {
          address: string | null
          city: string | null
          id: string | null
          restaurant_id: string | null
          restaurant_name: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_restaurant_locations_restaurant"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_restaurant_locations_restaurant"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants_public"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants_public: {
        Row: {
          created_at: string | null
          cuisine: string | null
          description: string | null
          features: string | null
          id: string | null
          image_url: string | null
          name: string | null
          opening_hours: Json | null
          price_range: string | null
          rating: number | null
        }
        Insert: {
          created_at?: string | null
          cuisine?: string | null
          description?: string | null
          features?: string | null
          id?: string | null
          image_url?: string | null
          name?: string | null
          opening_hours?: Json | null
          price_range?: never
          rating?: number | null
        }
        Update: {
          created_at?: string | null
          cuisine?: string | null
          description?: string | null
          features?: string | null
          id?: string | null
          image_url?: string | null
          name?: string | null
          opening_hours?: Json | null
          price_range?: never
          rating?: number | null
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
      can_access_restaurant: {
        Args: { _customer_id: string; _restaurant_id: string }
        Returns: boolean
      }
      can_manage_restaurant: {
        Args: { _customer_id: string; _restaurant_id: string }
        Returns: boolean
      }
      can_manage_role: {
        Args:
          | { manager_role: string; target_role: string }
          | { target_role: string }
        Returns: boolean
      }
      can_view_all_reservations: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      check_can_manage_user_roles: {
        Args: {
          caller_uuid: string
          check_type: string
          target_profile_uuid: string
        }
        Returns: boolean
      }
      check_password_reset_rate_limit: {
        Args: { user_email: string }
        Returns: boolean
      }
      cleanup_expired_password_resets: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      decrement_helpful_count: {
        Args: { review_id: string }
        Returns: undefined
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
      get_current_user_role: {
        Args: Record<PropertyKey, never>
        Returns: string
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
      get_user_highest_role: {
        Args: { _customer_id: string }
        Returns: string
      }
      get_user_role: {
        Args: Record<PropertyKey, never> | { user_id: string }
        Returns: string
      }
      has_menu_category_permission: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      has_role: {
        Args: { _customer_id: string; _role: string }
        Returns: boolean
      }
      has_role_group: {
        Args: { _customer_id: string; _group_name: string }
        Returns: boolean
      }
      has_role_level: {
        Args: { _customer_id: string; _min_level: number }
        Returns: boolean
      }
      increment_helpful_count: {
        Args: { review_id: string }
        Returns: undefined
      }
      is_admin_user: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_restaurant_admin: {
        Args:
          | { p_restaurant: string; p_user: string }
          | { restaurant_id: string }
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
