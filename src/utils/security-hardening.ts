
// Security hardening utilities and checks
import { errorTracker } from './error-tracking';

export interface SecurityCheckResult {
  passed: boolean;
  issues: string[];
  recommendations: string[];
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
}

export interface CSPDirectives {
  'default-src': string[];
  'script-src': string[];
  'style-src': string[];
  'img-src': string[];
  'connect-src': string[];
  'font-src': string[];
  'object-src': string[];
  'media-src': string[];
  'frame-src': string[];
}

class SecurityHardening {
  private readonly secureHeaders = {
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'X-XSS-Protection': '1; mode=block',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  };

  // Content Security Policy utilities
  generateCSP(customDirectives?: Partial<CSPDirectives>): string {
    const defaultDirectives: CSPDirectives = {
      'default-src': ["'self'"],
      'script-src': ["'self'", "'unsafe-inline'", 'https://js.stripe.com'],
      'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      'img-src': ["'self'", 'data:', 'https:', 'blob:'],
      'connect-src': ["'self'", 'https://api.stripe.com', 'wss://'],
      'font-src': ["'self'", 'https://fonts.gstatic.com'],
      'object-src': ["'none'"],
      'media-src': ["'self'"],
      'frame-src': ["'self'", 'https://js.stripe.com'],
    };

    const directives = { ...defaultDirectives, ...customDirectives };
    
    return Object.entries(directives)
      .map(([key, values]) => `${key} ${values.join(' ')}`)
      .join('; ');
  }

  checkCSP(): SecurityCheckResult {
    const issues: string[] = [];
    const recommendations: string[] = [];
    
    // Check if CSP is implemented
    const cspMeta = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
    const cspHeader = this.getResponseHeader('Content-Security-Policy');
    
    if (!cspMeta && !cspHeader) {
      issues.push('Content Security Policy not implemented');
      recommendations.push('Implement CSP to prevent XSS attacks');
    }
    
    // Check for unsafe directives
    const cspContent = cspMeta?.getAttribute('content') || cspHeader || '';
    if (cspContent.includes("'unsafe-eval'")) {
      issues.push("CSP contains 'unsafe-eval' directive");
      recommendations.push("Remove 'unsafe-eval' from CSP directives");
    }
    
    if (cspContent.includes('*')) {
      issues.push('CSP contains wildcard (*) sources');
      recommendations.push('Replace wildcard sources with specific domains');
    }

    return this.assessRisk(issues, recommendations);
  }

  // XSS Protection
  checkXSSProtection(): SecurityCheckResult {
    const issues: string[] = [];
    const recommendations: string[] = [];
    
    // Check for dangerous patterns
    const scripts = Array.from(document.querySelectorAll('script'));
    scripts.forEach(script => {
      if (script.innerHTML.includes('innerHTML') && script.innerHTML.includes('user')) {
        issues.push('Potential XSS vulnerability in script tag');
      }
      
      if (script.innerHTML.includes('eval(')) {
        issues.push('Use of eval() function detected');
        recommendations.push('Replace eval() with safer alternatives');
      }
    });
    
    // Check for unescaped user input
    const inputElements = Array.from(document.querySelectorAll('input, textarea'));
    inputElements.forEach(input => {
      if (!input.hasAttribute('data-sanitized')) {
        recommendations.push('Ensure all user inputs are properly sanitized');
      }
    });

    return this.assessRisk(issues, recommendations);
  }

  // HTTPS and Transport Security
  checkTransportSecurity(): SecurityCheckResult {
    const issues: string[] = [];
    const recommendations: string[] = [];
    
    if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') {
      issues.push('Site not served over HTTPS');
      recommendations.push('Enable HTTPS for all pages');
    }
    
    // Check for mixed content
    const insecureElements = document.querySelectorAll('[src^="http:"], [href^="http:"]');
    if (insecureElements.length > 0) {
      issues.push(`${insecureElements.length} insecure HTTP resources found`);
      recommendations.push('Update all resources to use HTTPS');
    }
    
    // Check HSTS header
    const hstsHeader = this.getResponseHeader('Strict-Transport-Security');
    if (!hstsHeader && window.location.protocol === 'https:') {
      issues.push('HSTS header not set');
      recommendations.push('Enable HSTS to prevent downgrade attacks');
    }

