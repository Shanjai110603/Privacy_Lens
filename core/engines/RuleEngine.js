/**
 * PrivacyLens Rule Engine
 * Contains definitions and patterns for identifying privacy risks.
 * Purely local logic.
 */

import { SESSION_REPLAY_SERVICES, KNOWN_TRACKER_DOMAINS } from '../../utils/riskClassification.js';

const RuleEngine = {

    // Expanded Affiliate Network Intelligence
    AFFILIATE_NETWORKS: [
        { name: 'Amazon Associates', domains: ['amazon.com', 'amzn.to'], params: ['tag', 'ascsubtag'], cookies: ['amzn-associates'] },
        { name: 'AWIN', domains: ['awin1.com', 'zenid.net'], params: ['awc', 'awin'], cookies: ['awc', '_aw_m_'] },
        { name: 'CJ Affiliate', domains: ['cj.com', 'anrdoezrs.net', 'koyo.jvl', 'dpbolvw.net'], params: ['cjevent', 'pid', 'aid'], cookies: ['cje'] },
        { name: 'Rakuten (LinkShare)', domains: ['rakuten.com', 'linksynergy.com'], params: ['ranMID', 'ranEAID', 'ranSiteID'], cookies: ['ranMID'] },
        { name: 'Impact', domains: ['impactradius.com', 'pjatr.com', 'ojrq.net'], params: ['irclickid'], cookies: ['ir_'] },
        { name: 'ShareASale', domains: ['shareasale.com'], params: ['sscid'], cookies: ['sscid'] },
        { name: 'FlexOffers', domains: ['flexoffers.com'], params: ['foc', 'foid'], cookies: ['foc'] },
        { name: 'Skimlinks', domains: ['skimlinks.com', 'skimresources.com'], params: ['id'], cookies: ['skimlinks'] },
        { name: 'VigLink', domains: ['viglink.com', 'vglnk.com'], params: ['key'], cookies: ['vglnk'] },
        { name: 'Pepperjam', domains: ['pepperjam.com', 'pjn.com'], params: ['clickId'], cookies: ['pj'] },
        { name: 'AvantLink', domains: ['avantlink.com'], params: ['avt'], cookies: ['avt'] },
        { name: 'ClickBank', domains: ['clickbank.net', 'hop.clickbank.net'], params: ['hop'], cookies: ['cb'] },
        { name: 'Tradedoubler', domains: ['tradedoubler.com'], params: ['tduid'], cookies: ['tduid'] },
        { name: 'Webgains', domains: ['webgains.com'], params: ['wgu', 'wgexpiry'], cookies: ['wgu'] },
        { name: 'Partnerize', domains: ['partnerize.com'], params: ['pz'], cookies: ['pz'] },
        { name: 'eBay Partner Network', domains: ['ebay.com', 'rover.ebay.com'], params: ['mkrid', 'campid'], cookies: ['epn'] },
        { name: 'Google Ads', domains: ['google.com', 'googleadservices.com'], params: ['gclid', 'gclsrc'], cookies: ['_gcl_au', '_gcl_aw'] },
        { name: 'Facebook Ads', domains: ['facebook.com'], params: ['fbclid'], cookies: ['_fbp', '_fbc'] },
        { name: 'Microsoft Ads', domains: ['bing.com'], params: ['msclkid'], cookies: ['_uetsid'] },
        { name: 'LinkedIn Ads', domains: ['linkedin.com'], params: ['li_fat_id'], cookies: ['li_fat_id'] }
    ],

    // Common tracking parameters in URLs
    TRACKING_PARAMS: [
        "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
        "gclid", "fbclid", "msclkid", "mc_eid", "yclid", "_openstat",
        "ttclid", "twclid", "li_fat_id", "dclid", "wbraid", "gbraid"
    ],

    // Session Replay Services (imported from riskClassification)
    SESSION_REPLAY_SERVICES,

    // Known Tracker Domains (imported from riskClassification)
    KNOWN_TRACKER_DOMAINS,

    // Patterns indicative of malicious or high-risk behavior
    MALICIOUS_PATTERNS: {
        FINGERPRINTING_APIS: [
            // Canvas
            'toDataURL', 'getImageData',
            // Audio
            'createOscillator', 'getChannelData', 'createDynamicsCompressor',
            // WebGL
            'getParameter', 'getSupportedExtensions', 'getShaderPrecisionFormat',
            // High Entropy
            'getHighEntropyValues',
            // Font
            'measureText',
            // Battery
            'getBattery'
        ],
        AGGRESSIVE_ADS: ['popunder', 'window.open', 'beforeunload'],
        DATA_EXFILTRATION: ['sendBeacon', 'XMLHttpRequest', 'fetch']
    },

    CONSENT_STATUS: {
        UNKNOWN: 'UNKNOWN',
        PENDING: 'PENDING',
        GRANTED: 'GRANTED',
        REJECTED: 'REJECTED',
        NOT_REQUIRED: 'NOT_REQUIRED'
    },

    /**
     * Detects if a URL contains tracking parameters
     * @param {string} url 
     * @returns {boolean}
     */
    hasTrackingParams(url) {
        try {
            const urlObj = new URL(url);
            return this.TRACKING_PARAMS.some(param => urlObj.searchParams.has(param));
        } catch (e) {
            return false;
        }
    },

    /**
     * Identifies likely tracking cookies based on name patterns
     * @param {string} cookieName 
     * @returns {boolean}
     */
    isTrackingCookie(cookieName) {
        const trackingPatterns = [
            /^_ga/,      // Google Analytics
            /^_fbp/,     // Facebook Pixel
            /^_gcl/,     // Google Click ID
            /^__utm/,    // Legacy Google Analytics
            /^uid$/,     // Generic User IDs
            /^sid$/,     // Generic Session IDs
            /^c_user$/,  // Facebook
            /^li_at$/,   // LinkedIn
            /^_tt_/,     // TikTok
            /^_pin_/,    // Pinterest
            /^_clck/,    // Clarity
            /^_hjid/     // Hotjar
        ];
        return trackingPatterns.some(pattern => pattern.test(cookieName));
    },

    /**
     * Checks if a data access method is considered high-risk fingerprinting
     * @param {string} method 
     * @returns {boolean}
     */
    isFingerprinting(method) {
        return this.MALICIOUS_PATTERNS.FINGERPRINTING_APIS.includes(method);
    },

    /**
     * Checks if a domain is a known session replay service
     * @param {string} domain 
     * @returns {object|null} Session replay service info or null
     */
    isSessionReplayService(domain) {
        const normalizedDomain = domain.toLowerCase();
        for (const service of this.SESSION_REPLAY_SERVICES) {
            if (service.domains.some(d => normalizedDomain.includes(d))) {
                return service;
            }
        }
        return null;
    },

    /**
     * Checks if a domain is a known tracker
     * @param {string} domain 
     * @returns {boolean}
     */
    isKnownTracker(domain) {
        const normalizedDomain = domain.toLowerCase();
        return this.KNOWN_TRACKER_DOMAINS.some(tracker =>
            normalizedDomain === tracker || normalizedDomain.endsWith('.' + tracker)
        );
    },

    /**
     * Analyzes cookie lifetime for tracking risk
     * @param {object} cookie - Chrome cookie object
     * @returns {'CRITICAL'|'HIGH'|'MEDIUM'|'LOW'} Risk level based on expiration
     */
    getCookieLifetimeRisk(cookie) {
        if (!cookie.expirationDate) {
            return 'LOW'; // Session cookie
        }

        const lifespan = cookie.expirationDate - (Date.now() / 1000);
        const daysUntilExpiry = lifespan / (60 * 60 * 24);

        if (daysUntilExpiry > 365) return 'HIGH';      // Over 1 year
        if (daysUntilExpiry > 90) return 'MEDIUM';     // Over 90 days
        if (daysUntilExpiry > 7) return 'LOW';         // Over 1 week
        return 'LOW';                                   // Short-lived
    },

    /**
     * Get fingerprinting severity based on API
     * @param {string} method 
     * @returns {'CRITICAL'|'HIGH'|'MEDIUM'|'LOW'}
     */
    getFingerprintingSeverity(method) {
        const criticalAPIs = ['toDataURL', 'getImageData', 'createOscillator', 'getChannelData', 'getBattery'];
        const highAPIs = ['getParameter', 'getSupportedExtensions', 'getHighEntropyValues', 'measureText'];
        const mediumAPIs = ['hardwareConcurrency', 'deviceMemory'];

        if (criticalAPIs.includes(method)) return 'CRITICAL';
        if (highAPIs.includes(method)) return 'HIGH';
        if (mediumAPIs.includes(method)) return 'MEDIUM';
        return 'LOW';
    }
};

export default RuleEngine;

