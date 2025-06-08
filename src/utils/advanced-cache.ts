
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
  accessCount: number;
  lastAccessed: number;
  tags: string[];
}

interface CacheStats {
  hits: number;
  misses: number;
  evictions: number;
  totalSize: number;
}

export class AdvancedCache<T = any> {
  private cache = new Map<string, CacheEntry<T>>();
  private stats: CacheStats = { hits: 0, misses: 0, evictions: 0, totalSize: 0 };
  private readonly maxSize: number;
  private readonly defaultTTL: number;
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor(maxSize: number = 1000, defaultTTL: number = 5 * 60 * 1000) {
    this.maxSize = maxSize;
    this.defaultTTL = defaultTTL;
    this.startCleanupInterval();
  }

  // Set cache entry with optional TTL and tags
  set(key: string, data: T, ttl?: number, tags: string[] = []): void {
    const now = Date.now();
    const entry: CacheEntry<T> = {
      data,
      timestamp: now,
      ttl: ttl || this.defaultTTL,
      accessCount: 0,
      lastAccessed: now,
      tags,
    };

    // If cache is full, evict least recently used item
    if (this.cache.size >= this.maxSize && !this.cache.has(key)) {
      this.evictLRU();
    }

    this.cache.set(key, entry);
    this.stats.totalSize = this.cache.size;
  }

  // Get cache entry
  get(key: string): T | null {
    const entry = this.cache.get(key);
    const now = Date.now();

    if (!entry) {
      this.stats.misses++;
      return null;
    }

    // Check if entry has expired
    if (now - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      this.stats.misses++;
      this.stats.totalSize = this.cache.size;
      return null;
    }

    // Update access statistics
    entry.accessCount++;
    entry.lastAccessed = now;
    this.stats.hits++;

    return entry.data;
  }

  // Get with fallback function
  async getOrSet(
    key: string,
    fallbackFn: () => Promise<T>,
    ttl?: number,
    tags: string[] = []
  ): Promise<T> {
    const cached = this.get(key);
    if (cached !== null) {
      return cached;
    }

    try {
      const data = await fallbackFn();
      this.set(key, data, ttl, tags);
      return data;
    } catch (error) {
      console.error(`Failed to fetch data for key ${key}:`, error);
      throw error;
    }
  }

  // Check if key exists and is not expired
  has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;

    const now = Date.now();
    if (now - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      this.stats.totalSize = this.cache.size;
      return false;
    }

    return true;
  }

  // Delete specific key
  delete(key: string): boolean {
    const deleted = this.cache.delete(key);
    if (deleted) {
      this.stats.totalSize = this.cache.size;
    }
    return deleted;
  }

  // Clear cache by tags
  clearByTag(tag: string): number {
    let cleared = 0;
    
    for (const [key, entry] of this.cache.entries()) {
      if (entry.tags.includes(tag)) {
        this.cache.delete(key);
        cleared++;
      }
    }

    this.stats.totalSize = this.cache.size;
    return cleared;
  }

  // Clear all expired entries
  clearExpired(): number {
    const now = Date.now();
    let cleared = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key);
        cleared++;
      }
    }

    this.stats.totalSize = this.cache.size;
    return cleared;
  }

  // Clear all cache
  clear(): void {
    this.cache.clear();
    this.stats.totalSize = 0;
  }

  // Get cache statistics
  getStats(): CacheStats & { hitRatio: number } {
    const total = this.stats.hits + this.stats.misses;
    const hitRatio = total > 0 ? this.stats.hits / total : 0;

    return {
      ...this.stats,
      hitRatio,
    };
  }

  // Get cache keys
  keys(): string[] {
    return Array.from(this.cache.keys());
  }

  // Get cache size
  size(): number {
    return this.cache.size;
  }

  // Export cache data for persistence
  export(): Record<string, any> {
    const data: Record<string, any> = {};
    
    for (const [key, entry] of this.cache.entries()) {
      data[key] = {
        data: entry.data,
        timestamp: entry.timestamp,
        ttl: entry.ttl,
        tags: entry.tags,
      };
    }

    return data;
  }

  // Import cache data
  import(data: Record<string, any>): void {
    const now = Date.now();
    
    for (const [key, entryData] of Object.entries(data)) {
      // Only import non-expired entries
      if (now - entryData.timestamp < entryData.ttl) {
        const entry: CacheEntry<T> = {
          data: entryData.data,
          timestamp: entryData.timestamp,
          ttl: entryData.ttl,
          accessCount: 0,
          lastAccessed: now,
          tags: entryData.tags || [],
        };
        
        this.cache.set(key, entry);
      }
    }

    this.stats.totalSize = this.cache.size;
  }

  // Evict least recently used item
  private evictLRU(): void {
    let oldestKey: string | null = null;
    let oldestTime = Date.now();

    for (const [key, entry] of this.cache.entries()) {
      if (entry.lastAccessed < oldestTime) {
        oldestTime = entry.lastAccessed;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.cache.delete(oldestKey);
      this.stats.evictions++;
      this.stats.totalSize = this.cache.size;
    }
  }

  // Start cleanup interval
  private startCleanupInterval(): void {
    this.cleanupInterval = setInterval(() => {
      this.clearExpired();
    }, 60000); // Run every minute
  }

  // Stop cleanup interval
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.clear();
  }
}

