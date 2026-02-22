/**
 * PrivacyLens Extension Analyzer
 * Analyzes browser extensions for security and privacy risks based on permissions.
 */

import { SEVERITY } from '../../utils/riskClassification.js';

const ExtensionAnalyzer = {
    /**
     * Calculate risk score for an extension
     * @param {object} extensionData - Manifest and permission data
     * @returns {object} - { score: number, risks: string[], level: string }
     */
    analyze(extensionData) {
        let score = 0;
        const risks = [];

        // Check host permissions
        if (extensionData.hostPermissions && extensionData.hostPermissions.includes("<all_urls>")) {
            score += 40;
            risks.push("Can read and change data on all websites you visit");
        }

        // Check specific sensitive permissions
        const SENSITIVE = {
            "cookies": "Can read and modify cookies (login sessions)",
            "webRequest": "Can intercept and modify network traffic",
            "debugger": "Can inspect and control page content (DevTools)",
            "clipboardRead": "Can read your copy/paste clipboard history",
            "history": "Can read your entire browsing history",
            "declarativeNetRequest": "Can block or redirect network requests",
            "proxy": "Can route your traffic through another server",
            "management": "Can manage other extensions"
        };

        if (extensionData.permissions) {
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

export default ExtensionAnalyzer;
