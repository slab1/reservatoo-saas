
import { toast } from "sonner";
import { Json } from './types';

export const convertToJson = (input: unknown): Json => {
  try {
    if (typeof input === 'object' && input !== null) {
      return Object.keys(input).reduce((acc, key) => {
        acc[key] = convertToJson(input[key]);
        return acc;
      }, {} as { [key: string]: Json });
    }
    return input as Json;
  } catch (error) {
    console.error("Error converting to JSON:", error);
    return null;
  }
};

// Enhanced error handling helper with detailed logging
export const handleApiError = (error: unknown) => {
  console.error("API Error:", error);
  
  let errorMessage = "An error occurred while connecting to the server.";
  
  if (error instanceof Error) {
    console.error("Error details:", error.message);
    
    // More specific error messages based on error type
    if (error.message.includes("network") || error.message.includes("fetch")) {
      errorMessage = "Network error. Please check your connection.";
    } else if (error.message.includes("timeout")) {
      errorMessage = "Request timed out. Please try again later.";
    } else if (error.message.includes("permission") || error.message.includes("401") || error.message.includes("403")) {
      errorMessage = "You don't have permission to perform this action.";
    }
  }
  
  toast.error(errorMessage);
  return Promise.reject(error);
};
