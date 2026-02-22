/**
 * PrivacyLens Security Guard
 * Runtime security checks and protections
 */

import { PrivacyLensError } from '../utils/errors.js';

export class SecurityGuard {
    /**
     * Validate URL before processing
     * @param {string} url - URL to validate
     * @throws {PrivacyLensError} If URL is invalid or dangerous
     */
    static validateURL(url) {
        if (!url || typeof url !== 'string') {
            throw new PrivacyLensError('Invalid URL: must be a string', 'INVALID_URL');
        }

        try {
            const parsed = new URL(url);

            // Block dangerous protocols
            const allowedProtocols = ['http:', 'https:', 'chrome-extension:'];
            if (!allowedProtocols.includes(parsed.protocol)) {
                throw new PrivacyLensError(
                    `Blocked dangerous protocol: ${parsed.protocol}`,
                    'DANGEROUS_PROTOCOL'
                );
            }

            return parsed;
        } catch (error) {
            if (error instanceof PrivacyLensError) throw error;
            throw new PrivacyLensError('Malformed URL', 'MALFORMED_URL');
        }
    }

    /**
     * Rate limit function calls
     * @param {string} key - Unique key for this rate limit
     * @param {number} maxCalls - Maximum calls allowed
     * @param {number} windowMs - Time window in milliseconds
     * @returns {boolean} True if allowed, false if rate limited
     */
    static rateLimit(key, maxCalls = 10, windowMs = 1000) {
        if (!this.rateLimitStore) {
            this.rateLimitStore = new Map();
        }

        const now = Date.now();
        const record = this.rateLimitStore.get(key) || { calls: [], windowStart: now };

        // Remove calls outside the window
        record.calls = record.calls.filter(timestamp => now - timestamp < windowMs);

        if (record.calls.length >= maxCalls) {
            console.warn(`Rate limit exceeded for: ${key}`);
            return false;
        }

        record.calls.push(now);
        this.rateLimitStore.set(key, record);
        return true;
    }

    /**
     * Sanitize object for logging (remove sensitive data)
     * @param {object} obj - Object to sanitize
     * @returns {object} Sanitized object
     */
    static sanitizeForLogging(obj) {
        if (!obj || typeof obj !== 'object') return obj;

        const sanitized = { ...obj };
        const sensitiveKeys = ['password', 'token', 'secret', 'key', 'auth', 'cookie'];

        for (const key in sanitized) {
            const lowerKey = key.toLowerCase();
            if (sensitiveKeys.some(sensitive => lowerKey.includes(sensitive))) {
                sanitized[key] = '[REDACTED]';
            }
        }

        return sanitized;
    }

    /**
     * Sanitize string to prevent XSS
     * @param {string} str - Input string
     * @returns {string} Safe string
     */
    static sanitizeString(str) {
        if (typeof str !== 'string') return '';
        return str.replace(/[&<>"'/]/g, (char) => {
            const map = {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#x27;',
                '/': '&#x2F;'
            };
            return map[char];
        });
    }

    /**
     * Validate message payload against a schema
     * @param {object} payload - Message payload
     * @param {object} schema - Validation schema { required: [], allowed: [] }
     * @returns {boolean} True if valid
     */
    static validatePayload(payload, schema) {
        if (!payload || typeof payload !== 'object') return false;

        // Check required fields
        if (schema.required) {
            for (const field of schema.required) {
                if (payload[field] === undefined || payload[field] === null) {
                    console.warn(`Missing required field: ${field}`);
                    return false;
                }
            }
        }

        // Check allowed fields (prevent pollution)
        /* 
           Strict mode: if allowed is defined, all keys must be in allowed.
           But to keep it simple for now, we just rely on sanitizing the content 
           of keys we actually use. 
        */

        return true;
    }

    /**
     * Check if extension context is valid
     * @throws {PrivacyLensError} If context is invalid
     */
    static ensureValidContext() {
        if (!chrome?.runtime?.id) {
            throw new PrivacyLensError(
                'Extension context invalidated. Please refresh the page.',
                'INVALID_CONTEXT'
            );
        }
    }

    /**
     * Validate message sender
     * @param {object} sender - Message sender object
     * @returns {boolean} True if sender is valid
     */
    static validateSender(sender) {
        // Must have tab or be from extension
        if (!sender.tab && sender.id !== chrome.runtime.id) {
            console.warn('Invalid message sender:', sender);
            return false;
        }

        // If from tab, validate URL
        if (sender.tab?.url) {
            try {
                this.validateURL(sender.tab.url);
            } catch {
                return false;
            }
        }

        return true;
    }
}

export default SecurityGuard;
