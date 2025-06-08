
import React from 'react';
import { toast } from 'sonner';

export interface ErrorContext {
  userId?: string;
  route?: string;
  userAgent?: string;
  timestamp?: number;
  additionalData?: Record<string, any>;
}

export interface ErrorReport {
  message: string;
  stack?: string;
  level: 'error' | 'warning' | 'info';
  context: ErrorContext;
  fingerprint?: string;
}

class ErrorTracker {
  private isEnabled: boolean = true;
  private context: ErrorContext = {};
  private errorQueue: ErrorReport[] = [];
  private readonly maxQueueSize = 100;

  constructor() {
    this.setupGlobalErrorHandling();
    this.setupUnhandledRejectionHandling();
  }

  // Set global context that will be included with all errors
  setContext(context: Partial<ErrorContext>): void {
    this.context = { ...this.context, ...context };
  }

  // Capture an error manually
  captureError(
    error: Error | string,
    level: 'error' | 'warning' | 'info' = 'error',
    additionalContext?: Record<string, any>
  ): void {
    if (!this.isEnabled) return;

    const errorReport: ErrorReport = {
      message: typeof error === 'string' ? error : error.message,
      stack: typeof error === 'string' ? undefined : error.stack,
      level,
      context: {
        ...this.context,
        timestamp: Date.now(),
        route: window.location.pathname,
        userAgent: navigator.userAgent,
        additionalData: additionalContext,
      },
      fingerprint: this.generateFingerprint(error),
    };

    this.processError(errorReport);
  }

  // Capture API errors
  captureApiError(
    endpoint: string,
    method: string,
    status: number,
    response?: any,
    requestData?: any
  ): void {
    this.captureError(
      `API Error: ${method} ${endpoint} - Status: ${status}`,
      'error',
      {
        endpoint,
        method,
        status,
        response,
        requestData,
        type: 'api_error',
      }
    );
  }

  // Capture performance issues
  capturePerformance(
    metric: string,
    value: number,
    threshold: number,
    additionalData?: Record<string, any>
  ): void {
    if (value > threshold) {
      this.captureError(
        `Performance issue: ${metric} took ${value}ms (threshold: ${threshold}ms)`,
        'warning',
        {
          metric,
          value,
          threshold,
          type: 'performance',
          ...additionalData,
        }
      );
    }
  }

  // Capture user feedback
  captureUserFeedback(
    message: string,
    email?: string,
    additionalData?: Record<string, any>
  ): void {
    this.captureError(
      `User Feedback: ${message}`,
      'info',
      {
        email,
        type: 'user_feedback',
        ...additionalData,
      }
    );
  }

  // Enable/disable error tracking
  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }

  // Get error statistics
  getErrorStats(): {
    totalErrors: number;
    errorsByLevel: Record<string, number>;
    recentErrors: ErrorReport[];
  } {
    const errorsByLevel = this.errorQueue.reduce((acc, error) => {
      acc[error.level] = (acc[error.level] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalErrors: this.errorQueue.length,
      errorsByLevel,
      recentErrors: this.errorQueue.slice(-10),
    };
  }

  // Clear error queue
  clearErrors(): void {
    this.errorQueue = [];
  }

  private setupGlobalErrorHandling(): void {
    window.addEventListener('error', (event) => {
      this.captureError(event.error || event.message, 'error', {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        type: 'javascript_error',
      });
    });
  }

  private setupUnhandledRejectionHandling(): void {
    window.addEventListener('unhandledrejection', (event) => {
      this.captureError(
        event.reason || 'Unhandled Promise Rejection',
        'error',
        {
          type: 'unhandled_rejection',
          reason: event.reason,
        }
      );
    });
  }

  private generateFingerprint(error: Error | string): string {
    const message = typeof error === 'string' ? error : error.message;
    const stack = typeof error === 'string' ? '' : error.stack || '';
    
    // Create a simple hash for grouping similar errors
    let hash = 0;
    const str = message + stack.split('\n')[0]; // First line of stack trace
    
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    
    return Math.abs(hash).toString(36);
  }

  private processError(errorReport: ErrorReport): void {
    // Add to queue
    this.errorQueue.push(errorReport);
    
    // Maintain queue size
    if (this.errorQueue.length > this.maxQueueSize) {
      this.errorQueue = this.errorQueue.slice(-this.maxQueueSize);
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.group(`🚨 ${errorReport.level.toUpperCase()}: ${errorReport.message}`);
      console.log('Context:', errorReport.context);
      if (errorReport.stack) {
        console.log('Stack:', errorReport.stack);
      }
      console.groupEnd();
    }

    // Show user-friendly notifications for errors
    if (errorReport.level === 'error') {
      toast.error('Something went wrong. Our team has been notified.');
    } else if (errorReport.level === 'warning') {
      console.warn('Warning:', errorReport.message);
    }

    // Send to external service (implement when needed)
    this.sendToExternalService(errorReport);
  }

  private sendToExternalService(errorReport: ErrorReport): void {
    // This would integrate with services like Sentry, LogRocket, etc.
    // For now, we'll just prepare the data structure
    
    try {
      // Example: Send to Sentry
      // if (window.Sentry) {
      //   window.Sentry.captureException(new Error(errorReport.message), {
      //     level: errorReport.level,
      //     contexts: { additional: errorReport.context },
      //     fingerprint: [errorReport.fingerprint],
      //   });
      // }

      // Example: Send to custom endpoint
      // fetch('/api/errors', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(errorReport),
      // }).catch(() => {
      //   // Silently fail to avoid infinite loops
      // });
    } catch (error) {
      // Silently fail to avoid infinite error loops
      console.warn('Failed to send error to external service:', error);
    }
  }
}

// Create singleton instance
export const errorTracker = new ErrorTracker();

// Higher-order component for error boundary integration
export function withErrorTracking<T extends Record<string, any>>(
  Component: React.ComponentType<T>
): React.ComponentType<T> {
  return function ErrorTrackedComponent(props: T) {
    return React.createElement(
      ErrorBoundary,
      {
        onError: (error: Error, errorInfo: any) => {
          errorTracker.captureError(error, 'error', {
            componentStack: errorInfo.componentStack,
            type: 'react_error_boundary',
          });
        }
      },
      React.createElement(Component, props)
    );
  };
}

// Error boundary component (simple version)
class ErrorBoundary extends React.Component<
  { children: React.ReactNode; onError?: (error: Error, errorInfo: any) => void },
  { hasError: boolean }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    this.props.onError?.(error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return React.createElement(
        'div',
        { className: 'p-4 text-center' },
        React.createElement(
          'h2',
          { className: 'text-lg font-semibold text-destructive' },
          'Something went wrong'
        ),
        React.createElement(
          'p',
          { className: 'text-muted-foreground' },
          'Please refresh the page or try again later.'
        )
      );
    }

    return this.props.children;
  }
}
