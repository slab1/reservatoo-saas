import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { LoyaltyPoints, LoyaltyReward, LoyaltyRedemption, LoyaltyTransaction } from "./types";
import { toast } from "sonner";

// Export these types for use in components - using export type for isolation mode
export type { LoyaltyReward, LoyaltyTransaction }; 

export const loyaltyApi = {
  /**
   * Get loyalty points for a user
   */
  getUserPoints: async (userId: string): Promise<LoyaltyPoints | null> => {
    try {
      // We need to cast the table name to any to avoid TypeScript errors
      // This is because the Supabase types don't know about our custom tables yet
      const { data, error } = await supabase
        .from('loyalty_points' as any)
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
      
      return data as unknown as LoyaltyPoints;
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
        .from('loyalty_points' as any)
        .insert({
          user_id: userId,
          points: 0,
          tier: "Bronze"
        })
        .select()
        .single();
      
      if (error) throw error;
      
      return data as unknown as LoyaltyPoints;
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
        .from('loyalty_transactions' as any)
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      
      if (transactionError) throw transactionError;
      
      // Combine the data
      return {
        ...pointsData,
        transaction_history: transactions as unknown as LoyaltyTransaction[]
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
        .from('loyalty_points' as any)
        .update({
          points: currentPoints.points + points,
          updated_at: new Date().toISOString()
        })
        .eq("user_id", userId);
      
      if (pointsError) throw pointsError;
      
      // Log the transaction
      const { error: transactionError } = await supabase
        .from('loyalty_transactions' as any)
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
          .from('loyalty_points' as any)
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
        .from('loyalty_rewards' as any)
        .select("*")
        .eq("is_active", true)
        .order("points_required", { ascending: true });
      
      if (error) throw error;
      
      return data as unknown as LoyaltyReward[];
    } catch (error) {
      console.error("Error getting available rewards:", error);
      return handleApiError(error);
    }
  },

  /**
   * Redeem a reward
   */
  redeemReward: async (userId: string, rewardId: string): Promise<{ success: boolean; newPointsBalance?: number }> => {
    try {
      // Get the reward details first
      const { data: reward, error: rewardError } = await supabase
        .from('loyalty_rewards' as any)
        .select("*")
        .eq("id", rewardId)
        .single();
      
      if (rewardError) throw rewardError;
      
      // Get the user's current points
      const userPoints = await loyaltyApi.getUserPoints(userId);
      
      if (!userPoints) {
        throw new Error("User points not found");
      }
      
      const typedReward = reward as unknown as LoyaltyReward;
      
      // Check if user has enough points
      if (userPoints.points < typedReward.points_required) {
        toast.error("You don't have enough points for this reward");
        return { success: false };
      }
      
      // Start a transaction to deduct points
      const newPointsBalance = userPoints.points - typedReward.points_required;
      const { error: pointsError } = await supabase
        .from('loyalty_points' as any)
        .update({
          points: newPointsBalance,
          updated_at: new Date().toISOString()
        })
        .eq("user_id", userId);
      
      if (pointsError) throw pointsError;
      
      // Record the redemption
      const { error: redemptionError } = await supabase
        .from('loyalty_redemptions' as any)
        .insert({
          user_id: userId,
          reward_id: rewardId,
          points_used: typedReward.points_required
        });
      
      if (redemptionError) throw redemptionError;
      
      // Log the transaction
      const { error: transactionError } = await supabase
        .from('loyalty_transactions' as any)
        .insert({
          user_id: userId,
          points: -typedReward.points_required,
          reason: `Redeemed reward: ${typedReward.name}`
        });
      
      if (transactionError) throw transactionError;
      
      toast.success(`You've redeemed ${typedReward.name}!`);
      return { success: true, newPointsBalance };
    } catch (error) {
      console.error("Error redeeming reward:", error);
      toast.error("Failed to redeem reward");
      return { success: false };
    }
  },

  /**
   * Get user's redemption history
   */
  getUserRedemptionHistory: async (userId: string): Promise<LoyaltyRedemption[]> => {
    try {
      const { data, error } = await supabase
        .from('loyalty_redemptions' as any)
        .select(`*, reward:reward_id(*)`)
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      
      return data as unknown as LoyaltyRedemption[];
    } catch (error) {
      console.error("Error getting redemption history:", error);
      return handleApiError(error);
    }
  },

  /**
   * Helper method for components that need rewards
   */
  getRewards: async (): Promise<LoyaltyReward[]> => {
    return loyaltyApi.getAvailableRewards();
  },

  /**
   * Get tier benefits for display
   */
  getTierBenefits: () => {
    return {
      Bronze: ["Earn base points", "Birthday bonus"],
      Silver: ["5% bonus points", "Special offers", "Priority reservations"],
      Gold: ["10% bonus points", "Free appetizer", "VIP service", "Priority waitlist"],
      Platinum: ["15% bonus points", "Free dessert", "Dedicated concierge", "Special events access"]
    };
  }
};
