
import { toast } from "sonner";
import { HandleApiErrorReturnType } from './types';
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
    return {} as Json // Return empty object on error
  }
};

// Enhanced error handling helper with detailed logging
export const handleApiError = (error: unknown, customMessage?: string): { error: string } => {
  console.error("API Error details:", error);
  
  let errorMessage = customMessage || "An error occurred while connecting to the server.";
  
  // Extract more specific error information
  if (error && typeof error === 'object') {
    if ('message' in error && typeof error.message === 'string') {
      errorMessage = customMessage || error.message;
    } else if ('error' in error && typeof error.error === 'string') {
      errorMessage = customMessage || error.error;
    }
  }
  
  console.error("Processed error message:", errorMessage);
  toast.error(errorMessage);
  
  return { error: errorMessage };
};

/**
 * Type guard to check if an API response is an error object
 */
export const isApiError = (data: any): data is { error: string | null | undefined } => {
  return typeof data === 'object' && data !== null && 'error' in data;
};
