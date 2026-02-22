/**
 * PrivacyLens Fingerprint Analyzer
 * Centralized fingerprinting detection and analysis
 */

import RuleEngine from '../engines/RuleEngine.js';

export class FingerprintAnalyzer {
    /**
     * Analyze events for fingerprinting patterns
     * @param {Array} events - Array of privacy events
     * @returns {object} Analysis results
     */
    static analyze(events) {
        const fingerprintEvents = events.filter(e => this.isFingerprinting(e.method));

        const byType = {};
        fingerprintEvents.forEach(event => {
            const type = event.type || 'UNKNOWN';
            byType[type] = (byType[type] || 0) + 1;
        });

        return {
            total: fingerprintEvents.length,
            byType,
            severity: this.calculateSeverity(fingerprintEvents.length),
            techniques: Object.keys(byType)
        };
    }

    /**
     * Check if a method is fingerprinting
     * @param {string} method - Method name
     * @returns {boolean} True if fingerprinting
     */
    static isFingerprinting(method) {
        return RuleEngine.isFingerprinting(method);
    }

    /**
     * Calculate fingerprinting severity
     * @param {number} count - Number of fingerprinting attempts
     * @returns {string} Severity level
     */
    static calculateSeverity(count) {
        if (count === 0) return 'NONE';
        if (count < 3) return 'LOW';
        if (count < 10) return 'MEDIUM';
        return 'HIGH';
    }

    /**
     * Get human-readable explanation
     * @param {object} analysis - Analysis results
     * @returns {string} Explanation
     */
    static getExplanation(analysis) {
        if (analysis.total === 0) {
            return 'No fingerprinting detected';
        }

        const techniques = analysis.techniques.join(', ');
        return `Detected ${analysis.total} fingerprinting attempt(s) using: ${techniques}`;
    }
}

export default FingerprintAnalyzer;
