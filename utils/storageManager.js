/**
 * PrivacyLens Storage Manager
 * Handles all local storage operations with TTL (Time To Live) support.
 * 100% Client-Side. No external transmission.
 */

import { STORAGE } from './constants.js';

const StorageManager = {

    /**
     * Save data with an optional TTL
     * @param {string} key - Storage key
     * @param {any} value - Data to store
     * @param {number} ttl - TTL in milliseconds (optional)
     */
    async set(key, value, ttl = STORAGE.DEFAULT_TTL_MS) {
        const item = {
            value: value,
            expiry: Date.now() + ttl
        };
        return new Promise((resolve) => {
            chrome.storage.local.set({ [key]: item }, () => {
                if (chrome.runtime.lastError) {
                    console.error("Storage set error:", chrome.runtime.lastError);
                }
                resolve();
            });
        });
    },

    /**
     * Retrieve data if not expired
     * @param {string} key - Storage key
     * @returns {Promise<any|null>} - The stored data or null if expired/missing
     */
    async get(key) {
        return new Promise((resolve) => {
            chrome.storage.local.get([key], (result) => {
                if (chrome.runtime.lastError) {
                    console.error("Storage get error:", chrome.runtime.lastError);
                    resolve(null);
                    return;
                }

                const item = result[key];
                if (!item) {
                    resolve(null);
                    return;
                }

                if (Date.now() > item.expiry) {
                    // Item expired, clean it up lazily
                    chrome.storage.local.remove(key);
                    resolve(null);
                } else {
                    resolve(item.value);
                }
            });
        });
    },

    // Concurrency Queue to prevent race conditions during rapid writes
    _queue: Promise.resolve(),

    /**
     * Append a log entry to a list (Safe Sequential Write)
     * @param {string} listKey - Key for the list
     * @param {object} entry - Log entry to append
     * @param {number} maxEntries - Max entries to keep (FIFO)
     */
    async appendLog(listKey, entry, maxEntries = 1000) {
        // Chain promises to ensure sequential execution
        this._queue = this._queue.then(async () => {
            try {
                // [PERF-01] Quota Check
                // If usage exceeds threshold, prune old keys
                const bytesInUse = await this.getUsage();
                if (bytesInUse > STORAGE.QUOTA_THRESHOLD_BYTES) {
                    await this._pruneStorage();
                }

                const result = await new Promise(resolve => chrome.storage.local.get([listKey], resolve));
                const currentList = result[listKey] || [];

                currentList.push({
                    ...entry,
                    timestamp: Date.now()
                });

                // Enforce size limit (FIFO - remove oldest)
                if (currentList.length > maxEntries) {
                    const excess = currentList.length - maxEntries;
                    currentList.splice(0, excess);
                }

                await new Promise(resolve => chrome.storage.local.set({ [listKey]: currentList }, resolve));
            } catch (e) {
                console.error("Storage append error:", e);
            }
        });

        return this._queue;
    },

    /**
     * Delete oldest logs to free space
     */
    async _pruneStorage() {
        console.warn("Storage quota nearing limit. Pruning old logs...");

        try {
            const allKeys = await new Promise(resolve => chrome.storage.local.get(null, resolve));

            // Identify log keys: 'logs_*'
            const logKeys = Object.keys(allKeys).filter(k => k.startsWith('logs_'));

            if (logKeys.length > 0) {
                // Delete oldest PRUNE_COUNT keys
                const victimKeys = logKeys.slice(0, STORAGE.PRUNE_COUNT);
                await new Promise(resolve => chrome.storage.local.remove(victimKeys, resolve));
                console.log(`Pruned ${victimKeys.length} log keys to free space`);
            }
        } catch (error) {
            console.error('Storage pruning failed:', error);
        }
    },

    /**
     * Clear all known application data
     */
    async clearAll() {
        return new Promise((resolve) => {
            chrome.storage.local.clear(() => {
                resolve();
            });
        });
    },

    /**
     * Get total storage usage in bytes
     */
    async getUsage() {
        return new Promise((resolve) => {
            chrome.storage.local.getBytesInUse(null, (bytes) => {
                resolve(bytes);
            });
        });
    }
};

export default StorageManager;
