
import { z } from 'zod';

// Common validation schemas
export const emailSchema = z.string().email('Please enter a valid email address');
export const phoneSchema = z.string().min(10, 'Phone number must be at least 10 digits');
export const requiredStringSchema = z.string().min(1, 'This field is required');
export const numberSchema = z.number().min(0, 'Must be a positive number');

// Business-specific schemas
export const businessInfoSchema = z.object({
  businessName: requiredStringSchema,
  businessEmail: emailSchema,
  businessPhone: phoneSchema,
  contactName: requiredStringSchema,
  businessLicense: z.string().optional(),
  taxId: z.string().optional(),
});

export const addressSchema = z.object({
  street: requiredStringSchema,
  city: requiredStringSchema,
  state: requiredStringSchema,
  zipCode: requiredStringSchema,
  country: z.string().default('US'),
});

export const reservationSchema = z.object({
  partySize: z.number().min(1, 'Party size must be at least 1').max(20, 'Party size cannot exceed 20'),
  reservationDate: z.string().min(1, 'Please select a date'),
  reservationTime: z.string().min(1, 'Please select a time'),
  specialRequests: z.string().optional(),
});

// Validation helper functions
export const validateEmail = (email: string): boolean => {
  return emailSchema.safeParse(email).success;
};

export const validatePhone = (phone: string): boolean => {
  return phoneSchema.safeParse(phone).success;
};

export const sanitizeInput = (input: string): string => {
  return input.trim().replace(/[<>]/g, '');
};

export const securityUtils = {
  validateEmail,
  validatePhone,
  sanitizeInput,
};
