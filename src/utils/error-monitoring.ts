interface ErrorContext {
  userId?: string;
  component?: string;
  action?: string;
  metadata?: Record<string, any>;
}

interface ErrorReport {
  id: string;
  message: string;
  stack?: string;
  timestamp: Date;
  context: ErrorContext;
  severity: 'low' | 'medium' | 'high' | 'critical';
  resolved: boolean;
}

class ErrorMonitor {
  private errors: ErrorReport[] = [];
  private maxErrors = 1000;

  logError(error: Error, context: ErrorContext = {}, severity: ErrorReport['severity'] = 'medium') {
    const errorReport: ErrorReport = {
      id: crypto.randomUUID(),
      message: error.message,
      stack: error.stack,
      timestamp: new Date(),
      context,
      severity,
      resolved: false
    };

    this.errors.unshift(errorReport);
    
    // Keep only the most recent errors
    if (this.errors.length > this.maxErrors) {
      this.errors = this.errors.slice(0, this.maxErrors);
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error(`[${severity.toUpperCase()}] ${error.message}`, {
        context,
        stack: error.stack
      });
    }

    // Send to external monitoring service in production
    if (process.env.NODE_ENV === 'production') {
      this.sendToMonitoringService(errorReport);
    }
  }

  private async sendToMonitoringService(error: ErrorReport) {
    try {
      // This would integrate with services like Sentry, DataDog, etc.
      // For now, we'll use a simple endpoint
      await fetch('/api/errors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(error)
      });
    } catch (err) {
      console.error('Failed to send error to monitoring service:', err);
    }
  }

  getErrors(filters?: Partial<Pick<ErrorReport, 'severity' | 'resolved'>>) {
    let filteredErrors = this.errors;

    if (filters?.severity) {
      filteredErrors = filteredErrors.filter(e => e.severity === filters.severity);
    }

    if (filters?.resolved !== undefined) {
      filteredErrors = filteredErrors.filter(e => e.resolved === filters.resolved);
    }

    return filteredErrors;
  }

  getErrorStats() {
    const now = new Date();
    const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const lastHour = new Date(now.getTime() - 60 * 60 * 1000);

    const recent24h = this.errors.filter(e => e.timestamp >= last24Hours);
    const recentHour = this.errors.filter(e => e.timestamp >= lastHour);

    return {
      total: this.errors.length,
      last24Hours: recent24h.length,
      lastHour: recentHour.length,
      criticalCount: this.errors.filter(e => e.severity === 'critical').length,
      unresolvedCount: this.errors.filter(e => !e.resolved).length,
      bySeverity: {
        low: this.errors.filter(e => e.severity === 'low').length,
        medium: this.errors.filter(e => e.severity === 'medium').length,
        high: this.errors.filter(e => e.severity === 'high').length,
        critical: this.errors.filter(e => e.severity === 'critical').length
      }
    };
  }

  markResolved(errorId: string) {
    const error = this.errors.find(e => e.id === errorId);
    if (error) {
      error.resolved = true;
    }
  }

  clearErrors() {
    this.errors = [];
  }
}

export const errorMonitor = new ErrorMonitor();

// Global error handler - check if window exists first
if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    errorMonitor.logError(event.error || new Error(event.message), {
      component: 'Global',
      action: 'unhandled_error'
    }, 'high');
  });

  // Unhandled promise rejection handler
  window.addEventListener('unhandledrejection', (event) => {
    errorMonitor.logError(
      new Error(event.reason?.message || 'Unhandled promise rejection'),
      {
        component: 'Global',
        action: 'unhandled_promise_rejection'
      },
      'high'
    );
  });
}
