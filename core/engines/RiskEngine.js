/**
 * PrivacyLens Risk Scoring
 * Calculates risk scores based on observed events and behaviors.
 * Score range: 0 (Safe) to 100 (High Risk)
 */

const RiskScoring = {
    WEIGHTS: {
        MALICIOUS_BEHAVIOR: 50, // Critical
        CONSENT_VIOLATION: 40,  // High
        TRACKING_NETWORK: 10,   // Per tracker domain
        FINGERPRINTING: 20,
        SENSITIVE_DATA: 10,     // e.g. Input/Clipboard
        EXTENSION_RISK: 15,
        PRE_CONSENT_ACTIVITY: 25
    },

    /**
     * Calculate risk score for a specific domain
     * @param {object} analysisData 
     * @returns {object} - { score: number, level: string, warnings: string[] }
     */
    calculateSiteScore(analysisData) {
        let score = 0;
        let warnings = [];

        // 1. Critical Behaviors
        if (analysisData.maliciousActivity > 0) {
            score += 50;
            warnings.push("Malicious behavior detected");
        }

        // 2. Consent Violations (Pre-Consent / Rejected)
        if (analysisData.consentViolations > 0) {
            score += (analysisData.consentViolations * 10) + 20; // Base penalty + per violation
            warnings.push(`${analysisData.consentViolations} data access events without consent`);
        }

        // 3. Network Trackers
        if (analysisData.networkTrackers > 0) {
            score += (analysisData.networkTrackers * 5);
            warnings.push(`${analysisData.networkTrackers} tracking domains detected`);
        }

        // 4. Data Types Accessed
        // We assume analysisData.dataTypes is a Set or array of unique types
        if (analysisData.dataTypesCount > 0) {
            score += (analysisData.dataTypesCount * 3);
            if (analysisData.dataTypesCount >= 3) {
                warnings.push(`Extensive data access (${analysisData.dataTypesCount} types)`);
            }
        }

        // 5. Fingerprinting (Canvas, Audio, WebGL)
        if (analysisData.fingerprintingAttempts > 0) {
            score += (analysisData.fingerprintingAttempts * 10);
            warnings.push("Browser fingerprinting active");
        }

        // Cap at 100
        score = Math.min(score, 100);

        return {
            score,
            level: this.getRiskLevel(score),
            warnings
        };
    },

    /**
     * Calculate risk score for an extension
     * @param {object} extensionData - Manifest and permission data
     * @returns {object} - { score: number, risks: string[] }
     */
    calculateExtensionRisk(extensionData) {
        let score = 0;
        const risks = [];

        // Check host permissions
        if (extensionData.hostPermissions && extensionData.hostPermissions.includes("<all_urls>")) {
            score += 40;
            risks.push("Can read and change data on all websites you visit");
        }

        // Check specific sensitive permissions
        // Check specific sensitive permissions
        const SENSITIVE = {
            "cookies": "Can read and modify cookies (login sessions)",
            "webRequest": "Can intercept and modify network traffic",
            "debugger": "Can inspect and control page content (DevTools)",
            "clipboardRead": "Can read your copy/paste clipboard history",
            "history": "Can read your entire browsing history",
            "declarativeNetRequest": "Can block or redirect network requests"
        };

        extensionData.permissions.forEach(perm => {
            if (SENSITIVE[perm]) {
                score += 15;
                risks.push(SENSITIVE[perm]);
            }
        });

        // Check for specific malicious patterns (heuristic)
        if (extensionData.permissions.includes('declarativeNetRequest') &&
            extensionData.permissions.includes('cookies') &&
            (extensionData.hostPermissions && extensionData.hostPermissions.includes('<all_urls>'))) {
            score += 50;
            risks.push("CRITICAL: Full control over your browsing data & traffic");
        }

        score = Math.min(score, 100);
        return {
            score,
            risks,
            level: this.getRiskLevel(score)
        };
    },

    getRiskLevel(score) {
        if (score === 0) return "SAFE";
        if (score < 30) return "LOW";
        if (score < 70) return "WARNING";
        return "DANGER";
    }
};

export default RiskScoring;
