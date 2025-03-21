
import { toast } from "sonner";
// filepath: c:\Users\slabl\reservatoo-saas\src\utils.ts
import { Json } from './types';

export const convertToJson = (input: unknown): Json => {
  if (typeof input === 'object' && input !== null) {
    return Object.keys(input).reduce((acc, key) => {
      acc[key] = convertToJson(input[key]);
      return acc;
    }, {} as { [key: string]: Json });
  }
  return input as Json;
};
// Error handling helper
export const handleApiError = (error: unknown) => {
  console.error("API Error:", error);
  toast.error("An error occurred while connecting to the server.");
  return Promise.reject(error);
};
