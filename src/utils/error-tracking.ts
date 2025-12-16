// Centralized error tracking utility
import { toast } from '@/hooks/use-toast';

export interface ErrorContext {
  userId?: string;
  action?: string;
  timestamp?: string;
  [key: string]: any;
}

class ErrorTracker {
  private errors: Array<{error: Error; context?: ErrorContext; timestamp: number}> = [];
  
  trackError(error: Error, context?: ErrorContext): void {
    this.captureError(error, context);
  }

  captureError(error: Error | string, contextOrMessage?: ErrorContext | string, additionalInfo?: any): void {
    const err = typeof error === 'string' ? new Error(error) : error;
    const context = typeof contextOrMessage === 'string' 
      ? { message: contextOrMessage, ...additionalInfo }
      : { ...contextOrMessage, ...additionalInfo };
    
    this.errors.push({
      error: err,
      context,
      timestamp: Date.now()
    });

    // Keep only last 100 errors
    if (this.errors.length > 100) {
      this.errors.shift();
    }

    // Log to console in development
    if (import.meta.env.DEV) {
      console.error('[Error Tracked]', {
        message: err.message,
        stack: err.stack,
        context,
        timestamp: new Date().toISOString()
      });
    }

    // Show user-friendly toast
    toast({
      title: 'An error occurred',
      description: err.message || 'Something went wrong. Please try again.',
      variant: 'destructive',
    });

    // In production, send to external service
    if (!import.meta.env.DEV) {
      this.sendToExternalService(err, context);
    }
  }

  private sendToExternalService(error: Error, context?: ErrorContext): void {
    // Placeholder for external error tracking integration
    console.log('Error logged to external service:', error.message);
  }

  getErrorStats() {
    const now = Date.now();
    const last24Hours = this.errors.filter(e => now - e.timestamp < 24 * 60 * 60 * 1000);
    
    return {
      total: last24Hours.length,
      lastHour: this.errors.filter(e => now - e.timestamp < 60 * 60 * 1000).length,
      byType: this.groupBy(last24Hours, e => e.error.name),
      totalErrors: last24Hours.length,
      recentErrors: last24Hours.map(e => ({
        message: e.error.message,
        level: 'error' as const,
        timestamp: e.timestamp
      })),
      errorsByLevel: {
        error: last24Hours.length,
        warning: 0,
        info: 0
      }
    };
  }

  private groupBy<T>(array: T[], keyFn: (item: T) => string): Record<string, number> {
    return array.reduce((acc, item) => {
      const key = keyFn(item);
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }

  logApiError(endpoint: string, error: any, context?: ErrorContext): void {
    const apiError = new Error(`API Error: ${endpoint} - ${error.message || error}`);
    this.trackError(apiError, {
      ...context,
      endpoint,
      errorType: 'API_ERROR'
    });
  }

  captureApiError(endpoint: string, method: string, statusCode: number, responseText: string): void {
    const apiError = new Error(`API Error: ${method} ${endpoint} - Status ${statusCode}`);
    this.trackError(apiError, {
      endpoint,
      method,
      statusCode,
      responseText,
      errorType: 'API_ERROR'
    });
  }
}

export const errorTracker = new ErrorTracker();
export default errorTracker;
