/**
 * PrivacyLens Impact Translator
 * Translates technical signals into human-readable insights.
 * 
 * GOAL: Single-sentence, 5th-grade reading level explanations.
 * RULE: 1 idea per sentence. No jargon. Explain impact.
 */

import { SIGNAL_CATEGORIES } from '../engines/TrustScoreEngine.js';

// ============================================================================
// INSIGHT TEMPLATES - Plain language explanations
// ============================================================================
const INSIGHT_TEMPLATES = {
    // FINGERPRINTING
    'CanvasFingerprint': "This site is taking a unique picture of how your computer draws graphics to identify you.",
    'FP_CANVAS': "This site is taking a unique picture of how your computer draws graphics to identify you.",
    'AudioContextFingerprint': "This site is testing your sound hardware to create a unique ID for you.",
    'FP_AUDIO': "This site is testing your sound hardware to create a unique ID for you.",
    'FP_WEBGL': "This site is checking your graphics card details to identify your device.",
    'FP_FONT': "This site is checking which fonts you have installed to identify you.",
    'FP_BATTERY': "This site is using your battery status to help identify you.",
    'FP_SCREEN': "This site is recording your screen size to help identify you.",
    'FP_ENTROPY': "This site is requesting detailed device information to identify you.",
    'DeviceMemory': "This site is checking how much memory your device has.",
    'HardwareConcurrency': "This site is checking your processor details.",

    // TRACKING
    'GoogleAnalytics': "Google is counting your visit and tracking your behavior.",
    'FacebookPixel': "Facebook is tracking you to show you ads later.",
    'ThirdPartyCookie': "Other companies are saving files on your device to follow you across websites.",
    'TRACKING_PIXELS': "Invisible images are being used to track your visit.",
    'LONG_LIVED_COOKIES': "Tracking cookies are set to last over a year.",
    'CROSS_SITE_NO_CONSENT': "This site tracks you across other websites without asking.",
    'PRE_CONSENT_TRACK': "This site started tracking you before you clicked accept.",
    'RETARGETING': "This site will follow you to other websites to show you ads.",
    'LocalStorageAccess': "This site is saving data on your device.",

    // PRIVACY
    'COVERT_FINGERPRINT': "This site is secretly trying to identify your device.",
    'SILENT_PII': "Personal information is being collected without your knowledge.",
    'SESSION_REPLAY_PII': "This site may be recording what you type, including passwords.",
    'CROSS_SITE_LINKING': "Your identity is being connected across multiple websites.",
    'DARK_PATTERN_CONSENT': "The cookie popup is designed to trick you into accepting.",
    'HIDDEN_TRACKERS': "Trackers are hidden or bypass the consent banner.",
    'FIRST_PARTY_ANALYTICS': "This site tracks how you use it.",
    'AFFILIATE_TRACKING': "This site earns money if you buy through their links.",
    'SOCIAL_EMBEDS': "Social media buttons can track you even without clicking them.",
    'HEATMAPS': "Your mouse movements and clicks are being recorded.",

    // SECURITY
    'MISSING_CSP': "This site is missing protection against code injection attacks.",
    'Missing_CSP': "This site is missing protection against code injection attacks.",
    'MISSING_HSTS': "This site doesn't force secure connections.",
    'Missing_HSTS': "This site doesn't force secure connections.",
    'CLICKJACKING': "This site could be embedded in fake pages to trick you into clicking.",
    'MIXED_CONTENT': "Some parts of this page are loaded insecurely.",
    'INSECURE_COOKIES': "Cookies could be stolen because they're not protected properly.",
    'InsecureContent': "This connection is not fully secure.",
    'WEAK_CORS': "This site doesn't properly restrict who can request your data.",

    // MONETIZATION
    'AffiliateLink': "This site earns money if you buy products from their links.",
    'Affiliate_Cookie': "A cookie was set to track your purchases for commission.",
    'Affiliate_Link': "This site uses affiliate links to earn money from your clicks.",
    'Affiliate_Tracking': "Your purchases may be tracked to pay this site a commission.",

    // SESSION REPLAY
    'SESSION_REPLAY': "This site records your entire browsing session.",
    'FullStory': "FullStory is recording your browsing session.",
    'Hotjar': "Hotjar is recording how you use this site.",
    'LogRocket': "LogRocket is recording your browsing session.",
    'Clarity': "Microsoft Clarity is recording how you use this site.",

    // EXTENSION RISKS
    'EXT_OVERPRIVILEGED': "This extension has more permissions than it needs.",
    'EXT_KEYLOG': "This extension may be recording what you type.",
    'EXT_BROAD_HOST': "This extension can access many websites.",
    'EXT_EXFIL': "This extension may be sending your data to outside servers.",

    // BASELINE & GENERIC
    'Generic_Cookie': "This site saves small files on your device.",
    'ThirdParty_Generic': "This site connects to external services.",

    // GENERIC FALLBACKS BY CATEGORY
    'GenericTracking': "This site is using tracking technology.",
    'GenericFingerprinting': "This site is trying to identify your device.",
    'GenericMonetization': "This site contains ads or affiliate links.",
    'GenericSecurity': "This site has a security configuration issue.",
    'GenericPrivacy': "This site has privacy concerns."
};

