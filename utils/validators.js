/**
 * PrivacyLens Input Validators
 * Validates and sanitizes user input to prevent XSS and data corruption
 */

import { VALIDATION } from './constants.js';

export class InputValidator {
    /**
     * Validate cookie name
     * @param {string} name - Cookie name to validate
     * @returns {boolean} True if valid
     */
    static validateCookieName(name) {
        if (typeof name !== 'string') return false;
        if (name.length === 0 || name.length > VALIDATION.MAX_COOKIE_NAME_LENGTH) return false;
        // Relaxed validation: Allow most ASCII characters except control chars and separators
        // Regex allows: alphanumeric, special chars !#$%&'*+-.^_`|~
        // Most browsers are more permissive, but we'll stick to safe-ish tokens
        return /^[!#$%&'*+\-.0-9A-Z^_`a-z|~:()<>@,;\\/\[\]?={} ]+$/i.test(name)
            && /^[^;=]+$/.test(name); // Basic sanity check: no ; or =
    }

    /**
     * Validate URL
     * @param {string} url - URL to validate
     * @returns {boolean} True if valid
     */
    static validateURL(url) {
        if (typeof url !== 'string') return false;
        if (url.length > VALIDATION.MAX_URL_LENGTH) return false;

        try {
            const parsed = new URL(url);
            // Only allow http and https
            return parsed.protocol === 'http:' || parsed.protocol === 'https:';
        } catch {
            return false;
        }
    }

    /**
     * Validate domain name
     * @param {string} domain - Domain to validate
     * @returns {boolean} True if valid
     */
    static validateDomain(domain) {
        if (typeof domain !== 'string') return false;
        if (domain.length === 0 || domain.length > 253) return false;

        if (domain === 'localhost') return true;

        // Allow IP addresses (simple check)
        if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(domain)) return true;

        // Basic domain validation (relaxed)
        return /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z0-9]{2,}$/i.test(domain);
    }

    /**
     * Validate extension ID
     * @param {string} id - Extension ID to validate
     * @returns {boolean} True if valid
     */
    static validateExtensionId(id) {
        if (typeof id !== 'string') return false;
        // Chrome extension IDs are 32 characters, lowercase a-p
        return /^[a-p]{32}$/.test(id);
    }

    /**
     * Validate timestamp
     * @param {number} timestamp - Timestamp to validate
     * @returns {boolean} True if valid
     */
    static validateTimestamp(timestamp) {
        if (typeof timestamp !== 'number') return false;
        // Reasonable range: year 2000 to 2100
        const min = new Date('2000-01-01').getTime();
        const max = new Date('2100-01-01').getTime();
        return timestamp >= min && timestamp <= max;
    }

    /**
     * Sanitize HTML string (convert to text)
     * @param {string} str - String to sanitize
     * @returns {string} Sanitized string
     */
    static sanitizeHTML(str) {
        if (typeof str !== 'string') return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    /**
     * Sanitize for display (escape special characters)
     * @param {string} str - String to sanitize
     * @returns {string} Sanitized string
     */
    static sanitizeForDisplay(str) {
        if (typeof str !== 'string') return '';
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#x27;')
            .replace(/\//g, '&#x2F;');
    }

    /**
     * Validate event object structure
     * @param {object} event - Event object to validate
     * @returns {boolean} True if valid
     */
    static validateEvent(event) {
        if (!event || typeof event !== 'object') return false;

        // Required fields
        if (!event.type || typeof event.type !== 'string') return false;
        if (!event.timestamp || !this.validateTimestamp(event.timestamp)) return false;

        return true;
    }

    /**
     * Validate and sanitize cookie object
     * @param {object} cookie - Cookie object to validate
     * @returns {object|null} Sanitized cookie or null if invalid
     */
    static validateCookie(cookie) {
        if (!cookie || typeof cookie !== 'object') return null;

        if (!this.validateCookieName(cookie.name)) return null;
        if (cookie.domain && !this.validateDomain(cookie.domain.replace(/^\./, ''))) return null;

        return {
            name: cookie.name,
            value: cookie.value ? String(cookie.value).substring(0, 1000) : '',
            domain: cookie.domain || '',
            secure: Boolean(cookie.secure),
            httpOnly: Boolean(cookie.httpOnly),
            expirationDate: cookie.expirationDate || null
        };
    }
}

export default InputValidator;
