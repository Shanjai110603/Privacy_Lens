/**
 * PrivacyLens Consent Analyzer
 * Manages consent state and violation detection
 */

import StorageManager from '../../utils/storageManager.js';
import RuleEngine from '../engines/RuleEngine.js';
import { STORAGE } from '../../utils/constants.js';

export class ConsentAnalyzer {
    /**
     * Get consent status for a domain
     * @param {string} domain - Domain to check
     * @returns {Promise<string>} Consent status
     */
    static async getStatus(domain) {
        // Try session storage first (fast, persists SW restart)
        if (chrome.storage.session) {
            const sessionResult = await chrome.storage.session.get(domain);
            if (sessionResult[domain]) {
                return sessionResult[domain];
            }
        }

        // Fallback to local storage
        const stored = await StorageManager.get(`consent_status_${domain}`);
        return stored || RuleEngine.CONSENT_STATUS.UNKNOWN;
    }

    /**
     * Set consent status for a domain
     * @param {string} domain - Domain
     * @param {string} status - Consent status
     * @returns {Promise<void>}
     */
    static async setStatus(domain, status) {
        // Save to session (active context)
        if (chrome.storage.session) {
            await chrome.storage.session.set({ [domain]: status });
        }

        // Persist to local (long term)
        await StorageManager.set(`consent_status_${domain}`, status, STORAGE.CONSENT_TTL_MS);
    }

    /**
     * Detect if an event is a consent violation
     * @param {object} event - Privacy event
     * @param {string} consentStatus - Current consent status
     * @returns {string|null} Violation type or null
     */
    static detectViolation(event, consentStatus) {
        if (consentStatus === RuleEngine.CONSENT_STATUS.UNKNOWN ||
            consentStatus === RuleEngine.CONSENT_STATUS.PENDING) {
            return 'PRE_CONSENT_ACCESS';
        }

        if (consentStatus === RuleEngine.CONSENT_STATUS.REJECTED) {
            return 'CONSENT_VIOLATION';
        }

        return null;
    }

    /**
     * Analyze consent compliance for a domain
     * @param {Array} events - Events for the domain
     * @param {string} consentStatus - Current consent status
     * @returns {object} Compliance analysis
     */
    static analyzeCompliance(events, consentStatus) {
        const violations = events.filter(e =>
            e.violation === 'CONSENT_VIOLATION' ||
            e.violation === 'PRE_CONSENT_ACCESS'
        );

        const preConsentAccess = violations.filter(v => v.violation === 'PRE_CONSENT_ACCESS');
        const directViolations = violations.filter(v => v.violation === 'CONSENT_VIOLATION');

        return {
            status: consentStatus,
            totalViolations: violations.length,
            preConsentAccess: preConsentAccess.length,
            directViolations: directViolations.length,
            isCompliant: violations.length === 0,
            severity: this.getViolationSeverity(violations.length)
        };
    }

    /**
     * Get violation severity
     * @param {number} count - Number of violations
     * @returns {string} Severity level
     */
    static getViolationSeverity(count) {
        if (count === 0) return 'NONE';
        if (count < 3) return 'LOW';
        if (count < 10) return 'MEDIUM';
        return 'HIGH';
    }
}

export default ConsentAnalyzer;
