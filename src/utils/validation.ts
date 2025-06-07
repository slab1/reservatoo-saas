
import { z } from 'zod';

// Common validation schemas
export const validationSchemas = {
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().regex(/^[\+]?[1-9][\d]{0,15}$/, 'Please enter a valid phone number'),
  name: z.string().min(2, 'Name must be at least 2 characters').max(50, 'Name must be less than 50 characters'),
  password: z.string().min(8, 'Password must be at least 8 characters').regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
    'Password must contain at least one uppercase letter, one lowercase letter, and one number'
  ),
  partySize: z.number().min(1, 'Party size must be at least 1').max(20, 'Party size cannot exceed 20'),
  date: z.string().refine((date) => {
    const selectedDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return selectedDate >= today;
  }, 'Date cannot be in the past'),
  rating: z.number().min(1, 'Rating must be at least 1').max(5, 'Rating cannot exceed 5'),
  restaurantName: z.string().min(2, 'Restaurant name must be at least 2 characters').max(100, 'Restaurant name must be less than 100 characters'),
  address: z.string().min(5, 'Address must be at least 5 characters').max(200, 'Address must be less than 200 characters'),
  city: z.string().min(2, 'City must be at least 2 characters').max(50, 'City must be less than 50 characters'),
  state: z.string().min(2, 'State must be at least 2 characters').max(50, 'State must be less than 50 characters'),
  zipCode: z.string().regex(/^\d{5}(-\d{4})?$/, 'Please enter a valid ZIP code'),
  price: z.number().min(0, 'Price cannot be negative').max(1000000, 'Price is too high'),
  url: z.string().url('Please enter a valid URL').optional().or(z.literal('')),
  specialRequests: z.string().max(500, 'Special requests must be less than 500 characters').optional(),
};

// Reservation validation
export const reservationValidation = z.object({
  restaurantId: z.string().uuid('Invalid restaurant ID'),
  partySize: validationSchemas.partySize,
  date: validationSchemas.date,
  time: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter a valid time'),
  firstName: validationSchemas.name,
  lastName: validationSchemas.name,
  email: validationSchemas.email,
  phone: validationSchemas.phone,
  specialRequests: validationSchemas.specialRequests,
});

// User profile validation
export const profileValidation = z.object({
  firstName: validationSchemas.name,
  lastName: validationSchemas.name,
  email: validationSchemas.email,
  phone: validationSchemas.phone.optional(),
});

// Restaurant validation
export const restaurantValidation = z.object({
  name: validationSchemas.restaurantName,
  description: z.string().min(10, 'Description must be at least 10 characters').max(1000, 'Description must be less than 1000 characters'),
  cuisine: z.string().min(2, 'Cuisine must be specified'),
  price: z.enum(['$', '$$', '$$$', '$$$$'], { required_error: 'Price range must be selected' }),
  address: validationSchemas.address,
  city: validationSchemas.city,
  state: validationSchemas.state,
  zipCode: validationSchemas.zipCode,
  phone: validationSchemas.phone,
  email: validationSchemas.email.optional(),
  imageUrl: validationSchemas.url,
  features: z.string().optional(),
});

// Review validation
export const reviewValidation = z.object({
  rating: validationSchemas.rating,
  comment: z.string().min(10, 'Review must be at least 10 characters').max(1000, 'Review must be less than 1000 characters'),
  restaurantId: z.string().uuid('Invalid restaurant ID'),
});

// Search validation
export const searchValidation = z.object({
  query: z.string().min(1, 'Search query cannot be empty').max(100, 'Search query is too long'),
  cuisine: z.array(z.string()).optional(),
  priceRange: z.array(z.enum(['$', '$$', '$$$', '$$$$'])).optional(),
  rating: z.number().min(1).max(5).optional(),
  city: z.string().optional(),
});

// Input sanitization
export const sanitizeInput = {
  text: (input: string): string => {
    return input.trim().replace(/[<>]/g, '');
  },
  
  email: (input: string): string => {
    return input.trim().toLowerCase();
  },
  
  phone: (input: string): string => {
    return input.replace(/[^\d+\-\(\)\s]/g, '');
  },
  
  number: (input: string): number => {
    const num = parseFloat(input.replace(/[^\d.-]/g, ''));
    return isNaN(num) ? 0 : num;
  },
  
  boolean: (input: any): boolean => {
    return Boolean(input);
  },
};

// Rate limiting utility
export class RateLimiter {
  private requests: Map<string, number[]> = new Map();
  
  constructor(
    private maxRequests: number = 10,
    private windowMs: number = 60000 // 1 minute
  ) {}
  
  isAllowed(identifier: string): boolean {
    const now = Date.now();
    const requests = this.requests.get(identifier) || [];
    
    // Remove old requests outside the window
    const validRequests = requests.filter(time => now - time < this.windowMs);
    
    if (validRequests.length >= this.maxRequests) {
      return false;
    }
    
    validRequests.push(now);
    this.requests.set(identifier, validRequests);
    return true;
  }
  
  getRemainingRequests(identifier: string): number {
    const requests = this.requests.get(identifier) || [];
    const now = Date.now();
    const validRequests = requests.filter(time => now - time < this.windowMs);
    return Math.max(0, this.maxRequests - validRequests.length);
  }
}

// Security utilities
export const securityUtils = {
  // XSS prevention
  escapeHtml: (unsafe: string): string => {
    return unsafe
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  },
  
  // CSRF token generation
  generateCSRFToken: (): string => {
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15);
  },
  
  // Password strength checker
  checkPasswordStrength: (password: string): {
    score: number;
    feedback: string[];
  } => {
    const feedback: string[] = [];
    let score = 0;
    
    if (password.length >= 8) score += 1;
    else feedback.push('Password should be at least 8 characters');
    
    if (/[a-z]/.test(password)) score += 1;
    else feedback.push('Add lowercase letters');
    
    if (/[A-Z]/.test(password)) score += 1;
    else feedback.push('Add uppercase letters');
    
    if (/\d/.test(password)) score += 1;
    else feedback.push('Add numbers');
    
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    else feedback.push('Add special characters');
    
    return { score, feedback };
  },
};

export type ReservationData = z.infer<typeof reservationValidation>;
export type ProfileData = z.infer<typeof profileValidation>;
export type RestaurantData = z.infer<typeof restaurantValidation>;
export type ReviewData = z.infer<typeof reviewValidation>;
export type SearchData = z.infer<typeof searchValidation>;
