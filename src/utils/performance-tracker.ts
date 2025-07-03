
import React from 'react';
import { errorMonitor } from './error-monitoring';

interface PerformanceMetric {
  name: string;
  duration: number;
  timestamp: Date;
  component?: string;
  userId?: string;
  metadata?: Record<string, any>;
}

interface ComponentRenderMetric {
  component: string;
  renderTime: number;
  props?: Record<string, any>;
  timestamp: Date;
}

class PerformanceTracker {
  private metrics: PerformanceMetric[] = [];
  private renderMetrics: ComponentRenderMetric[] = [];
  private maxMetrics = 1000;

  // Track function execution time
  async trackAsyncOperation<T>(
    name: string,
    operation: () => Promise<T>,
    component?: string,
    userId?: string,
    metadata?: Record<string, any>
  ): Promise<T> {
    const startTime = performance.now();
    
    try {
      const result = await operation();
      const duration = performance.now() - startTime;
      
      this.recordMetric({
        name,
        duration,
        timestamp: new Date(),
        component,
        userId,
        metadata
      });

      return result;
    } catch (error) {
      const duration = performance.now() - startTime;
      
      this.recordMetric({
        name: `${name}_error`,
        duration,
        timestamp: new Date(),
        component,
        userId,
        metadata: { ...metadata, error: (error as Error).message }
      });

      errorMonitor.logError(error as Error, {
        component,
        action: name,
        userId,
        metadata
      });

      throw error;
    }
  }

  // Track synchronous operations
  trackSyncOperation<T>(
    name: string,
    operation: () => T,
    component?: string,
    metadata?: Record<string, any>
  ): T {
    const startTime = performance.now();
    
    try {
      const result = operation();
      const duration = performance.now() - startTime;
      
      this.recordMetric({
        name,
        duration,
        timestamp: new Date(),
        component,
        metadata
      });

      return result;
    } catch (error) {
      const duration = performance.now() - startTime;
      
      this.recordMetric({
        name: `${name}_error`,
        duration,
        timestamp: new Date(),
        component,
        metadata: { ...metadata, error: (error as Error).message }
      });

      throw error;
    }
  }

  // Component render tracking
  trackComponentRender(component: string, renderTime: number, props?: Record<string, any>) {
    this.renderMetrics.unshift({
      component,
      renderTime,
      props,
      timestamp: new Date()
    });

    if (this.renderMetrics.length > this.maxMetrics) {
      this.renderMetrics = this.renderMetrics.slice(0, this.maxMetrics);
    }

    // Log slow renders
    if (renderTime > 16) { // 16ms is ~60fps threshold
      console.warn(`Slow render detected: ${component} took ${renderTime.toFixed(2)}ms`);
    }
  }

  private recordMetric(metric: PerformanceMetric) {
    this.metrics.unshift(metric);
    
    if (this.metrics.length > this.maxMetrics) {
      this.metrics = this.metrics.slice(0, this.maxMetrics);
    }

    // Log slow operations
    if (metric.duration > 1000) {
      console.warn(`Slow operation: ${metric.name} took ${metric.duration.toFixed(2)}ms`);
    }
  }

  getMetrics(filters?: {
    component?: string;
    name?: string;
    timeRange?: number; // ms from now
  }) {
    let filteredMetrics = this.metrics;

    if (filters?.component) {
      filteredMetrics = filteredMetrics.filter(m => m.component === filters.component);
    }

    if (filters?.name) {
      filteredMetrics = filteredMetrics.filter(m => m.name.includes(filters.name!));
    }

    if (filters?.timeRange) {
      const cutoff = new Date(Date.now() - filters.timeRange);
      filteredMetrics = filteredMetrics.filter(m => m.timestamp >= cutoff);
    }

    return filteredMetrics;
  }

  getPerformanceStats() {
    const now = Date.now();
    const last24Hours = this.metrics.filter(
      m => now - m.timestamp.getTime() < 24 * 60 * 60 * 1000
    );

    const avgDuration = last24Hours.length > 0
      ? last24Hours.reduce((sum, m) => sum + m.duration, 0) / last24Hours.length
      : 0;

    const slowOperations = last24Hours.filter(m => m.duration > 1000);

    return {
      totalOperations: last24Hours.length,
      averageDuration: Math.round(avgDuration),
      slowOperations: slowOperations.length,
      slowOperationRate: last24Hours.length > 0 ? (slowOperations.length / last24Hours.length) * 100 : 0,
      operationsByComponent: this.groupByComponent(last24Hours),
      slowestOperations: this.getSlowestOperations(10)
    };
  }

  getRenderStats() {
    const now = Date.now();
    const last24Hours = this.renderMetrics.filter(
      m => now - m.timestamp.getTime() < 24 * 60 * 60 * 1000
    );

    const avgRenderTime = last24Hours.length > 0
      ? last24Hours.reduce((sum, m) => sum + m.renderTime, 0) / last24Hours.length
      : 0;

    const slowRenders = last24Hours.filter(m => m.renderTime > 16);

    return {
      totalRenders: last24Hours.length,
      averageRenderTime: Math.round(avgRenderTime * 100) / 100,
      slowRenders: slowRenders.length,
      slowRenderRate: last24Hours.length > 0 ? (slowRenders.length / last24Hours.length) * 100 : 0,
      componentStats: this.groupRendersByComponent(last24Hours)
    };
  }

  private groupByComponent(metrics: PerformanceMetric[]) {
    const grouped: Record<string, { count: number; avgDuration: number }> = {};
    
    metrics.forEach(metric => {
      const component = metric.component || 'unknown';
      if (!grouped[component]) {
        grouped[component] = { count: 0, avgDuration: 0 };
      }
      grouped[component].count++;
      grouped[component].avgDuration = 
        (grouped[component].avgDuration + metric.duration) / grouped[component].count;
    });

    return grouped;
  }

  private groupRendersByComponent(metrics: ComponentRenderMetric[]) {
    const grouped: Record<string, { count: number; avgRenderTime: number }> = {};
    
    metrics.forEach(metric => {
      if (!grouped[metric.component]) {
        grouped[metric.component] = { count: 0, avgRenderTime: 0 };
      }
      grouped[metric.component].count++;
      grouped[metric.component].avgRenderTime = 
        (grouped[metric.component].avgRenderTime + metric.renderTime) / grouped[metric.component].count;
    });

    return grouped;
  }

  private getSlowestOperations(limit: number) {
    return this.metrics
      .sort((a, b) => b.duration - a.duration)
      .slice(0, limit)
      .map(m => ({
        name: m.name,
        duration: Math.round(m.duration),
        component: m.component,
        timestamp: m.timestamp
      }));
  }

  clearMetrics() {
    this.metrics = [];
    this.renderMetrics = [];
  }
}

export const performanceTracker = new PerformanceTracker();

// React component performance HOC
export function withPerformanceTracking<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  componentName?: string
) {
  return function PerformanceTrackedComponent(props: P) {
    const startTime = performance.now();
    
    React.useEffect(() => {
      const renderTime = performance.now() - startTime;
      performanceTracker.trackComponentRender(
        componentName || WrappedComponent.displayName || WrappedComponent.name || 'Unknown',
        renderTime,
        props as Record<string, any>
      );
    });

    return React.createElement(WrappedComponent, props);
  };
}
