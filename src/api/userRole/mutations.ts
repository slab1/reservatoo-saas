
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "../utils";
import { UserRole, ApiErrorResponse } from "../types";
import { UserRoleResponse } from "./types";
import { errorTracker } from "@/utils/error-tracking";

export const updateUserRole = async (userId: string, role: UserRole): Promise<UserRoleResponse | ApiErrorResponse> => {
  try {
    const { data: authData } = await supabase.auth.getUser();
    const currentUserId = authData?.user?.id;

    if (currentUserId === userId) {
      const { data: currentRoleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("customer_id", currentUserId)
        .single();

      if (currentRoleData?.role === 'superadmin' && role !== 'superadmin') {
        throw new Error("Superadmins cannot downgrade their own role");
      }
    }

    const { data: existingRole } = await supabase
      .from("user_roles")
      .select("id")
      .eq("customer_id", userId)
      .single();

    let data: any = null;
    let error: Error | null = null;

    if (existingRole) {
      const response = await supabase
        .from("user_roles")
        .update({ role })
        .eq("customer_id", userId)
        .select()
        .single();

      data = response.data;
      error = response.error;
    } else {
      const response = await supabase
        .from("user_roles")
        .insert({ customer_id: userId, role } as any)
        .select()
        .single();

      data = response.data;
      error = response.error;
    }

    if (error) throw error;

    return {
      id: data?.id,
      role: data?.role as UserRole
    };
  } catch (error) {
    errorTracker.captureError(error as Error, 'error', {
      context: 'update_user_role',
      userId,
      role
    });
    return handleApiError(error);
  }
};

export const createUserRole = async (userId: string, role: UserRole): Promise<UserRoleResponse | ApiErrorResponse> => {
  try {
    const { data: existingRole } = await supabase
      .from("user_roles")
      .select("id")
      .eq("customer_id", userId)
      .single();

    if (existingRole) {
      return await updateUserRole(userId, role);
    }

    const { data, error } = await supabase
      .from("user_roles")
      .insert({ customer_id: userId, role } as any)
      .select()
      .single();

    if (error) throw error;

    return {
      id: data?.id,
      role: data?.role as UserRole
    };
  } catch (error) {
    errorTracker.captureError(error as Error, 'error', {
      context: 'create_user_role',
      userId,
      role
    });
    return handleApiError(error);
  }
};
