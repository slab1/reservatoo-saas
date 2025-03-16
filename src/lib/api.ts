
import { toast } from "sonner";

// Base API configuration
const API_URL = "https://api.yourservice.com"; // Replace with your actual API URL

// Error handling helper
const handleApiError = (error: unknown) => {
  console.error("API Error:", error);
  toast.error("An error occurred while connecting to the server.");
  return Promise.reject(error);
};

// Generic request function with error handling
async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_URL}${endpoint}`;
  
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Request failed with status ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    return handleApiError(error) as Promise<T>;
  }
}

// Auth API calls
export const authApi = {
  login: (email: string, password: string) => 
    fetchApi<{ user: any; token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
    
  signup: (name: string, email: string, password: string) => 
    fetchApi<{ user: any; token: string }>("/auth/signup", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    }),
    
  updateProfile: (userId: string, data: any) => 
    fetchApi<{ user: any }>(`/users/${userId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
};

// Restaurant API calls
export const restaurantApi = {
  getAll: () => 
    fetchApi<any[]>("/restaurants"),
    
  getById: (id: string) => 
    fetchApi<any>(`/restaurants/${id}`),
};

// Booking API calls
export const bookingApi = {
  create: (data: any) => 
    fetchApi<any>("/bookings", {
      method: "POST",
      body: JSON.stringify(data),
    }),
    
  getByUser: (userId: string) => 
    fetchApi<any[]>(`/users/${userId}/bookings`),
    
  cancel: (bookingId: string) => 
    fetchApi<void>(`/bookings/${bookingId}/cancel`, {
      method: "POST",
    }),
};

export default {
  auth: authApi,
  restaurants: restaurantApi,
  bookings: bookingApi,
};
