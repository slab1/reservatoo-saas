
// Performance monitoring and optimization utilities
import { errorTracker } from './error-tracking';

export interface PerformanceEntry {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  timestamp: number;
}

export interface VitalMetrics {
  CLS: number; // Cumulative Layout Shift
  FID: number; // First Input Delay
  FCP: number; // First Contentful Paint
  LCP: number; // Largest Contentful Paint
  TTFB: number; // Time to First Byte
}

class PerformanceMonitor {
  private entries: PerformanceEntry[] = [];
  private observer: PerformanceObserver | null = null;
  private readonly thresholds = {
    CLS: { good: 0.1, poor: 0.25 },
    FID: { good: 100, poor: 300 },
    FCP: { good: 1800, poor: 3000 },
    LCP: { good: 2500, poor: 4000 },
    TTFB: { good: 800, poor: 1800 },
  };

  constructor() {
    this.initializeObserver();
    this.setupVitalsTracking();
  }

  private initializeObserver(): void {
    if (typeof PerformanceObserver === 'undefined') return;

    this.observer = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach((entry) => {
        this.processEntry(entry);
      });
    });

    // Observe different types of performance entries
    ['navigation', 'paint', 'largest-contentful-paint', 'first-input', 'layout-shift'].forEach(type => {
      try {
        this.observer?.observe({ type, buffered: true });
      } catch (e) {
        // Some browsers might not support certain types
        console.warn(`Performance observer type "${type}" not supported`);
      }
    });
  }

  private setupVitalsTracking(): void {
    // Track Core Web Vitals
    this.trackCLS();
    this.trackFID();
    this.trackLCP();
    this.trackFCP();
    this.trackTTFB();
  }

  private trackCLS(): void {
    let clsValue = 0;
    let clsEntries: PerformanceEntry[] = [];

    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) {
          const firstSessionEntry = clsEntries[0];
          const lastSessionEntry = clsEntries[clsEntries.length - 1];

          if (!firstSessionEntry || 
              entry.startTime - lastSessionEntry.startTime < 1000 ||
              entry.startTime - firstSessionEntry.startTime < 5000) {
            clsEntries.push(entry);
            clsValue += entry.value;
          }
        }
      }

      this.recordMetric('CLS', clsValue);
    });

    observer.observe({ type: 'layout-shift', buffered: true });
  }

  private trackFID(): void {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        this.recordMetric('FID', entry.processingStart - entry.startTime);
      }
    });

    observer.observe({ type: 'first-input', buffered: true });
  }

  private trackLCP(): void {
    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      this.recordMetric('LCP', lastEntry.startTime);
    });

    observer.observe({ type: 'largest-contentful-paint', buffered: true });
  }

  private trackFCP(): void {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.name === 'first-contentful-paint') {
          this.recordMetric('FCP', entry.startTime);
        }
      }
    });

    observer.observe({ type: 'paint', buffered: true });
  }

  private trackTTFB(): void {
    const navigationEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    if (navigationEntry) {
      const ttfb = navigationEntry.responseStart - navigationEntry.requestStart;
      this.recordMetric('TTFB', ttfb);
    }
  }

  private processEntry(entry: PerformanceEntry): void {
    // Process different types of performance entries
    console.log('Performance entry:', entry);
  }

  private recordMetric(name: string, value: number): void {
    const threshold = this.thresholds[name as keyof typeof this.thresholds];
    let rating: 'good' | 'needs-improvement' | 'poor' = 'good';

    if (threshold) {
      if (value > threshold.poor) {
        rating = 'poor';
      } else if (value > threshold.good) {
        rating = 'needs-improvement';
      }
    }

    const performanceEntry: PerformanceEntry = {
      name,
      value,
      rating,
      timestamp: Date.now(),
    };

    this.entries.push(performanceEntry);

    // Log poor performance
    if (rating === 'poor') {
      errorTracker.captureError(
        `Poor ${name} performance: ${value}`,
        'warning',
        { metric: name, value, rating }
      );
    }

    // Limit entries to prevent memory leaks
    if (this.entries.length > 100) {
      this.entries = this.entries.slice(-50);
    }
  }

  // Get performance metrics
  getMetrics(): PerformanceEntry[] {
    return [...this.entries];
  }

  // Get specific metric
  getMetric(name: string): PerformanceEntry | undefined {
    return this.entries.find(entry => entry.name === name);
  }

  // Get Web Vitals summary
  getWebVitals(): Partial<VitalMetrics> {
    const vitals: Partial<VitalMetrics> = {};
    
    ['CLS', 'FID', 'FCP', 'LCP', 'TTFB'].forEach(metric => {
      const entry = this.getMetric(metric);
      if (entry) {
        vitals[metric as keyof VitalMetrics] = entry.value;
      }
    });

    return vitals;
  }

  // Clean up observers
  disconnect(): void {
    this.observer?.disconnect();
  }
}

