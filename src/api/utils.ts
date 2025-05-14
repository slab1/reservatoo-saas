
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
  console.error("API Error:", error); // Log the error object directly
  toast.error("An error occurred while connecting to the server.");
  return Promise.reject(error);
};
