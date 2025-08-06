import { supabase } from '@/integrations/supabase/client';
import { systemHealthMonitor } from './system-health';
import { errorTracker } from './error-tracking';
import { securityMiddleware } from './security-middleware';
import { performanceUtils } from './performance-utils';

export interface SystemDiagnostics {
  timestamp: Date;
  status: 'healthy' | 'warning' | 'critical';
  components: {
    database: ComponentStatus;
    authentication: ComponentStatus;
    api: ComponentStatus;
    security: ComponentStatus;
    performance: ComponentStatus;
    errorTracking: ComponentStatus;
  };
  recommendations: string[];
  criticalIssues: string[];
}

export interface ComponentStatus {
  status: 'healthy' | 'warning' | 'critical';
  message: string;
  details?: any;
  lastChecked: Date;
}

class SystemDiagnosticsManager {
  
  async runFullDiagnostics(): Promise<SystemDiagnostics> {
    const timestamp = new Date();
    console.log('🔍 Running comprehensive system diagnostics...');
    
    const components = {
      database: await this.checkDatabase(),
      authentication: await this.checkAuthentication(),
      api: await this.checkAPI(),
      security: this.checkSecurity(),
      performance: this.checkPerformance(),
      errorTracking: this.checkErrorTracking()
    };

    const { status, recommendations, criticalIssues } = this.analyzeResults(components);

    const diagnostics: SystemDiagnostics = {
      timestamp,
      status,
      components,
      recommendations,
      criticalIssues
    };

    this.logDiagnostics(diagnostics);
    return diagnostics;
  }

  private async checkDatabase(): Promise<ComponentStatus> {
    try {
      const startTime = performance.now();
      
      // Test basic connectivity
      const { data, error } = await supabase
        .from('profiles')
        .select('id')
        .limit(1);

      if (error) {
        return {
          status: 'critical',
          message: `Database error: ${error.message}`,
          lastChecked: new Date()
        };
      }

      const responseTime = performance.now() - startTime;
      
      if (responseTime > 2000) {
        return {
          status: 'warning',
          message: `Database responding slowly (${responseTime.toFixed(0)}ms)`,
          details: { responseTime },
          lastChecked: new Date()
        };
      }

      return {
        status: 'healthy',
        message: `Database healthy (${responseTime.toFixed(0)}ms)`,
        details: { responseTime },
        lastChecked: new Date()
      };
    } catch (error) {
      return {
        status: 'critical',
        message: `Database connection failed: ${error}`,
        lastChecked: new Date()
      };
    }
  }

  private async checkAuthentication(): Promise<ComponentStatus> {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error) {
        return {
          status: 'warning',
          message: `Auth service error: ${error.message}`,
          lastChecked: new Date()
        };
      }

