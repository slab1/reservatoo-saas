import { supabase } from '@/integrations/supabase/client';
import { handleApiError } from './utils';
import { getDynamicTableQuery } from '@/utils/supabase-helpers';

// Event type definition
export interface Event {
  id: string;
  name: string;
  description?: string;
  date: string;
  start_time: string;
  end_time: string;
  location: string;
  capacity: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const eventsApi = {
  async getAll(): Promise<Event[]> {
    try {
      // Use dynamic table query since events may not be in generated types
      const { data, error } = await getDynamicTableQuery('events');
      if (error) throw error;
      return (data || []) as Event[];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  async getById(id: string): Promise<Event | null> {
    try {
      const { data, error } = await getDynamicTableQuery('events')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data as Event;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  async create(event: Omit<Event, 'id' | 'created_at' | 'updated_at'>): Promise<Event | null> {
    try {
      const { data, error } = await (supabase as any)
        .from('events')
        .insert([event])
        .select()
        .single();
      if (error) throw error;
      return data as Event;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  async update(id: string, updates: Partial<Event>): Promise<Event | null> {
    try {
      const { data, error } = await (supabase as any)
        .from('events')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as Event;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  async delete(id: string): Promise<boolean> {
    try {
      const { error } = await (supabase as any)
        .from('events')
        .delete()
        .eq('id', id);
      if (error) throw error;
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },
};