// Memory monitoring utilities
export const memoryMonitor = {
  getMemoryUsage(): any {
    if ('memory' in performance) {
      return {
        usedJSHeapSize: (performance as any).memory.usedJSHeapSize,
        totalJSHeapSize: (performance as any).memory.totalJSHeapSize,
        jsHeapSizeLimit: (performance as any).memory.jsHeapSizeLimit,
      };
    }
    return null;
  },

  trackMemoryLeaks(): void {
    if ('memory' in performance) {
      const initialMemory = (performance as any).memory.usedJSHeapSize;
      
      setInterval(() => {
        const currentMemory = (performance as any).memory.usedJSHeapSize;
        const growth = currentMemory - initialMemory;
        
        if (growth > 50 * 1024 * 1024) { // 50MB growth
          errorTracker.captureError(
            `Potential memory leak detected: ${growth / 1024 / 1024}MB growth`,
            'warning',
            { memoryGrowth: growth }
          );
        }
      }, 30000); // Check every 30 seconds
    }
  },
};

// Bundle size analyzer
export const bundleAnalyzer = {
  analyzeBundleSize(): { totalSize: number; scripts: Array<{ src: string; estimated: number }> } {
    const scripts = Array.from(document.querySelectorAll('script[src]'));
    let totalSize = 0;
    const scriptSizes: Array<{ src: string; estimated: number }> = [];

    scripts.forEach(script => {
      const src = script.getAttribute('src') || '';
      // Estimate size based on common patterns
      let estimatedSize = 50000; // Default 50KB
      
      if (src.includes('vendor') || src.includes('chunk')) {
        estimatedSize = 200000; // 200KB for vendor chunks
      }
      
      scriptSizes.push({ src, estimated: estimatedSize });
      totalSize += estimatedSize;
    });

    return { totalSize, scripts: scriptSizes };
  },

  checkBundleHealth(): { healthy: boolean; issues: string[] } {
    const analysis = this.analyzeBundleSize();
    const issues: string[] = [];
    
    if (analysis.totalSize > 1024 * 1024) { // 1MB
      issues.push('Bundle size exceeds 1MB');
    }
    
    if (analysis.scripts.length > 10) {
      issues.push('Too many script files loaded');
    }
    
    return {
      healthy: issues.length === 0,
      issues,
    };
  },
};

// Image optimization utilities
export const imageOptimizer = {
  checkImageOptimization(): { optimized: number; total: number; issues: string[] } {
    const images = Array.from(document.querySelectorAll('img'));
    const issues: string[] = [];
    let optimized = 0;

    images.forEach(img => {
      const src = img.src;
      const hasAlt = !!img.alt;
      const isLazy = img.loading === 'lazy';
      const hasWebP = src.includes('.webp') || src.includes('f_webp');
      
      if (!hasAlt) {
        issues.push(`Image missing alt text: ${src}`);
      }
      
      if (!isLazy && !img.getBoundingClientRect().top < window.innerHeight) {
        issues.push(`Image should be lazy loaded: ${src}`);
      }
      
      if (hasWebP && hasAlt && (isLazy || img.getBoundingClientRect().top < window.innerHeight)) {
        optimized++;
      }
    });

    return {
      optimized,
      total: images.length,
      issues,
    };
  },
};

// Create singleton
export const performanceMonitor = new PerformanceMonitor();

// Initialize memory tracking
if (typeof window !== 'undefined') {
  memoryMonitor.trackMemoryLeaks();
}

export default performanceMonitor;
