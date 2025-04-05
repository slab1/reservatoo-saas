
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { toast } from "sonner";

// Type definitions for loyalty-related data
export type LoyaltyPoints = {
  user_id: string;
  points: number;
  tier: string;
  transaction_history?: LoyaltyTransaction[];
};

export type LoyaltyReward = {
  id: string;
  name: string;
  description: string;
  points_required: number;
  is_active: boolean;
};

export type LoyaltyTier = {
  name: string;
  min: number;
  max: number;
  benefits: string[];
};

export type LoyaltyRedemption = {
  id: string;
  user_id: string;
  reward_id: string;
  points_used: number;
  created_at: string;
  reward?: LoyaltyReward;
};

export type LoyaltyTransaction = {
  id: string;
  user_id: string;
  points: number; // Can be positive (earned) or negative (spent)
  reason: string;
  created_at: string;
};

// The tiers lookup table
const LOYALTY_TIERS: Record<string, LoyaltyTier> = {
  Bronze: { 
    name: 'Bronze', 
    min: 0, 
    max: 199,
    benefits: [
      'Earn 1 point for every $5 spent',
      'Birthday reward notification',
    ]
  },
  Silver: { 
    name: 'Silver', 
    min: 200, 
    max: 499,
    benefits: [
      'Earn 1.5 points for every $5 spent',
      'Priority waitlist',
      'Birthday reward notification',
    ]
  },
  Gold: { 
    name: 'Gold', 
    min: 500, 
    max: 999,
    benefits: [
      'Earn 2 points for every $5 spent',
      'Priority waitlist',
      'Complimentary dessert on birthday',
      'Free dessert once per month',
    ]
  },
  Platinum: { 
    name: 'Platinum', 
    min: 1000, 
    max: Infinity,
    benefits: [
      'Earn 3 points for every $5 spent',
      'VIP waitlist priority',
      'Complimentary bottle of wine on birthday',
      'Monthly dining credit',
      'No cancellation fees',
    ] 
  }
};

export const loyaltyApi = {
  getUserPoints: async (userId: string): Promise<LoyaltyPoints> => {
    try {
      // Get user points from the loyalty_points table
      const { data: pointsData, error: pointsError } = await supabase
        .from('loyalty_points')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (pointsError) {
        console.log("No existing loyalty points record found, creating new one");
        
        // If no record exists, create a new one with 0 points
        const { data: newPointsData, error: newPointsError } = await supabase
          .from('loyalty_points')
          .insert({
            user_id: userId,
            points: 0,
            tier: 'Bronze'
          })
          .select('*')
          .single();
        
        if (newPointsError) {
          console.error("Error creating loyalty points record:", newPointsError);
          return { user_id: userId, points: 0, tier: "Bronze" };
        }
        
        return newPointsData as LoyaltyPoints;
      }
      
      // Get the transaction history
      const { data: transactionHistory } = await supabase
        .from('loyalty_transactions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(10);
      
      return { 
        ...pointsData,
        transaction_history: transactionHistory as LoyaltyTransaction[] || []
      } as LoyaltyPoints;
    } catch (error) {
      console.error("Error in getUserPoints:", error);
      return { user_id: userId, points: 0, tier: "Bronze" };
    }
  },
  
  // Add points to a user's account
  addPoints: async (userId: string, points: number, reason: string): Promise<LoyaltyPoints> => {
    try {
      // First, get current points
      const currentData = await loyaltyApi.getUserPoints(userId);
      const newTotal = currentData.points + points;
      const newTier = getTierFromPoints(newTotal);
      
      // Record the transaction
      const { error: transactionError } = await supabase
        .from('loyalty_transactions')
        .insert({
          user_id: userId,
          points: points,
          reason: reason,
          created_at: new Date().toISOString()
        });
      
      if (transactionError) throw transactionError;
      
      // Update the points total
      const { data, error } = await supabase
        .from('loyalty_points')
        .update({ 
          points: newTotal, 
          tier: newTier,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId)
        .select('*')
        .single();
      
      if (error) throw error;
      
      // Check if user has gone up a tier
      if (newTier !== currentData.tier) {
        toast.success(`Congratulations! You've reached ${newTier} tier!`);
      }
      
      return data as LoyaltyPoints;
    } catch (error) {
      console.error("Error in addPoints:", error);
      return handleApiError(error);
    }
  },
  
  // Get all available rewards
  getRewards: async (): Promise<LoyaltyReward[]> => {
    try {
      const { data, error } = await supabase
        .from('loyalty_rewards')
        .select('*')
        .eq('is_active', true)
        .order('points_required', { ascending: true });
      
      if (error) throw error;
      return data as LoyaltyReward[];
    } catch (error) {
      console.error("Error in getRewards:", error);
      return [];
    }
  },
  
  // Get tier benefits
  getTierBenefits: (tier: string): string[] => {
    return LOYALTY_TIERS[tier]?.benefits || [];
  },
  
  // Get all tiers
  getAllTiers: (): LoyaltyTier[] => {
    return Object.values(LOYALTY_TIERS);
  },
  
  // Redeem a reward
  redeemReward: async (userId: string, rewardId: string): Promise<{success: boolean, redemption: LoyaltyRedemption | null, newPointsBalance: number}> => {
    try {
      // Get user points
      const userPoints = await loyaltyApi.getUserPoints(userId);
      
      // Get reward details
      const { data: reward, error: rewardError } = await supabase
        .from('loyalty_rewards')
        .select('*')
        .eq('id', rewardId)
        .single();
      
      if (rewardError || !reward) {
        throw new Error("Reward not found");
      }
      
      if (userPoints.points < reward.points_required) {
        throw new Error("Not enough points to redeem this reward");
      }
      
      // Start a transaction
      // 1. Record the redemption
      const { data: redemptionData, error: redemptionError } = await supabase
        .from('loyalty_redemptions')
        .insert({
          user_id: userId,
          reward_id: rewardId,
          points_used: reward.points_required,
          created_at: new Date().toISOString()
        })
        .select('*')
        .single();
      
      if (redemptionError) throw redemptionError;
      
      // 2. Deduct points from user balance
      const newTotal = userPoints.points - reward.points_required;
      const newTier = getTierFromPoints(newTotal);
      
      const { data: updatedPoints, error: pointsError } = await supabase
        .from('loyalty_points')
        .update({
          points: newTotal,
          tier: newTier,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId)
        .select('*')
        .single();
      
      if (pointsError) throw pointsError;
      
      // 3. Record the transaction
      await supabase
        .from('loyalty_transactions')
        .insert({
          user_id: userId,
          points: -reward.points_required,
          reason: `Redeemed: ${reward.name}`,
          created_at: new Date().toISOString()
        });
      
      return {
        success: true,
        redemption: {
          ...redemptionData,
          reward
        } as LoyaltyRedemption,
        newPointsBalance: newTotal
      };
    } catch (error: any) {
      console.error("Error in redeemReward:", error);
      toast.error(error.message || "Failed to redeem reward");
      return {
        success: false,
        redemption: null,
        newPointsBalance: 0
      };
    }
  },
  
  // Get user's redemption history
  getUserRedemptionHistory: async (userId: string): Promise<LoyaltyRedemption[]> => {
    try {
      const { data, error } = await supabase
        .from('loyalty_redemptions')
        .select(`
          *,
          reward:reward_id(*)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as unknown as LoyaltyRedemption[];
    } catch (error) {
      console.error("Error getting redemption history:", error);
      return [];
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