      return {
        status: 'healthy',
        message: 'Authentication service operational',
        details: { hasSession: !!session },
        lastChecked: new Date()
      };
    } catch (error) {
      return {
        status: 'critical',
        message: `Auth service unavailable: ${error}`,
        lastChecked: new Date()
      };
    }
  }

  private async checkAPI(): Promise<ComponentStatus> {
    try {
      // Test API responsiveness
      const startTime = performance.now();
      const { data, error } = await supabase
        .from('restaurants')
        .select('id')
        .limit(1);

      const responseTime = performance.now() - startTime;

      if (error) {
        return {
          status: 'warning',
          message: `API responding with errors: ${error.message}`,
          details: { responseTime },
          lastChecked: new Date()
        };
      }

      if (responseTime > 3000) {
        return {
          status: 'warning',
          message: `API responding slowly (${responseTime.toFixed(0)}ms)`,
          details: { responseTime },
          lastChecked: new Date()
        };
      }

      return {
        status: 'healthy',
        message: `API healthy (${responseTime.toFixed(0)}ms)`,
        details: { responseTime },
        lastChecked: new Date()
      };
    } catch (error) {
      return {
        status: 'critical',
        message: `API unavailable: ${error}`,
        lastChecked: new Date()
      };
    }
  }

  private checkSecurity(): ComponentStatus {
    try {
      const securityReport = securityMiddleware.getSecurityReport();
      
      if (securityReport.activeCSRFTokens === 0) {
        return {
          status: 'warning',
          message: 'No active CSRF tokens - security middleware may not be initialized',
          details: securityReport,
          lastChecked: new Date()
        };
      }

      return {
        status: 'healthy',
        message: 'Security middleware operational',
        details: securityReport,
        lastChecked: new Date()
      };
    } catch (error) {
      return {
        status: 'critical',
        message: `Security system error: ${error}`,
        lastChecked: new Date()
      };
    }
  }

  private checkPerformance(): ComponentStatus {
    try {
      const vitals = performanceUtils.getMetrics();
      const memoryInfo = (performance as any).memory;
      
      const issues: string[] = [];
      
      if (memoryInfo && memoryInfo.usedJSHeapSize > memoryInfo.jsHeapSizeLimit * 0.9) {
        issues.push('High memory usage');
      }
      
      // Check if vitals is an array and has navigation timing data
      if (Array.isArray(vitals) && vitals.length > 0) {
        const navigationMetric = vitals.find(v => v.name === 'navigation');
        if (navigationMetric && navigationMetric.value > 5000) {
          issues.push('Slow page load');
        }
      }

      const status = issues.length > 0 ? 'warning' : 'healthy';
      const message = issues.length > 0 
        ? `Performance issues: ${issues.join(', ')}`
        : 'Performance metrics healthy';

      return {
        status,
        message,
        details: { vitals, memoryInfo },
        lastChecked: new Date()
      };
    } catch (error) {
      return {
        status: 'warning',
        message: `Performance monitoring error: ${error}`,
        lastChecked: new Date()
      };
    }
  }

  private checkErrorTracking(): ComponentStatus {
    try {
      const errorStats = errorTracker.getErrorStats();
      
      if (errorStats.totalErrors > 50) {
        return {
          status: 'warning',
          message: `High error count: ${errorStats.totalErrors} errors`,
          details: errorStats,
          lastChecked: new Date()
        };
      }

      const criticalCount = errorStats.errorsByLevel?.['error'] || 0;
      if (criticalCount > 0) {
        return {
          status: 'critical',
          message: `${criticalCount} critical errors detected`,
          details: errorStats,
          lastChecked: new Date()
        };
      }

      return {
        status: 'healthy',
        message: 'Error tracking operational',
        details: errorStats,
        lastChecked: new Date()
      };
    } catch (error) {
      return {
        status: 'warning',
        message: `Error tracking system issue: ${error}`,
        lastChecked: new Date()
      };
    }
  }

  private analyzeResults(components: SystemDiagnostics['components']): {
    status: SystemDiagnostics['status'];
    recommendations: string[];
    criticalIssues: string[];
  } {
    const criticalComponents = Object.entries(components)
      .filter(([_, component]) => component.status === 'critical');
    
    const warningComponents = Object.entries(components)
      .filter(([_, component]) => component.status === 'warning');

    const criticalIssues = criticalComponents.map(([name, component]) => 
      `${name}: ${component.message}`
    );

    const recommendations: string[] = [];
    
    // Database recommendations
    if (components.database.status === 'warning') {
      recommendations.push('Optimize database queries and consider indexing');
    }
    
    // Performance recommendations
    if (components.performance.status === 'warning') {
      recommendations.push('Optimize bundle size and implement lazy loading');
    }
    
    // Security recommendations
    if (components.security.status === 'warning') {
      recommendations.push('Review and strengthen security middleware configuration');
    }
    
    // Error tracking recommendations
    if (components.errorTracking.status === 'warning') {
      recommendations.push('Review and resolve recurring errors');
    }

    let status: SystemDiagnostics['status'] = 'healthy';
    if (criticalComponents.length > 0) {
      status = 'critical';
    } else if (warningComponents.length > 1) {
      status = 'warning';
    }

    return { status, recommendations, criticalIssues };
  }

  private logDiagnostics(diagnostics: SystemDiagnostics): void {
    const statusEmoji = {
      healthy: '✅',
      warning: '⚠️',
      critical: '🚨'
    };

    console.group(`${statusEmoji[diagnostics.status]} System Diagnostics - ${diagnostics.status.toUpperCase()}`);
    
    Object.entries(diagnostics.components).forEach(([name, component]) => {
      const emoji = statusEmoji[component.status];
      console.log(`${emoji} ${name}: ${component.message}`);
    });

    if (diagnostics.criticalIssues.length > 0) {
      console.group('🚨 Critical Issues:');
      diagnostics.criticalIssues.forEach(issue => console.error(issue));
      console.groupEnd();
    }

    if (diagnostics.recommendations.length > 0) {
      console.group('💡 Recommendations:');
      diagnostics.recommendations.forEach(rec => console.info(rec));
      console.groupEnd();
    }

    console.groupEnd();
  }

  // Quick health check for regular monitoring
  async quickHealthCheck(): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('profiles')
        .select('id')
        .limit(1);
      
      return !error;
    } catch {
      return false;
    }
  }
}

export const systemDiagnostics = new SystemDiagnosticsManager();

// Auto-run diagnostics in development
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  // Run initial diagnostics after a delay
  setTimeout(() => {
    systemDiagnostics.runFullDiagnostics();
  }, 3000);
}