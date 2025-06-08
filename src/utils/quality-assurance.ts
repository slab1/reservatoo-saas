
import { errorTracker } from './error-tracking';
import { performanceUtils } from './performance';
import { securityUtils } from './validation';

// Code quality metrics
export interface QualityMetrics {
  codeComplexity: number;
  testCoverage: number;
  performance: PerformanceMetrics;
  accessibility: AccessibilityMetrics;
  security: SecurityMetrics;
  errors: ErrorMetrics;
}

export interface PerformanceMetrics {
  averageLoadTime: number;
  apiResponseTimes: Record<string, number>;
  memoryUsage: number;
  bundleSize: number;
}

export interface AccessibilityMetrics {
  score: number;
  violations: string[];
  warnings: string[];
}

export interface SecurityMetrics {
  vulnerabilities: string[];
  securityScore: number;
  riskLevel: 'low' | 'medium' | 'high';
}

export interface ErrorMetrics {
  totalErrors: number;
  errorRate: number;
  criticalErrors: number;
  recentErrors: any[];
}

// Quality monitoring class
export class QualityMonitor {
  private metrics: Partial<QualityMetrics> = {};
  private readonly thresholds = {
    performance: {
      maxLoadTime: 3000,
      maxApiResponseTime: 2000,
      maxBundleSize: 1024 * 1024, // 1MB
    },
    accessibility: {
      minScore: 90,
    },
    security: {
      maxVulnerabilities: 0,
    },
    errors: {
      maxErrorRate: 0.01, // 1%
    },
  };

  // Initialize monitoring
  init(): void {
    this.setupPerformanceMonitoring();
    this.setupErrorMonitoring();
    this.setupSecurityMonitoring();
    console.log('Quality monitoring initialized');
  }

  // Get current quality metrics
  async getMetrics(): Promise<QualityMetrics> {
    const performance = await this.getPerformanceMetrics();
    const accessibility = await this.getAccessibilityMetrics();
    const security = await this.getSecurityMetrics();
    const errors = await this.getErrorMetrics();

    return {
      codeComplexity: this.calculateCodeComplexity(),
      testCoverage: this.getTestCoverage(),
      performance,
      accessibility,
      security,
      errors,
    };
  }

  // Performance monitoring
  private async getPerformanceMetrics(): Promise<PerformanceMetrics> {
    const navigationTiming = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const loadTime = navigationTiming ? navigationTiming.loadEventEnd - navigationTiming.loadEventStart : 0;

    return {
      averageLoadTime: loadTime,
      apiResponseTimes: this.getApiResponseTimes(),
      memoryUsage: this.getMemoryUsage(),
      bundleSize: this.getBundleSize(),
    };
  }

  private getApiResponseTimes(): Record<string, number> {
    // This would integrate with actual API monitoring
    return {
      'restaurants': 800,
      'reservations': 1200,
      'profile': 600,
    };
  }

  private getMemoryUsage(): number {
    if ('memory' in performance) {
      return (performance as any).memory.usedJSHeapSize;
    }
    return 0;
  }

  private getBundleSize(): number {
    const scripts = document.querySelectorAll('script[src]');
    let totalSize = 0;
    
    scripts.forEach(script => {
      // This would need actual bundle analysis
      totalSize += 100000; // Placeholder
    });
    
    return totalSize;
  }

  // Accessibility monitoring
  private async getAccessibilityMetrics(): Promise<AccessibilityMetrics> {
    const violations: string[] = [];
    const warnings: string[] = [];

    // Check for common accessibility issues
    const missingAltText = document.querySelectorAll('img:not([alt])').length;
    const missingLabels = document.querySelectorAll('input:not([aria-label]):not([aria-labelledby])').length;
    const lowContrast = this.checkColorContrast();

    if (missingAltText > 0) violations.push(`${missingAltText} images missing alt text`);
    if (missingLabels > 0) violations.push(`${missingLabels} inputs missing labels`);
    if (lowContrast.length > 0) warnings.push(`${lowContrast.length} elements with low contrast`);

    const score = Math.max(0, 100 - (violations.length * 20) - (warnings.length * 5));

    return {
      score,
      violations,
      warnings,
    };
  }

  private checkColorContrast(): Element[] {
    // Simplified contrast check
    const elements = document.querySelectorAll('*');
    const lowContrastElements: Element[] = [];
    
    // This would need actual contrast calculation
    return lowContrastElements;
  }

  // Security monitoring
  private async getSecurityMetrics(): Promise<SecurityMetrics> {
    const vulnerabilities: string[] = [];

    // Check for common security issues
    if (this.checkForXSSVulnerabilities()) {
      vulnerabilities.push('Potential XSS vulnerability detected');
    }

    if (this.checkForInsecureContent()) {
      vulnerabilities.push('Insecure content detected');
    }

    if (this.checkForWeakCSP()) {
      vulnerabilities.push('Weak Content Security Policy');
    }

    const securityScore = Math.max(0, 100 - (vulnerabilities.length * 25));
    const riskLevel = vulnerabilities.length === 0 ? 'low' : 
                     vulnerabilities.length <= 2 ? 'medium' : 'high';

    return {
      vulnerabilities,
      securityScore,
      riskLevel,
    };
  }

  private checkForXSSVulnerabilities(): boolean {
    // Check for dangerous innerHTML usage or unescaped content
    const scripts = document.querySelectorAll('script');
    return Array.from(scripts).some(script => 
      script.innerHTML.includes('innerHTML') || 
      script.innerHTML.includes('eval(')
    );
  }

