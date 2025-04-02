
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";

export const loyaltyApi = {
  getUserPoints: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("loyalty_points")
        .select("*")
        .eq("user_id", userId)
        .single();
      
      if (error) {
        if (error.code === "PGRST116") {
          // No record found, return 0 points
          return { points: 0, tier: "Bronze" };
        }
        throw error;
      }
      
      return data;
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  addPoints: async (userId: string, points: number) => {
    try {
      // First check if user already has a loyalty record
      const { data: existingRecord, error: lookupError } = await supabase
        .from("loyalty_points")
        .select("*")
        .eq("user_id", userId)
        .single();
      
      if (lookupError && lookupError.code !== "PGRST116") {
        throw lookupError;
      }
      
      if (existingRecord) {
        // Update existing record
        const newTotal = existingRecord.points + points;
        const tier = getTierFromPoints(newTotal);
        
        const { data, error } = await supabase
          .from("loyalty_points")
          .update({ 
            points: newTotal, 
            tier,
            updated_at: new Date().toISOString()
          })
          .eq("id", existingRecord.id)
          .select()
          .single();
        
        if (error) throw error;
        return data;
      } else {
        // Create new record
        const tier = getTierFromPoints(points);
        
        const { data, error } = await supabase
          .from("loyalty_points")
          .insert({ 
            user_id: userId, 
            points,
            tier
          })
          .select()
          .single();
        
        if (error) throw error;
        return data;
      }
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  getRewards: async () => {
    try {
      const { data, error } = await supabase
        .from("loyalty_rewards")
        .select("*")
        .order("points_required", { ascending: true });
      
      if (error) throw error;
      return data;
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  redeemReward: async (userId: string, rewardId: string) => {
    try {
      // Start a transaction
      const { data: reward, error: rewardError } = await supabase
        .from("loyalty_rewards")
        .select("*")
        .eq("id", rewardId)
        .single();
      
      if (rewardError) throw rewardError;
      
      const { data: userPoints, error: pointsError } = await supabase
        .from("loyalty_points")
        .select("*")
        .eq("user_id", userId)
        .single();
      
      if (pointsError) throw pointsError;
      
      if (userPoints.points < reward.points_required) {
        throw new Error("Not enough points to redeem this reward");
      }
      
      // Deduct points
      const newTotal = userPoints.points - reward.points_required;
      const tier = getTierFromPoints(newTotal);
      
      const { error: updateError } = await supabase
        .from("loyalty_points")
        .update({ 
          points: newTotal,
          tier,
          updated_at: new Date().toISOString()
        })
        .eq("id", userPoints.id);
      
      if (updateError) throw updateError;
      
      // Record redemption
      const { data: redemption, error: redemptionError } = await supabase
        .from("loyalty_redemptions")
        .insert({
          user_id: userId,
          reward_id: rewardId,
          points_used: reward.points_required
        })
        .select()
        .single();
      
      if (redemptionError) throw redemptionError;
      
      return {
        success: true,
        redemption,
        newPointsBalance: newTotal
      };
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  getUserRedemptionHistory: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("loyalty_redemptions")
        .select(`
          *,
          reward:reward_id (*)
        `)
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data;
    } catch (error) {
      return handleApiError(error);
    }
  }
};

// Helper function to determine tier based on points
function getTierFromPoints(points: number): string {
  if (points >= 1000) return "Platinum";
  if (points >= 500) return "Gold";
  if (points >= 200) return "Silver";
  return "Bronze";
}
