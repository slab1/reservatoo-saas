export interface PerformanceMetric {
  name: string;
  value: number;
  timestamp: number;
}

class SimplePerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private readonly maxMetrics = 50;

  // Track a simple performance metric
  track(name: string, value: number): void {
    const metric: PerformanceMetric = {
      name,
      value,
      timestamp: Date.now(),
    };

    this.metrics.unshift(metric);

    // Keep only recent metrics
    if (this.metrics.length > this.maxMetrics) {
      this.metrics = this.metrics.slice(0, this.maxMetrics);
    }

    // Log slow operations
    if (value > 1000) { // Over 1 second
      console.warn(`Slow operation detected: ${name} took ${value}ms`);
    }
  }

  // Get recent metrics
  getMetrics(name?: string): PerformanceMetric[] {
    if (name) {
      return this.metrics.filter(m => m.name === name);
    }
    return [...this.metrics];
  }

  // Clear all metrics
  clear(): void {
    this.metrics = [];
  }

  // Track async function execution time
  async timeAsync<T>(name: string, fn: () => Promise<T>): Promise<T> {
    const start = performance.now();
    try {
      const result = await fn();
      const duration = performance.now() - start;
      this.track(name, duration);
      return result;
    } catch (error) {
      const duration = performance.now() - start;
      this.track(`${name}_error`, duration);
      throw error;
    }
  }

  // Track sync function execution time
  time<T>(name: string, fn: () => T): T {
    const start = performance.now();
    try {
      const result = fn();
      const duration = performance.now() - start;
      this.track(name, duration);
      return result;
    } catch (error) {
      const duration = performance.now() - start;
      this.track(`${name}_error`, duration);
      throw error;
    }
  }
}

export const performanceUtils = new SimplePerformanceMonitor();
