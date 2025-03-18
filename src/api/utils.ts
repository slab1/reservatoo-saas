
import { toast } from "sonner";

// Error handling helper
export const handleApiError = (error: unknown) => {
  console.error("API Error:", error);
  toast.error("An error occurred while connecting to the server.");
  return Promise.reject(error);
};
