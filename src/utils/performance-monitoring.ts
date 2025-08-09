
// Performance monitoring and optimization utilities
import { errorTracker } from './error-tracking';

export interface PerformanceMetric {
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
  private entries: PerformanceMetric[] = [];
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
    let clsEntries: any[] = [];

    if (typeof PerformanceObserver === 'undefined') return;

    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const layoutShiftEntry = entry as any;
        if (!layoutShiftEntry.hadRecentInput) {
          const firstSessionEntry = clsEntries[0];
          const lastSessionEntry = clsEntries[clsEntries.length - 1];

          if (!firstSessionEntry || 
              layoutShiftEntry.startTime - lastSessionEntry.startTime < 1000 ||
              layoutShiftEntry.startTime - firstSessionEntry.startTime < 5000) {
            clsEntries.push(layoutShiftEntry);
            clsValue += layoutShiftEntry.value;
          }
        }
      }

      this.recordMetric('CLS', clsValue);
    });

    try {
      observer.observe({ type: 'layout-shift', buffered: true });
    } catch (e) {
      console.warn('Layout shift observation not supported');
    }
  }

  private trackFID(): void {
    if (typeof PerformanceObserver === 'undefined') return;

    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const fidEntry = entry as any;
        this.recordMetric('FID', fidEntry.processingStart - fidEntry.startTime);
      }
    });

    try {
      observer.observe({ type: 'first-input', buffered: true });
    } catch (e) {
      console.warn('First input observation not supported');
    }
  }

  private trackLCP(): void {
    if (typeof PerformanceObserver === 'undefined') return;

    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      this.recordMetric('LCP', lastEntry.startTime);
    });

    try {
      observer.observe({ type: 'largest-contentful-paint', buffered: true });
    } catch (e) {
      console.warn('Largest contentful paint observation not supported');
    }
  }

  private trackFCP(): void {
    if (typeof PerformanceObserver === 'undefined') return;

    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.name === 'first-contentful-paint') {
          this.recordMetric('FCP', entry.startTime);
        }
      }
    });

    try {
      observer.observe({ type: 'paint', buffered: true });
    } catch (e) {
      console.warn('Paint observation not supported');
    }
  }

  private trackTTFB(): void {
    if (typeof performance === 'undefined') return;
    
    const navigationEntries = performance.getEntriesByType('navigation');
    if (navigationEntries.length > 0) {
      const navigationEntry = navigationEntries[0] as PerformanceNavigationTiming;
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

    const performanceMetric: PerformanceMetric = {
      name,
      value,
      rating,
      timestamp: Date.now(),
    };

    this.entries.push(performanceMetric);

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
  getMetrics(): PerformanceMetric[] {
    return [...this.entries];
  }

  // Get specific metric
  getMetric(name: string): PerformanceMetric | undefined {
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

  // Initialize monitoring
  init(): void {
    this.initializeObserver();
    this.setupVitalsTracking();
  }

  // Clean up observers
  disconnect(): void {
    this.observer?.disconnect();
  }
}

// Memory monitoring utilities with enhanced tracking
export const memoryMonitor = {
  private: {
    intervalId: null as NodeJS.Timeout | null,
    observers: new Set<PerformanceObserver>(),
    memoryHistory: [] as Array<{ timestamp: number; usage: number }>,
  },

  getMemoryUsage(): any {
    if (typeof performance !== 'undefined' && 'memory' in performance) {
      return {
        usedJSHeapSize: (performance as any).memory.usedJSHeapSize,
        totalJSHeapSize: (performance as any).memory.totalJSHeapSize,
        jsHeapSizeLimit: (performance as any).memory.jsHeapSizeLimit,
        percentUsed: ((performance as any).memory.usedJSHeapSize / (performance as any).memory.jsHeapSizeLimit) * 100,
      };
    }
    return null;
  },

  trackMemoryLeaks(): void {
    if (typeof performance !== 'undefined' && 'memory' in performance) {
      const initialMemory = (performance as any).memory.usedJSHeapSize;
      
      // Clear existing interval if any
      if (this.private.intervalId) {
        clearInterval(this.private.intervalId);
      }
      
      this.private.intervalId = setInterval(() => {
        const memInfo = this.getMemoryUsage();
        if (!memInfo) return;
        
        const currentMemory = memInfo.usedJSHeapSize;
        const growth = currentMemory - initialMemory;
        
        // Store memory history
        this.private.memoryHistory.push({
          timestamp: Date.now(),
          usage: currentMemory
        });
        
        // Keep only last 20 entries
        if (this.private.memoryHistory.length > 20) {
          this.private.memoryHistory = this.private.memoryHistory.slice(-20);
        }
        
        // Check for critical memory usage
        if (memInfo.percentUsed > 85) {
          errorTracker.captureError(
            `Critical memory usage: ${memInfo.percentUsed.toFixed(2)}%`,
            'error',
            { memoryUsage: memInfo, type: 'critical_memory' }
          );
          this.optimizeMemory();
        } else if (growth > 30 * 1024 * 1024) { // 30MB growth
          errorTracker.captureError(
            `Potential memory leak detected: ${(growth / 1024 / 1024).toFixed(2)}MB growth`,
            'warning',
            { memoryGrowth: growth, memoryUsage: memInfo, type: 'memory_leak' }
          );
        }
      }, 15000); // Check every 15 seconds
    }
  },

  optimizeMemory(): void {
    try {
      // Force garbage collection if available
      if ('gc' in window && typeof (window as any).gc === 'function') {
        (window as any).gc();
      }
      
      // Clear component caches if available
      if (typeof window !== 'undefined' && 'componentCache' in window) {
        (window as any).componentCache?.clear?.();
      }
      
      // Disconnect old observers
      this.private.observers.forEach(observer => observer.disconnect());
      this.private.observers.clear();
      
      console.log('Memory optimization performed');
    } catch (error) {
      console.warn('Memory optimization failed:', error);
    }
  },

  getMemoryTrend(): { trend: 'increasing' | 'stable' | 'decreasing'; rate: number } {
    if (this.private.memoryHistory.length < 3) {
      return { trend: 'stable', rate: 0 };
    }
    
    const recent = this.private.memoryHistory.slice(-3);
    const diff = recent[recent.length - 1].usage - recent[0].usage;
    const timeDiff = recent[recent.length - 1].timestamp - recent[0].timestamp;
    
    const rate = diff / (timeDiff / 1000); // bytes per second
    
    if (Math.abs(rate) < 1024) { // Less than 1KB/s change
      return { trend: 'stable', rate };
    }
    
    return {
      trend: rate > 0 ? 'increasing' : 'decreasing',
      rate
    };
  },

  cleanup(): void {
    if (this.private.intervalId) {
      clearInterval(this.private.intervalId);
      this.private.intervalId = null;
    }
    this.private.observers.forEach(observer => observer.disconnect());
    this.private.observers.clear();
    this.private.memoryHistory = [];
  },
};

// Bundle size analyzer
export const bundleAnalyzer = {
  analyzeBundleSize(): { totalSize: number; scripts: Array<{ src: string; estimated: number }> } {
    const scripts = Array.from(document.querySelectorAll('script[src]')) as HTMLScriptElement[];
    let totalSize = 0;
    const scriptSizes: Array<{ src: string; estimated: number }> = [];

    scripts.forEach(script => {
      const src = script.src || '';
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
      
      if (!isLazy && img.getBoundingClientRect().top >= window.innerHeight) {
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
