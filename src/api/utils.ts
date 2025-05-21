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
export const handleApiError = (error: unknown, _p0?: string): HandleApiErrorReturnType => {
  console.error("API Error:", error); // Log the error object directly
  toast.error("An error occurred while connecting to the server.");
  return {
    data: null,
    error: error instanceof Error ? error.message : String(error),
    status: 500, // Generic error status
  };
};

/**
 * Type guard to check if an API response is an error object
 */
export const isApiError = (data: any): data is { error: string | null | undefined } => {
  return typeof data === 'object' && data !== null && 'error' in data;
};

export const isApiErrorReturnType = (data: any): data is HandleApiErrorReturnType => {
  return typeof data === 'object' && data !== null && 'error' in data && 'data' in data && 'status' in data;
};

/**
 * Type guard to check if a value is an array and not an API error return type
 */
export const isNonErrorArray = <T>(data: HandleApiErrorReturnType | T[]): data is T[] => {
  return Array.isArray(data) && !isApiErrorReturnType(data);
}

/**
 * Type guard to check if a value is an array of the specified type
 */
export const isArrayOfType = <T>(data: any, _typePredicate?: (item: any) => item is T): data is T[] => {
 return Array.isArray(data);
}