    return this.assessRisk(issues, recommendations);
  }

  // Authentication Security
  checkAuthSecurity(): SecurityCheckResult {
    const issues: string[] = [];
    const recommendations: string[] = [];
    
    // Check for session storage of sensitive data
    const localStorageKeys = Object.keys(localStorage);
    const sensitiveKeys = localStorageKeys.filter(key => 
      key.toLowerCase().includes('password') || 
      key.toLowerCase().includes('secret') ||
      key.toLowerCase().includes('token')
    );
    
    if (sensitiveKeys.length > 0) {
      issues.push('Sensitive data found in localStorage');
      recommendations.push('Use httpOnly cookies for sensitive authentication data');
    }
    
    // Check password field security
    const passwordFields = document.querySelectorAll('input[type="password"]');
    passwordFields.forEach(field => {
      if (!field.hasAttribute('autocomplete')) {
        recommendations.push('Add autocomplete attributes to password fields');
      }
    });

    return this.assessRisk(issues, recommendations);
  }

  // Data Validation
  checkDataValidation(): SecurityCheckResult {
    const issues: string[] = [];
    const recommendations: string[] = [];
    
    // Check form validation
    const forms = Array.from(document.querySelectorAll('form'));
    forms.forEach(form => {
      const inputs = Array.from(form.querySelectorAll('input, textarea, select'));
      const hasValidation = inputs.some(input => 
        input.hasAttribute('required') || 
        input.hasAttribute('pattern') ||
        input.hasAttribute('min') ||
        input.hasAttribute('max')
      );
      
      if (!hasValidation) {
        recommendations.push('Add client-side validation to forms');
      }
    });
    
    // Check for SQL injection patterns (if any dynamic queries)
    const suspiciousPatterns = ['SELECT *', 'DROP TABLE', 'UNION SELECT'];
    suspiciousPatterns.forEach(pattern => {
      if (document.body.innerHTML.toLowerCase().includes(pattern.toLowerCase())) {
        issues.push(`Potential SQL injection pattern detected: ${pattern}`);
      }
    });

    return this.assessRisk(issues, recommendations);
  }

  // Dependency Security
  checkDependencySecurity(): SecurityCheckResult {
    const issues: string[] = [];
    const recommendations: string[] = [];
    
    // Check for known vulnerable patterns
    const scripts = Array.from(document.querySelectorAll('script[src]')) as HTMLScriptElement[];
    scripts.forEach(script => {
      const src = script.src;
      
      // Check for old jQuery versions (example)
      if (src.includes('jquery') && (src.includes('1.') || src.includes('2.'))) {
        issues.push('Old jQuery version detected');
        recommendations.push('Update to latest jQuery version');
      }
      
      // Check for CDN integrity
      if (src.includes('://') && !script.hasAttribute('integrity')) {
        recommendations.push('Add integrity attributes to external scripts');
      }
    });

    return this.assessRisk(issues, recommendations);
  }

  // Comprehensive security audit
  runSecurityAudit(): {
    overall: SecurityCheckResult;
    details: {
      csp: SecurityCheckResult;
      xss: SecurityCheckResult;
      transport: SecurityCheckResult;
      auth: SecurityCheckResult;
      validation: SecurityCheckResult;
      dependencies: SecurityCheckResult;
    };
  } {
    const csp = this.checkCSP();
    const xss = this.checkXSSProtection();
    const transport = this.checkTransportSecurity();
    const auth = this.checkAuthSecurity();
    const validation = this.checkDataValidation();
    const dependencies = this.checkDependencySecurity();
    
    const allChecks = [csp, xss, transport, auth, validation, dependencies];
    const allIssues = allChecks.flatMap(check => check.issues);
    const allRecommendations = allChecks.flatMap(check => check.recommendations);
    
    const criticalCount = allChecks.filter(check => check.riskLevel === 'critical').length;
    const highCount = allChecks.filter(check => check.riskLevel === 'high').length;
    
    let overallRisk: 'low' | 'medium' | 'high' | 'critical' = 'low';
    if (criticalCount > 0) {
      overallRisk = 'critical';
    } else if (highCount > 1) {
      overallRisk = 'high';
    } else if (highCount > 0 || allIssues.length > 3) {
      overallRisk = 'medium';
    }

    return {
      overall: {
        passed: allIssues.length === 0,
        issues: allIssues,
        recommendations: allRecommendations,
        riskLevel: overallRisk,
      },
      details: { csp, xss, transport, auth, validation, dependencies },
    };
  }

  private assessRisk(issues: string[], recommendations: string[]): SecurityCheckResult {
    let riskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low';
    
    if (issues.some(issue => 
      issue.includes('XSS') || 
      issue.includes('eval') || 
      issue.includes('SQL injection')
    )) {
      riskLevel = 'critical';
    } else if (issues.some(issue => 
      issue.includes('HTTPS') || 
      issue.includes('CSP')
    )) {
      riskLevel = 'high';
    } else if (issues.length > 0) {
      riskLevel = 'medium';
    }

    return {
      passed: issues.length === 0,
      issues,
      recommendations,
      riskLevel,
    };
  }

  private getResponseHeader(headerName: string): string | null {
    // This would need to be implemented with actual server response headers
    // For client-side checking, we'd need to make a test request
    return null;
  }

  // Security middleware for API calls
  secureApiCall(url: string, options: RequestInit = {}): Promise<Response> {
    const secureOptions: RequestInit = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...options.headers,
      },
      credentials: 'same-origin',
    };

    // Validate URL
    try {
      new URL(url);
    } catch (error) {
      throw new Error('Invalid URL provided');
    }

    // Log API calls for security monitoring
    errorTracker.captureError(
      `API call: ${options.method || 'GET'} ${url}`,
      'info',
      { url, method: options.method || 'GET' }
    );

    return fetch(url, secureOptions);
  }
}

// Input sanitization utilities
export const sanitizer = {
  sanitizeHtml(input: string): string {
    const div = document.createElement('div');
    div.textContent = input;
    return div.innerHTML;
  },

  sanitizeUrl(url: string): string {
    try {
      const urlObj = new URL(url);
      // Only allow http, https, and mailto protocols
      if (!['http:', 'https:', 'mailto:'].includes(urlObj.protocol)) {
        throw new Error('Invalid protocol');
      }
      return urlObj.toString();
    } catch (error) {
      return '#';
    }
  },

  validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  validatePhone(phone: string): boolean {
    const phoneRegex = /^\+?[\d\s\-\(\)]{10,}$/;
    return phoneRegex.test(phone);
  },
};

// Rate limiting utilities
export const rateLimiter = {
  limits: new Map<string, { count: number; resetTime: number }>(),

  checkLimit(key: string, maxRequests: number = 100, windowMs: number = 60000): boolean {
    const now = Date.now();
    const limit = this.limits.get(key);

    if (!limit || now > limit.resetTime) {
      this.limits.set(key, { count: 1, resetTime: now + windowMs });
      return true;
    }

    if (limit.count >= maxRequests) {
      return false;
    }

    limit.count++;
    return true;
  },

  reset(key: string): void {
    this.limits.delete(key);
  },
};

export const securityHardening = new SecurityHardening();
export default securityHardening;