  private checkForInsecureContent(): boolean {
    // Check for mixed content
    const insecureElements = document.querySelectorAll('[src^="http:"], [href^="http:"]');
    return insecureElements.length > 0 && window.location.protocol === 'https:';
  }

  private checkForWeakCSP(): boolean {
    const metaCSP = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
    return !metaCSP || !metaCSP.getAttribute('content')?.includes("'self'");
  }

  // Error monitoring
  private async getErrorMetrics(): Promise<ErrorMetrics> {
    const errorStats = errorTracker.getErrorStats();
    
    return {
      totalErrors: errorStats.totalErrors,
      errorRate: errorStats.totalErrors / (performance.now() / 1000), // errors per second
      criticalErrors: errorStats.errorsByLevel.error || 0,
      recentErrors: errorStats.recentErrors,
    };
  }

  // Code complexity calculation (simplified)
  private calculateCodeComplexity(): number {
    // This would need actual code analysis
    // For now, return a placeholder based on file count
    const scriptTags = document.querySelectorAll('script').length;
    return Math.min(100, scriptTags * 5);
  }

  // Test coverage (would integrate with actual coverage tools)
  private getTestCoverage(): number {
    // Placeholder - would come from actual test runner
    return 85;
  }

  // Quality checks
  async runQualityChecks(): Promise<{
    passed: boolean;
    failedChecks: string[];
    recommendations: string[];
  }> {
    const metrics = await this.getMetrics();
    const failedChecks: string[] = [];
    const recommendations: string[] = [];

    // Performance checks
    if (metrics.performance.averageLoadTime > this.thresholds.performance.maxLoadTime) {
      failedChecks.push(`Load time ${metrics.performance.averageLoadTime}ms exceeds threshold`);
      recommendations.push('Optimize images and reduce bundle size');
    }

    // Accessibility checks
    if (metrics.accessibility.score < this.thresholds.accessibility.minScore) {
      failedChecks.push(`Accessibility score ${metrics.accessibility.score} below threshold`);
      recommendations.push('Fix accessibility violations and improve semantic HTML');
    }

    // Security checks
    if (metrics.security.vulnerabilities.length > this.thresholds.security.maxVulnerabilities) {
      failedChecks.push(`${metrics.security.vulnerabilities.length} security vulnerabilities found`);
      recommendations.push('Address security vulnerabilities immediately');
    }

    // Error checks
    if (metrics.errors.errorRate > this.thresholds.errors.maxErrorRate) {
      failedChecks.push(`Error rate ${metrics.errors.errorRate} exceeds threshold`);
      recommendations.push('Investigate and fix recurring errors');
    }

    return {
      passed: failedChecks.length === 0,
      failedChecks,
      recommendations,
    };
  }

  // Setup monitoring
  private setupPerformanceMonitoring(): void {
    // Monitor long tasks
    if ('PerformanceObserver' in window) {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach(entry => {
          if (entry.duration > 50) { // Tasks over 50ms
            errorTracker.capturePerformance('long-task', entry.duration, 50, {
              entryType: entry.entryType,
              name: entry.name,
            });
          }
        });
      });
      
      observer.observe({ entryTypes: ['longtask'] });
    }
  }

  private setupErrorMonitoring(): void {
    // Already handled by error-tracking.ts
  }

  private setupSecurityMonitoring(): void {
    // Monitor for potential security issues
    setInterval(() => {
      this.runSecurityScans();
    }, 60000); // Every minute
  }

  private async runSecurityScans(): Promise<void> {
    const metrics = await this.getSecurityMetrics();
    
    if (metrics.vulnerabilities.length > 0) {
      errorTracker.captureError(
        `Security vulnerabilities detected: ${metrics.vulnerabilities.join(', ')}`,
        'warning',
        { securityMetrics: metrics }
      );
    }
  }
}

// Create singleton instance
export const qualityMonitor = new QualityMonitor();

// Auto-initialize in browser environment
if (typeof window !== 'undefined') {
  qualityMonitor.init();
}

// Quality gates for CI/CD
export const qualityGates = {
  // Pre-commit checks
  preCommit: async (): Promise<boolean> => {
    const results = await qualityMonitor.runQualityChecks();
    
    if (!results.passed) {
      console.error('Quality gate failed:', results.failedChecks);
      return false;
    }
    
    return true;
  },

  // Pre-deploy checks
  preDeploy: async (): Promise<boolean> => {
    const metrics = await qualityMonitor.getMetrics();
    
    // Stricter checks for deployment
    const criticalIssues = [
      metrics.security.riskLevel === 'high',
      metrics.errors.criticalErrors > 0,
      metrics.accessibility.score < 85,
      metrics.performance.averageLoadTime > 2000,
    ];
    
    return !criticalIssues.some(Boolean);
  },

  // Health check for production
  healthCheck: async (): Promise<{
    healthy: boolean;
    metrics: QualityMetrics;
    alerts: string[];
  }> => {
    const metrics = await qualityMonitor.getMetrics();
    const alerts: string[] = [];
    
    if (metrics.errors.errorRate > 0.005) {
      alerts.push('High error rate detected');
    }
    
    if (metrics.performance.averageLoadTime > 5000) {
      alerts.push('Slow page load times');
    }
    
    if (metrics.security.riskLevel === 'high') {
      alerts.push('Security risk detected');
    }
    
    return {
      healthy: alerts.length === 0,
      metrics,
      alerts,
    };
  },
};
