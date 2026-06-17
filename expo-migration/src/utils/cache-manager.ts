/**
 * Universal Cache Manager
 * Compatible with both Cloudflare Workers and Node.js/Expo
 */

export interface CacheEntry<T> {
  data: T;
  expires: number;
}

export class CacheManager {
  private memoryCache: Map<string, CacheEntry<any>> = new Map();
  private cloudflareCache: Cache | null = null;
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor(isCloudflare: boolean = false) {
    if (isCloudflare && typeof globalThis.caches !== 'undefined') {
      this.initializeCloudflare();
    }
    this.startCleanup();
  }

  private async initializeCloudflare() {
    try {
      this.cloudflareCache = await globalThis.caches?.default;
    } catch (e) {
      console.warn('Cloudflare cache not available:', e);
    }
  }

  /**
   * خواندن از کش
   */
  async get<T = any>(key: string): Promise<T | null> {
    // حالت Node.js/Memory
    if (this.memoryCache.has(key)) {
      const item = this.memoryCache.get(key);
      if (item && item.expires > Date.now()) {
        return item.data as T;
      }
      this.memoryCache.delete(key);
    }

    // حالت Cloudflare
    if (this.cloudflareCache) {
      try {
        const response = await this.cloudflareCache.match(key);
        if (response) {
          return (await response.json()) as T;
        }
      } catch (e) {
        console.error('Cloudflare cache get error:', e);
      }
    }

    return null;
  }

  /**
   * نوشتن به کش
   * @param ttl Time to live in milliseconds (default: 1 hour)
   */
  async set<T = any>(key: string, data: T, ttl: number = 3600000): Promise<void> {
    // حالت Node.js/Memory
    this.memoryCache.set(key, {
      data,
      expires: Date.now() + ttl
    });

    // حالت Cloudflare
    if (this.cloudflareCache) {
      try {
        const response = new Response(JSON.stringify(data), {
          headers: {
            'Cache-Control': `public, max-age=${Math.floor(ttl / 1000)}`,
            'Content-Type': 'application/json'
          }
        });
        await this.cloudflareCache.put(key, response);
      } catch (e) {
        console.error('Cloudflare cache set error:', e);
      }
    }
  }

  /**
   * حذف یک کلید از کش
   */
  async delete(key: string): Promise<void> {
    this.memoryCache.delete(key);
    if (this.cloudflareCache) {
      try {
        // Cloudflare doesn't have built-in delete
        // معمولاً با override کردن مقدار قدیمی با مقدار خالی انجام می‌شود
        await this.cloudflareCache.put(key, new Response(''));
      } catch (e) {
        console.error('Cloudflare cache delete error:', e);
      }
    }
  }

  /**
   * خالی کردن تمام کش
   */
  clear(): void {
    this.memoryCache.clear();
  }

  /**
   * شمارش آیتم های کش شده
   */
  size(): number {
    return this.memoryCache.size;
  }

  /**
   * تمیز کردن خودکار کش های منقضی
   */
  private startCleanup() {
    this.cleanupInterval = setInterval(() => {
      const now = Date.now();
      for (const [key, value] of this.memoryCache.entries()) {
        if (value.expires <= now) {
          this.memoryCache.delete(key);
        }
      }
    }, 60000); // هر 1 دقیقه
  }

  /**
   * توقف تمیز کردن خودکار
   */
  stopCleanup() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
  }
}

// Export singleton instance
export const globalCache = new CacheManager();
