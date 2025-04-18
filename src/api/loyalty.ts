
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";

// Mock data for loyalty points since the tables don't exist yet
const MOCK_LOYALTY_DATA = {
  tiers: {
    Bronze: { min: 0, max: 199 },
    Silver: { min: 200, max: 499 },
    Gold: { min: 500, max: 999 },
    Platinum: { min: 1000, max: Infinity }
  },
  rewards: [
    { id: '1', name: 'Free Dessert', description: 'Complimentary dessert with any main course', points_required: 100 },
    { id: '2', name: 'Priority Seating', description: 'Skip the waitlist at participating restaurants', points_required: 250 },
    { id: '3', name: '10% Discount', description: '10% off your entire bill', points_required: 400 },
    { id: '4', name: 'Chef\'s Table Experience', description: 'Exclusive dining at the chef\'s table', points_required: 800 }
  ]
};

// Type definitions for loyalty-related data
type LoyaltyPoints = {
  user_id: string;
  points: number;
  tier: string;
};

type LoyaltyReward = {
  id: string;
  name: string;
  description: string;
  points_required: number;
};

type LoyaltyRedemption = {
  id: string;
  user_id: string;
  reward_id: string;
  points_used: number;
  created_at: string;
  reward?: LoyaltyReward;
};

export const loyaltyApi = {
  getUserPoints: async (userId: string): Promise<LoyaltyPoints> => {
    try {
      // Since the loyalty_points table doesn't exist, return mock data
      // In a real implementation, this would query the database
      const points = Math.floor(Math.random() * 1200); // Random points between 0-1200
      const tier = getTierFromPoints(points);
      
      return { user_id: userId, points, tier };
    } catch (error) {
      console.error("Error in getUserPoints:", error);
      return { user_id: userId, points: 0, tier: "Bronze" };
    }
  },
  
  addPoints: async (userId: string, points: number): Promise<LoyaltyPoints> => {
    try {
      // Mock implementation - in reality, this would update the database
      const currentPoints = await loyaltyApi.getUserPoints(userId);
      const newTotal = currentPoints.points + points;
      const tier = getTierFromPoints(newTotal);
      
      return { 
        user_id: userId, 
        points: newTotal, 
        tier 
      };
    } catch (error) {
      console.error("Error in addPoints:", error);
      return { user_id: userId, points, tier: getTierFromPoints(points) };
    }
  },
  
  getRewards: async (): Promise<LoyaltyReward[]> => {
    try {
      // Return mock rewards data
      return MOCK_LOYALTY_DATA.rewards;
    } catch (error) {
      console.error("Error in getRewards:", error);
      return [];
    }
  },
  
  redeemReward: async (userId: string, rewardId: string): Promise<{success: boolean, redemption: LoyaltyRedemption, newPointsBalance: number}> => {
    try {
      const userPoints = await loyaltyApi.getUserPoints(userId);
      const reward = MOCK_LOYALTY_DATA.rewards.find(r => r.id === rewardId);
      
      if (!reward) {
        throw new Error("Reward not found");
      }
      
      if (userPoints.points < reward.points_required) {
        throw new Error("Not enough points to redeem this reward");
      }
      
      // Mock redemption process
      const newTotal = userPoints.points - reward.points_required;
      
      // Return success response with mock data
      return {
        success: true,
        redemption: {
          id: Math.random().toString(36).substring(2, 15),
          user_id: userId,
          reward_id: rewardId,
          points_used: reward.points_required,
          created_at: new Date().toISOString(),
          reward
        },
        newPointsBalance: newTotal
      };
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  getUserRedemptionHistory: async (userId: string): Promise<LoyaltyRedemption[]> => {
    try {
      // Mock redemption history
      return [
        {
          id: '1',
          user_id: userId,
          reward_id: '2',
          points_used: 250,
          created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
          reward: MOCK_LOYALTY_DATA.rewards[1]
        },
        {
          id: '2',
          user_id: userId,
          reward_id: '1',
          points_used: 100,
          created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
          reward: MOCK_LOYALTY_DATA.rewards[0]
        }
      ];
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
