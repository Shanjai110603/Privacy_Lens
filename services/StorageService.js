/**
 * PrivacyLens Storage Service
 * Abstraction layer over StorageManager for business logic
 */

import StorageManager from '../utils/storageManager.js';
import PrivacyEvent from '../core/models/Event.js';
import { STORAGE } from '../utils/constants.js';
import CacheManager from './CacheManager.js';

export class StorageService {
    /**
     * Get logs for a domain with pagination and caching
     * @param {string} domain - Domain to get logs for
     * @param {object} options - Query options
     * @returns {Promise<object>} Paginated results
     */
    static async getLogs(domain, options = {}) {
        const {
            limit = STORAGE.MAX_LOG_ENTRIES,
            offset = 0,
            filter = null,
            useCache = true
        } = options;

        // Check cache first
        const cacheKey = `logs_${domain}_${limit}_${offset}`;
        if (useCache) {
            const cached = CacheManager.get(cacheKey);
            if (cached) {
                return cached;
            }
        }

        const allLogs = await StorageManager.get(`logs_${domain}`) || [];

        let filtered = allLogs;
        if (filter && typeof filter === 'function') {
            filtered = allLogs.filter(filter);
        }

        const result = {
            data: filtered.slice(offset, offset + limit),
            total: filtered.length,
            hasMore: offset + limit < filtered.length,
            offset,
            limit
        };

        // Cache the result for 30 seconds
        if (useCache) {
            CacheManager.set(cacheKey, result, 30 * 1000);
        }

        return result;
    }

    /**
     * Append a privacy event to logs
     * @param {string} domain - Domain
     * @param {PrivacyEvent|object} event - Event to append
     * @returns {Promise<void>}
     */
    static async appendEvent(domain, event) {
        // Convert to PrivacyEvent if needed
        const privacyEvent = event instanceof PrivacyEvent
            ? event
            : new PrivacyEvent(event);

        // Validate before storing
        if (!privacyEvent.isValid()) {
            console.warn('Invalid event, skipping storage:', event);
            return;
        }

        await StorageManager.appendLog(
            `logs_${domain}`,
            privacyEvent.toStorageFormat(),
            STORAGE.MAX_LOG_ENTRIES
        );

        // Invalidate cache for this domain
        this.invalidateCache(domain);
    }

    /**
     * Invalidate cache for a domain
     * @param {string} domain - Domain to invalidate
     */
    static invalidateCache(domain) {
        // Clear all cache entries for this domain
        const keysToDelete = [];
        // Assuming CacheManager.cache is a Map or similar iterable structure
        // If CacheManager.cache is not directly accessible or iterable,
        // CacheManager would need a method like `CacheManager.getKeys()` or `CacheManager.clearMatching(prefix)`
        for (const key of CacheManager.cache.keys()) {
            if (key.startsWith(`logs_${domain}_`)) {
                keysToDelete.push(key);
            }
        }
        keysToDelete.forEach(key => CacheManager.delete(key));
    }

    /**
     * Get all logs across all domains
     * @param {object} options - Query options
     * @returns {Promise<Array>} All logs
     */
    static async getAllLogs(options = {}) {
        const { limit = 100 } = options;

        // This is expensive - should be used sparingly
        const allData = await new Promise(resolve =>
            chrome.storage.local.get(null, resolve)
        );

        const logKeys = Object.keys(allData).filter(k => k.startsWith('logs_'));
        const allLogs = [];

        for (const key of logKeys) {
            const logs = allData[key] || [];
            allLogs.push(...logs);
        }

        // Sort by timestamp descending
        allLogs.sort((a, b) => b.timestamp - a.timestamp);

        return allLogs.slice(0, limit);
    }

    /**
     * Clear logs for a specific domain
     * @param {string} domain - Domain to clear
     * @returns {Promise<void>}
     */
    static async clearDomainLogs(domain) {
        await new Promise(resolve =>
            chrome.storage.local.remove(`logs_${domain}`, resolve)
        );
    }

    /**
     * Get storage usage statistics
     * @returns {Promise<object>} Usage stats
     */
    static async getUsageStats() {
        const bytesInUse = await StorageManager.getUsage();
        const allData = await new Promise(resolve =>
            chrome.storage.local.get(null, resolve)
        );

        const logKeys = Object.keys(allData).filter(k => k.startsWith('logs_'));
        const totalEvents = logKeys.reduce((sum, key) => {
            return sum + (allData[key]?.length || 0);
        }, 0);

        return {
            bytesInUse,
            percentUsed: (bytesInUse / STORAGE.QUOTA_THRESHOLD_BYTES) * 100,
            totalDomains: logKeys.length,
            totalEvents,
            nearingLimit: bytesInUse > STORAGE.QUOTA_THRESHOLD_BYTES * 0.8
        };
    }
}

export default StorageService;
