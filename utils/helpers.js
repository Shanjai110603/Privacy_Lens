/**
 * PrivacyLens Utility Helpers
 * Reusable utility functions for common operations
 */

/**
 * Debounce function execution
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Throttle function execution
 * @param {Function} func - Function to throttle
 * @param {number} limit - Minimum time between executions
 * @returns {Function} Throttled function
 */
export function throttle(func, limit) {
    let inThrottle;
    return function (...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

/**
 * Truncate string to specified length
 * @param {string} str - String to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string} Truncated string
 */
export function truncate(str, maxLength) {
    if (!str || str.length <= maxLength) return str;
    return str.substring(0, maxLength) + '...';
}

/**
 * Format timestamp to human-readable string
 * @param {number} timestamp - Unix timestamp
 * @returns {string} Formatted date/time
 */
export function formatTimestamp(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleString();
}

/**
 * Format timestamp to relative time (e.g., "2 minutes ago")
 * @param {number} timestamp - Unix timestamp
 * @returns {string} Relative time string
 */
export function formatRelativeTime(timestamp) {
    const now = Date.now();
    const diff = now - timestamp;

    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (seconds < 60) return 'Just now';
    if (minutes < 60) return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
    if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
    return `${days} day${days !== 1 ? 's' : ''} ago`;
}

/**
 * Clean and normalize event type for display
 * @param {string} type - Event type
 * @returns {string} Cleaned type
 */
export function cleanEventType(type) {
    if (!type) return 'Unknown';
    return type.replace(/_/g, ' ')
        .toLowerCase()
        .replace(/\b\w/g, l => l.toUpperCase());
}

/**
 * Get risk level color
 * @param {string} level - Risk level (SAFE, LOW, WARNING, DANGER)
 * @returns {string} Color code
 */
export function getRiskColor(level) {
    const colors = {
        'SAFE': '#10b981',
        'LOW': '#34d399',
        'WARNING': '#f59e0b',
        'MEDIUM': '#f59e0b',
        'DANGER': '#dc2626',
        'HIGH': '#dc2626',
        'CRITICAL': '#991b1b'
    };
    return colors[level?.toUpperCase()] || '#64748b';
}

/**
 * Safe JSON parse with fallback
 * @param {string} str - JSON string
 * @param {*} fallback - Fallback value if parse fails
 * @returns {*} Parsed object or fallback
 */
export function safeJSONParse(str, fallback = null) {
    try {
        return JSON.parse(str);
    } catch {
        return fallback;
    }
}

/**
 * Check if extension context is valid
 * @returns {boolean} True if context is valid
 */
export function isExtensionContextValid() {
    return !!(chrome?.runtime?.id);
}

/**
 * Safely send runtime message with error handling
 * @param {object} message - Message to send
 * @returns {Promise<any>} Response or null if failed
 */
export async function safeSendMessage(message) {
    if (!isExtensionContextValid()) {
        console.warn('Extension context invalidated, cannot send message');
        return null;
    }

    try {
        return await chrome.runtime.sendMessage(message);
    } catch (error) {
        console.error('Failed to send message:', error);
        return null;
    }
}

/**
 * Batch async operations with concurrency limit
 * @param {Array} items - Items to process
 * @param {Function} fn - Async function to apply to each item
 * @param {number} concurrency - Max concurrent operations
 * @returns {Promise<Array>} Results
 */
export async function batchAsync(items, fn, concurrency = 5) {
    const results = [];
    for (let i = 0; i < items.length; i += concurrency) {
        const batch = items.slice(i, i + concurrency);
        const batchResults = await Promise.all(batch.map(fn));
        results.push(...batchResults);
    }
    return results;
}

/**
 * Normalize domain name (strip www.)
 * @param {string} domain - Domain to normalize
 * @returns {string} Normalized domain
 */
export function normalizeDomain(domain) {
    if (!domain) return '';
    return domain.toLowerCase().replace(/^www\./, '');
}

export default {
    debounce,
    throttle,
    truncate,
    formatTimestamp,
    formatRelativeTime,
    cleanEventType,
    getRiskColor,
    safeJSONParse,
    isExtensionContextValid,
    safeSendMessage,
    batchAsync,
    normalizeDomain
};
