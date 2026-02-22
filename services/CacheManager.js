/**
 * PrivacyLens Cache Manager
 * In-memory caching for performance optimization
 */

export class CacheManager {
    static cache = new Map();
    static ttls = new Map();

    /**
     * Get cached value
     * @param {string} key - Cache key
     * @returns {*} Cached value or null
     */
    static get(key) {
        const ttl = this.ttls.get(key);

        // Check if expired
        if (ttl && Date.now() > ttl) {
            this.delete(key);
            return null;
        }

        return this.cache.get(key) || null;
    }

    /**
     * Set cached value
     * @param {string} key - Cache key
     * @param {*} value - Value to cache
     * @param {number} ttlMs - TTL in milliseconds (default: 5 minutes)
     */
    static set(key, value, ttlMs = 5 * 60 * 1000) {
        this.cache.set(key, value);
        this.ttls.set(key, Date.now() + ttlMs);
    }

    /**
     * Delete cached value
     * @param {string} key - Cache key
     */
    static delete(key) {
        this.cache.delete(key);
        this.ttls.delete(key);
    }

    /**
     * Clear all cache
     */
    static clear() {
        this.cache.clear();
        this.ttls.clear();
    }

    /**
     * Get cache size
     * @returns {number} Number of cached items
     */
    static size() {
        return this.cache.size;
    }

    /**
     * Clean expired entries
     */
    static cleanup() {
        const now = Date.now();
        for (const [key, ttl] of this.ttls.entries()) {
            if (now > ttl) {
                this.delete(key);
            }
        }
    }
}

// Auto-cleanup every 5 minutes
if (typeof setInterval !== 'undefined') {
    setInterval(() => CacheManager.cleanup(), 5 * 60 * 1000);
}

export default CacheManager;
