/**
 * PrivacyLens Rule Engine
 * Contains definitions and patterns for identifying privacy risks.
 * Purely local logic.
 */

const RuleEngine = {
    // Known Consent Management Platform (CMP) patterns
    CONSENT_FRAMEWORKS: [
        {
            id: "tcf",
            name: "IAB TCF (Transparency & Consent Framework)",
            selector: "#onetrust-banner-sdk, .qc-cmp2-container",
            windowVar: "__tcfapi"
        },
        {
            id: "cookiebot",
            name: "Cookiebot",
            selector: "#CybotCookiebotDialog",
            windowVar: "Cookiebot"
        },
        {
            id: "onetrust",
            name: "OneTrust",
            selector: "#onetrust-consent-sdk",
            windowVar: "OneTrust"
        }
    ],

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

    // Common tracking parameters in URLs (Legacy List)
    TRACKING_PARAMS: [
        "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
        "gclid", "fbclid", "msclkid", "mc_eid", "yclid", "_openstat"
    ],

    // Dangerous permission combinations for extensions
    DANGEROUS_PERMISSIONS: [
        ["<all_urls>", "webRequest"],
        ["<all_urls>", "cookies"],
        ["debugger", "tabs"],
        ["clipboardRead", "<all_urls>"],
        ["declarativeNetRequest", "cookies", "<all_urls>"] // Added malicious pattern
    ],

    // Patterns indicative of malicious or high-risk behavior
    MALICIOUS_PATTERNS: {
        FINGERPRINTING_APIS: ['toDataURL', 'getImageData', 'createOscillator', 'getChannelData', 'getHighEntropyValues'],
        AGGRESSIVE_ADS: ['popunder', 'window.open', 'beforeunload']
    },

    CONSENT_STATUS: {
        UNKNOWN: 'UNKNOWN',
        PENDING: 'PENDING',
        GRANTED: 'GRANTED',
        REJECTED: 'REJECTED',
        NOT_REQUIRED: 'NOT_REQUIRED' // e.g. strictly necessary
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
            /^sid$/,      // Generic Session IDs
            /^c_user$/,   // Facebook
            /^li_at$/     // LinkedIn
        ];
        return trackingPatterns.some(pattern => pattern.test(cookieName));
    },

    /**
     * Checks if a data access method is considered high-risk fingerprinting
     * @param {string} method 
     */
    isFingerprinting(method) {
        return this.MALICIOUS_PATTERNS.FINGERPRINTING_APIS.includes(method);
    }
};

export default RuleEngine;