// ============================================================================
// "WHY THIS MATTERS" EXPLANATIONS
// ============================================================================
const WHY_IT_MATTERS = {
    FINGERPRINTING: [
        "Your device can be recognized even after clearing cookies.",
        "You can be tracked across different websites without consent.",
        "This technique is hard to detect and hard to stop."
    ],
    TRACKING: [
        "Your browsing habits are collected and may be sold.",
        "Ads will follow you across the internet.",
        "Your interests and behavior are being profiled."
    ],
    PRIVACY: [
        "Your personal data could be collected without your knowledge.",
        "Information may be shared with companies you don't know.",
        "You lose control over who sees your data."
    ],
    SECURITY: [
        "Attackers could inject malicious code into this page.",
        "Your connection could be intercepted.",
        "Sensitive information might not be properly protected."
    ],
    MONETIZATION: [
        "Your purchases help fund this website.",
        "This is standard practice, but good to know.",
        "Commission tracking does not affect your privacy significantly."
    ]
};

// ============================================================================
// SCORE SUMMARIES
// ============================================================================
const SCORE_SUMMARIES = {
    EXCELLENT: { min: 90, label: "Excellent", text: "No major risks detected. This site handles your data responsibly." },
    GOOD: { min: 70, label: "Good", text: "Some standard tracking detected. Generally safe to use." },
    CAUTION: { min: 50, label: "Caution", text: "Significant data collection detected. Be careful with personal info." },
    HIGH_RISK: { min: 0, label: "High Risk", text: "Multiple privacy or security concerns found. Proceed carefully." }
};

const ImpactTranslator = {
    /**
     * Get human readable description
     * @param {object} signal - TrustSignal object
     * @returns {string}
     */
    translate(signal) {
        // Try exact match first
        if (INSIGHT_TEMPLATES[signal.type]) {
            return INSIGHT_TEMPLATES[signal.type];
        }

        // Try signal ID
        if (signal.id && INSIGHT_TEMPLATES[signal.id]) {
            return INSIGHT_TEMPLATES[signal.id];
        }

        // Fallback by category
        switch (signal.category) {
            case SIGNAL_CATEGORIES.FINGERPRINTING:
                return INSIGHT_TEMPLATES.GenericFingerprinting;
            case SIGNAL_CATEGORIES.TRACKING:
                return INSIGHT_TEMPLATES.GenericTracking;
            case SIGNAL_CATEGORIES.MONETIZATION:
                return INSIGHT_TEMPLATES.GenericMonetization;
            case SIGNAL_CATEGORIES.SECURITY:
                return INSIGHT_TEMPLATES.GenericSecurity;
            case SIGNAL_CATEGORIES.PRIVACY:
                return INSIGHT_TEMPLATES.GenericPrivacy;
            default:
                return signal.description || "Unknown activity detected.";
        }
    },

    /**
     * Get "Why this matters" bullets
     * @param {string} category 
     * @returns {string[]}
     */
    getWhyItMatters(category) {
        return WHY_IT_MATTERS[category] || WHY_IT_MATTERS.PRIVACY;
    },

    /**
     * Get score label and summary
     * @param {number} score 
     * @returns {object} { label, text }
     */
    getScoreSummary(score) {
        if (score >= SCORE_SUMMARIES.EXCELLENT.min) return SCORE_SUMMARIES.EXCELLENT;
        if (score >= SCORE_SUMMARIES.GOOD.min) return SCORE_SUMMARIES.GOOD;
        if (score >= SCORE_SUMMARIES.CAUTION.min) return SCORE_SUMMARIES.CAUTION;
        return SCORE_SUMMARIES.HIGH_RISK;
    },

    /**
     * Get severity color
     * @param {string} severity 
     * @returns {string} Hex color
     */
    getSeverityColor(severity) {
        switch (severity) {
            case 'CRITICAL': return '#DC2626';
            case 'HIGH': return '#EF4444';
            case 'MEDIUM': return '#F59E0B';
            case 'LOW': return '#6B7280';
            default: return '#6B7280';
        }
    },

    /**
     * Get what user should do (only for scores < 80)
     * @param {number} score 
     * @param {array} topFactors 
     * @returns {string[]|null}
     */
    getRecommendations(score, topFactors = []) {
        if (score >= 80) return null;

        const recommendations = [];

        if (score < 50) {
            recommendations.push("Consider using a privacy-focused browser extension.");
            recommendations.push("Avoid entering sensitive information on this site.");
        }

        if (topFactors.some(f => f.category === 'SECURITY')) {
            recommendations.push("Be cautious with login or payment on this site.");
        }

        if (topFactors.some(f => f.category === 'TRACKING' || f.category === 'FINGERPRINTING')) {
            recommendations.push("Your activity may be tracked across websites.");
        }

        if (recommendations.length === 0) {
            recommendations.push("Review the detected issues before sharing personal data.");
        }

        return recommendations;
    }
};

export default ImpactTranslator;

