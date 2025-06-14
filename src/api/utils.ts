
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
  console.error("API Error:", error);
  const errorMessage = customMessage || "An error occurred while connecting to the server.";
  toast.error(errorMessage);
  return { error: errorMessage };
};

/**
 * Type guard to check if an API response is an error object
 */
export const isApiError = (data: any): data is { error: string | null | undefined } => {
  return typeof data === 'object' && data !== null && 'error' in data;
};
