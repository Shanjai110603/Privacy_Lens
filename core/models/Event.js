/**
 * PrivacyLens Event Model
 * Standardized event structure for all privacy events
 */

export class PrivacyEvent {
    constructor(data) {
        this.type = data.type || 'UNKNOWN';
        this.method = data.method || 'unknown';
        this.timestamp = data.timestamp || Date.now();
        this.url = data.url || '';
        this.domain = data.domain || '';

        // Optional fields
        this.key = data.key || null;
        this.value = data.value || null;
        this.consentStatus = data.consentStatus || null;
        this.violation = data.violation || null;
        this.isMalicious = data.isMalicious || false;
        this.metadata = data.metadata || {};
    }

    /**
     * Validate event structure
     * @returns {boolean} True if valid
     */
    isValid() {
        return !!(this.type && this.timestamp && this.method);
    }

    /**
     * Convert to storage format
     * @returns {object} Plain object for storage
     */
    toStorageFormat() {
        return {
            type: this.type,
            method: this.method,
            timestamp: this.timestamp,
            url: this.url,
            domain: this.domain,
            key: this.key,
            consentStatus: this.consentStatus,
            violation: this.violation,
            isMalicious: this.isMalicious,
            ...this.metadata
        };
    }

    /**
     * Create from storage format
     * @param {object} data - Stored data
     * @returns {PrivacyEvent} Event instance
     */
    static fromStorage(data) {
        return new PrivacyEvent(data);
    }
}

export default PrivacyEvent;
