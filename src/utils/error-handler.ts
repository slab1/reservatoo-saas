import { toast } from "sonner";

export interface ApiError {
  message: string;
  code?: string;
  details?: unknown;
}

export const isApiError = (error: unknown): error is ApiError => {
  return (
    error !== null &&
    typeof error === "object" &&
    "message" in error
  );
};

export const extractErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  if (isApiError(error)) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  if (error && typeof error === "object" && "error" in error) {
    const err = error as Record<string, unknown>;
    if (typeof err.error === "string") {
      return err.error;
    }
    if (typeof err.error_description === "string") {
      return err.error_description;
    }
  }
  return "An unexpected error occurred";
};

export const handleAsyncError = async <T>(
  operation: Promise<T>,
  options?: {
    customMessage?: string;
    onSuccess?: (result: T) => void;
    onError?: (error: unknown) => void;
  }
): Promise<T | null> => {
  try {
    const result = await operation;
    options?.onSuccess?.(result);
    return result;
  } catch (error) {
    const message = options?.customMessage || extractErrorMessage(error);
    toast.error(message);
    options?.onError?.(error);
    return null;
  }
};