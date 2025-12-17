import { supabase } from '@/integrations/supabase/client';
import { handleApiError } from './utils';
import { StaffRole } from './types';

// Types for staff
export interface Staff {
  staff_role: StaffRole;
  employment_status: string;
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  role: string;
  status: 'active' | 'inactive' | 'terminated';
  hire_date: string;
  termination_date?: string;
  created_at: string;
  updated_at: string;
}

export const staffApi = {
  async getAll(): Promise<Staff[]> {
    try {
      const { data, error } = await (supabase as any).from('staff').select('*');
      if (error) throw error;
      return data as Staff[];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },
  async getById(id: string): Promise<Staff | null> {
    try {
      const { data, error } = await (supabase as any).from('staff').select('*').eq('id', id).single();
      if (error) throw error;
      return data as Staff;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },
  async create(staff: Omit<Staff, 'id' | 'created_at' | 'updated_at'>): Promise<Staff | null> {
    try {
      const { data, error } = await (supabase as any).from('staff').insert(staff).select().single();
      if (error) throw error;
      return data as Staff;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },
  async update(id: string, updates: Partial<Staff>): Promise<Staff | null> {
    try {
      const { data, error } = await (supabase as any).from('staff').update(updates).eq('id', id).select().single();
      if (error) throw error;
      return data as Staff;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },
  async delete(id: string): Promise<boolean> {
    try {
      const { error } = await (supabase as any).from('staff').delete().eq('id', id);
      if (error) throw error;
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },
};
export type { StaffRole };

