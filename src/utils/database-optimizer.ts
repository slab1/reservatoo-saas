
import { supabase } from '@/integrations/supabase/client';

interface QueryPerformanceMetric {
  query: string;
  duration: number;
  timestamp: Date;
  success: boolean;
  errorMessage?: string;
}

interface ConnectionPoolConfig {
  maxConnections: number;
  idleTimeout: number;
  connectionTimeout: number;
}

class DatabaseOptimizer {
  private queryMetrics: QueryPerformanceMetric[] = [];
  private maxMetrics = 1000;
  private slowQueryThreshold = 1000; // ms

  constructor(private config: ConnectionPoolConfig = {
    maxConnections: 20,
    idleTimeout: 30000,
    connectionTimeout: 10000
  }) {}

  async executeOptimizedQuery<T>(
    queryFn: () => Promise<T>,
    queryName: string
  ): Promise<T> {
    const startTime = Date.now();
    let success = true;
    let result: T;
    let errorMessage: string | undefined;

    try {
      result = await queryFn();
      return result;
    } catch (error) {
      success = false;
      errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw error;
    } finally {
      const duration = Date.now() - startTime;
      
      this.recordQueryMetric({
        query: queryName,
        duration,
        timestamp: new Date(),
        success,
        errorMessage
      });

      // Log slow queries
      if (duration > this.slowQueryThreshold) {
        console.warn(`Slow query detected: ${queryName} took ${duration}ms`);
      }
    }
  }

  private recordQueryMetric(metric: QueryPerformanceMetric) {
    this.queryMetrics.unshift(metric);
    
    if (this.queryMetrics.length > this.maxMetrics) {
      this.queryMetrics = this.queryMetrics.slice(0, this.maxMetrics);
    }
  }

  getPerformanceStats() {
    const now = Date.now();
    const last24Hours = this.queryMetrics.filter(
      m => now - m.timestamp.getTime() < 24 * 60 * 60 * 1000
    );

    const successfulQueries = last24Hours.filter(m => m.success);
    const failedQueries = last24Hours.filter(m => !m.success);
    const slowQueries = last24Hours.filter(m => m.duration > this.slowQueryThreshold);

    const avgResponseTime = successfulQueries.length > 0
      ? successfulQueries.reduce((sum, m) => sum + m.duration, 0) / successfulQueries.length
      : 0;

    return {
      totalQueries: last24Hours.length,
      successfulQueries: successfulQueries.length,
      failedQueries: failedQueries.length,
      slowQueries: slowQueries.length,
      averageResponseTime: Math.round(avgResponseTime),
      errorRate: last24Hours.length > 0 ? (failedQueries.length / last24Hours.length) * 100 : 0,
      slowQueryRate: last24Hours.length > 0 ? (slowQueries.length / last24Hours.length) * 100 : 0
    };
  }

  getSlowQueries(limit = 10) {
    return this.queryMetrics
      .filter(m => m.duration > this.slowQueryThreshold)
      .sort((a, b) => b.duration - a.duration)
      .slice(0, limit);
  }

  // Optimized query helpers
  async getRestaurantsOptimized(filters?: {
    cuisine?: string;
    city?: string;
    minRating?: number;
  }) {
    return this.executeOptimizedQuery(async () => {
      let query = supabase
        .from('restaurants')
        .select(`
          *,
          restaurant_locations!inner(
            id,
            address,
            city,
            state,
            phone
          )
        `);

      if (filters?.cuisine) {
        query = query.eq('cuisine', filters.cuisine);
      }

      if (filters?.city) {
        query = query.eq('restaurant_locations.city', filters.city);
      }

      if (filters?.minRating) {
        query = query.gte('rating', filters.minRating);
      }

      const { data, error } = await query.order('rating', { ascending: false });
      
      if (error) throw error;
      return data;
    }, 'getRestaurants');
  }

  async getReservationsOptimized(userId: string) {
    return this.executeOptimizedQuery(async () => {
      const { data, error } = await (supabase as any)
        .from('reservations')
        .select(`
          *,
          restaurant_locations(
            restaurant_id,
            restaurants(name, image_url)
          )
        `)
        .eq('user_id', userId)
        .order('reservation_date', { ascending: false });

      if (error) throw error;
      return data;
    }, 'getUserReservations');
  }

  async testDatabaseHealth() {
    try {
      const startTime = Date.now();
      const { data, error } = await supabase
        .from('restaurants')
        .select('id')
        .limit(1);

      const duration = Date.now() - startTime;

      return {
        isHealthy: !error,
        responseTime: duration,
        error: error?.message
      };
    } catch (error) {
      return {
        isHealthy: false,
        responseTime: -1,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
}

export const dbOptimizer = new DatabaseOptimizer();
