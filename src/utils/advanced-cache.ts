// Advanced caching utility with TTL support
// This file now re-exports from advanced-cache-manager for consistency
// All code should import from advanced-cache-manager directly

import {
  AdvancedCacheManager,
  restaurantCache,
  userCache,
  searchCache,
  cacheUtils
} from './advanced-cache-manager';
import type { CacheEntry } from './advanced-cache-manager';

// Re-export everything from advanced-cache-manager for backward compatibility
export {
  AdvancedCacheManager,
  restaurantCache,
  userCache,
  searchCache,
  cacheUtils
};
export type { CacheConfig, CacheEntry } from './advanced-cache-manager';

// Legacy AdvancedCache class for backward compatibility
// Note: New code should use AdvancedCacheManager instead
class AdvancedCache {
  private cache: Map<string, CacheEntry<any>>;
  private defaultTTL: number;

  constructor(defaultTTL = 5 * 60 * 1000) { // 5 minutes default
    this.cache = new Map();
    this.defaultTTL = defaultTTL;
  }

  set<T>(key: string, data: T, ttl?: number): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl: ttl || this.defaultTTL,
      accessCount: 0,
      lastAccessed: Date.now(),
    });
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    
    if (!entry) return null;

    const isExpired = Date.now() - entry.timestamp > entry.ttl;
    
    if (isExpired) {
      this.cache.delete(key);
      return null;
    }

    // Update access statistics
    entry.accessCount++;
    entry.lastAccessed = Date.now();

    return entry.data as T;
  }

  has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;

    const isExpired = Date.now() - entry.timestamp > entry.ttl;
    if (isExpired) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  delete(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  invalidatePattern(pattern: string): void {
    const regex = new RegExp(pattern);
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key);
      }
    }
  }

  getStats() {
    const now = Date.now();
    let validEntries = 0;
    let expiredEntries = 0;

    for (const entry of this.cache.values()) {
      if (now - entry.timestamp > entry.ttl) {
        expiredEntries++;
      } else {
        validEntries++;
      }
    }

    return {
      total: this.cache.size,
      valid: validEntries,
      expired: expiredEntries,
    };
  }

  getOrSet<T>(key: string, fetcher: () => Promise<T>, ttl?: number, tags?: string[]): Promise<T> {
    const cached = this.get<T>(key);
    if (cached) return Promise.resolve(cached);

    return fetcher().then(data => {
      this.set(key, data, ttl);
      return data;
    });
  }

  clearByTag(tag: string): void {
    this.invalidatePattern(tag);
  }
}

// Legacy instances - prefer using the ones from advanced-cache-manager
export const advancedCache = new AdvancedCache();
export const legacyRestaurantCache = new AdvancedCache(10 * 60 * 1000); // 10 minutes for restaurants

export default advancedCache;
