
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { LoyaltyPoints, LoyaltyReward, LoyaltyRedemption, LoyaltyTransaction } from "./types";
import { toast } from "sonner";

export const loyaltyApi = {
  /**
   * Get loyalty points for a user
   */
  getUserPoints: async (userId: string): Promise<LoyaltyPoints | null> => {
    try {
      const { data, error } = await supabase
        .from("loyalty_points")
        .select("*")
        .eq("user_id", userId)
        .single();
      
      if (error) {
        if (error.code === "PGRST116") { // No rows found
          // Create a new loyalty points record for the user
          return loyaltyApi.createUserPoints(userId);
        }
        throw error;
      }
      
      return data as LoyaltyPoints;
    } catch (error) {
      console.error("Error getting user points:", error);
      return handleApiError(error);
    }
  },

  /**
   * Create initial loyalty points for a user
   */
  createUserPoints: async (userId: string): Promise<LoyaltyPoints | null> => {
    try {
      const { data, error } = await supabase
        .from("loyalty_points")
        .insert({
          user_id: userId,
          points: 0,
          tier: "Bronze"
        })
        .select()
        .single();
      
      if (error) throw error;
      
      return data as LoyaltyPoints;
    } catch (error) {
      console.error("Error creating user points:", error);
      return handleApiError(error);
    }
  },

  /**
   * Get loyalty points with transaction history
   */
  getUserPointsWithHistory: async (userId: string): Promise<LoyaltyPoints & { transaction_history: LoyaltyTransaction[] } | null> => {
    try {
      // Get the user's points
      const pointsData = await loyaltyApi.getUserPoints(userId);
      
      if (!pointsData) return null;
      
      // Get the transaction history
      const { data: transactions, error: transactionError } = await supabase
        .from("loyalty_transactions")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      
      if (transactionError) throw transactionError;
      
      // Combine the data
      return {
        ...pointsData,
        transaction_history: transactions as LoyaltyTransaction[]
      };
    } catch (error) {
      console.error("Error getting user points with history:", error);
      return handleApiError(error);
    }
  },

  /**
   * Add points to a user's account
   */
  addPoints: async (userId: string, points: number, reason: string): Promise<boolean> => {
    try {
      // First, get the current points
      const currentPoints = await loyaltyApi.getUserPoints(userId);
      
      if (!currentPoints) {
        throw new Error("User points not found");
      }
      
      // Start a transaction
      const { data: _, error: pointsError } = await supabase
        .from("loyalty_points")
        .update({
          points: currentPoints.points + points,
          updated_at: new Date().toISOString()
        })
        .eq("user_id", userId);
      
      if (pointsError) throw pointsError;
      
      // Log the transaction
      const { error: transactionError } = await supabase
        .from("loyalty_transactions")
        .insert({
          user_id: userId,
          points,
          reason
        });
      
      if (transactionError) throw transactionError;
      
      // Check if user should be upgraded to a new tier
      await loyaltyApi.checkAndUpdateTier(userId);
      
      toast.success(`Added ${points} loyalty points!`);
      return true;
    } catch (error) {
      console.error("Error adding points:", error);
      toast.error("Failed to add loyalty points.");
      return false;
    }
  },

  /**
   * Check and update a user's loyalty tier based on their points
   */
  checkAndUpdateTier: async (userId: string): Promise<boolean> => {
    try {
      const points = await loyaltyApi.getUserPoints(userId);
      
      if (!points) return false;
      
      let newTier = points.tier;
      
      // Update tier based on points
      if (points.points >= 1000) {
        newTier = "Platinum";
      } else if (points.points >= 500) {
        newTier = "Gold";
      } else if (points.points >= 200) {
        newTier = "Silver";
      } else {
        newTier = "Bronze";
      }
      
      // Only update if tier changed
      if (newTier !== points.tier) {
        const { error } = await supabase
          .from("loyalty_points")
          .update({
            tier: newTier,
            updated_at: new Date().toISOString()
          })
          .eq("user_id", userId);
        
        if (error) throw error;
        
        if (newTier !== "Bronze") {
          toast.success(`Congratulations! You've been upgraded to ${newTier} tier!`);
        }
      }
      
      return true;
    } catch (error) {
      console.error("Error updating tier:", error);
      return false;
    }
  },

  /**
   * Get available loyalty rewards
   */
  getAvailableRewards: async (): Promise<LoyaltyReward[]> => {
    try {
      const { data, error } = await supabase
        .from("loyalty_rewards")
        .select("*")
        .eq("is_active", true)
        .order("points_required", { ascending: true });
      
      if (error) throw error;
      
      return data as LoyaltyReward[];
    } catch (error) {
      console.error("Error getting available rewards:", error);
      return handleApiError(error);
    }
  },

  /**
   * Redeem a reward
   */
  redeemReward: async (userId: string, rewardId: string): Promise<boolean> => {
    try {
      // Get the reward details first
      const { data: reward, error: rewardError } = await supabase
        .from("loyalty_rewards")
        .select("*")
        .eq("id", rewardId)
        .single();
      
      if (rewardError) throw rewardError;
      
      // Get the user's current points
      const userPoints = await loyaltyApi.getUserPoints(userId);
      
      if (!userPoints) {
        throw new Error("User points not found");
      }
      
      // Check if user has enough points
      if (userPoints.points < (reward as LoyaltyReward).points_required) {
        toast.error("You don't have enough points for this reward");
        return false;
      }
      
      // Start a transaction to deduct points
      const { error: pointsError } = await supabase
        .from("loyalty_points")
        .update({
          points: userPoints.points - (reward as LoyaltyReward).points_required,
          updated_at: new Date().toISOString()
        })
        .eq("user_id", userId);
      
      if (pointsError) throw pointsError;
      
      // Record the redemption
      const { error: redemptionError } = await supabase
        .from("loyalty_redemptions")
        .insert({
          user_id: userId,
          reward_id: rewardId,
          points_used: (reward as LoyaltyReward).points_required
        });
      
      if (redemptionError) throw redemptionError;
      
      // Log the transaction
      const { error: transactionError } = await supabase
        .from("loyalty_transactions")
        .insert({
          user_id: userId,
          points: -(reward as LoyaltyReward).points_required,
          reason: `Redeemed reward: ${(reward as LoyaltyReward).name}`
        });
      
      if (transactionError) throw transactionError;
      
      toast.success(`You've redeemed ${(reward as LoyaltyReward).name}!`);
      return true;
    } catch (error) {
      console.error("Error redeeming reward:", error);
      toast.error("Failed to redeem reward");
      return false;
    }
  },

  /**
   * Get user's redemption history
   */
  getUserRedemptionHistory: async (userId: string): Promise<LoyaltyRedemption[]> => {
    try {
      const { data, error } = await supabase
        .from("loyalty_redemptions")
        .select("*, reward:reward_id(*)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      
      return data as unknown as LoyaltyRedemption[];
    } catch (error) {
      console.error("Error getting redemption history:", error);
      return handleApiError(error);
    }
  }
};
