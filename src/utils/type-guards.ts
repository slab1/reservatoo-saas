// Type guards and type utilities for better type safety

import { ApiErrorResponse } from '@/api/types';

export const isApiError = (data: any): data is ApiErrorResponse => {
  return data && typeof data === 'object' && 'error' in data;
};

export const isValidString = (value: any): value is string => {
  return typeof value === 'string' && value.length > 0;
};

export const isValidNumber = (value: any): value is number => {
  return typeof value === 'number' && !isNaN(value);
};

export const isValidDate = (value: any): value is Date => {
  return value instanceof Date && !isNaN(value.getTime());
};

export const isValidArray = <T>(value: any): value is T[] => {
  return Array.isArray(value);
};

export const isValidObject = (value: any): value is Record<string, any> => {
  return value && typeof value === 'object' && !Array.isArray(value);
};

// Safe type assertion with fallback
export const safeTypeAssertion = <T>(
  value: any, 
  validator: (val: any) => val is T, 
  fallback: T
): T => {
  return validator(value) ? value : fallback;
};

// Transform and validate data
export const transformWithValidation = <T, U>(
  data: T[],
  transformer: (item: T) => U,
  validator?: (item: U) => boolean
): U[] => {
  return data
    .map(transformer)
    .filter(item => validator ? validator(item) : true);
};