// Create singleton instances for different data types
export const restaurantCache = new AdvancedCache(500, 5 * 60 * 1000); // 5 minutes
export const userCache = new AdvancedCache(200, 30 * 60 * 1000); // 30 minutes
export const imageCache = new AdvancedCache(1000, 60 * 60 * 1000); // 1 hour
export const searchCache = new AdvancedCache(100, 2 * 60 * 1000); // 2 minutes

// Utility functions for common cache operations
export const cacheUtils = {
  // Generate cache key from object
  generateKey: (prefix: string, params: Record<string, any>): string => {
    const sortedParams = Object.keys(params)
      .sort()
      .reduce((result, key) => {
        result[key] = params[key];
        return result;
      }, {} as Record<string, any>);
    
    return `${prefix}:${JSON.stringify(sortedParams)}`;
  },

  // Batch clear multiple caches
  clearAll: (): void => {
    restaurantCache.clear();
    userCache.clear();
    imageCache.clear();
    searchCache.clear();
  },

  // Get combined statistics
  getAllStats: () => ({
    restaurant: restaurantCache.getStats(),
    user: userCache.getStats(),
    image: imageCache.getStats(),
    search: searchCache.getStats(),
  }),

  // Persist cache to localStorage
  persistToStorage: (): void => {
    try {
      const cacheData = {
        restaurant: restaurantCache.export(),
        user: userCache.export(),
        image: imageCache.export(),
        search: searchCache.export(),
      };
      
      localStorage.setItem('app_cache', JSON.stringify(cacheData));
    } catch (error) {
      console.warn('Failed to persist cache to localStorage:', error);
    }
  },

  // Load cache from localStorage
  loadFromStorage: (): void => {
    try {
      const cacheData = localStorage.getItem('app_cache');
      if (cacheData) {
        const parsed = JSON.parse(cacheData);
        
        if (parsed.restaurant) restaurantCache.import(parsed.restaurant);
        if (parsed.user) userCache.import(parsed.user);
        if (parsed.image) imageCache.import(parsed.image);
        if (parsed.search) searchCache.import(parsed.search);
      }
    } catch (error) {
      console.warn('Failed to load cache from localStorage:', error);
    }
  },
};

// Initialize cache from storage on load
if (typeof window !== 'undefined') {
  cacheUtils.loadFromStorage();
  
  // Persist cache before page unload
  window.addEventListener('beforeunload', () => {
    cacheUtils.persistToStorage();
  });
}
