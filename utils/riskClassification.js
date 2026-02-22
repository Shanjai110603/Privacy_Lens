/**
 * PrivacyLens Risk Classification System v3.0
 * Single Source of Truth for all risk definitions.
 * 
 * CORE FEATURES:
 * 1. Hardened Architecture: Frozen constants, unique ID validation.
 * 2. Compliance: Centralized mapping to GDPR, CCPA, CWS, OWASP.
 * 3. Tagging: Semantic grouping (e.g., Extension Privacy vs Security).
 * 4. Extensibility: Structured tracker lists and evidence-ready schema.
 */

// ============================================================================
// 1. CONFIGURATION & CONSTANTS (FROZEN)
// ============================================================================

export const SEVERITY = Object.freeze({
    CRITICAL: 'CRITICAL',
    HIGH: 'HIGH',
    MEDIUM: 'MEDIUM',
    LOW: 'LOW'
});

export const SEVERITY_WEIGHTS = Object.freeze({
    [SEVERITY.CRITICAL]: 40,
    [SEVERITY.HIGH]: 20,
    [SEVERITY.MEDIUM]: 10,
    [SEVERITY.LOW]: 5
});

export const SEVERITY_ORDER = Object.freeze({
    [SEVERITY.CRITICAL]: 0,
    [SEVERITY.HIGH]: 1,
    [SEVERITY.MEDIUM]: 2,
    [SEVERITY.LOW]: 3
});

export const SCORE_THRESHOLDS = Object.freeze({
    SAFE: 80,
    MEDIUM: 65,
    HIGH: 50
});

export const CATEGORY = Object.freeze({
    SECURITY: 'SECURITY',
    PRIVACY: 'PRIVACY',
    TRACKING: 'TRACKING',
    FINGERPRINTING: 'FINGERPRINTING',
    MONETIZATION: 'MONETIZATION',
    EXTENSION: 'EXTENSION'
});

export const CATEGORY_CAPS = Object.freeze({
    [CATEGORY.SECURITY]: 60,
    [CATEGORY.PRIVACY]: 70,
    [CATEGORY.TRACKING]: 35,
    [CATEGORY.FINGERPRINTING]: 30,
    [CATEGORY.MONETIZATION]: 15,
    [CATEGORY.EXTENSION]: 50
});

export const COMPLIANCE = Object.freeze({
    GDPR: 'GDPR', // General Data Protection Regulation
    CCPA: 'CCPA', // California Consumer Privacy Act
    CWS: 'CWS',   // Chrome Web Store Policy
    OWASP: 'OWASP'// OWASP Top 10
});

// ============================================================================
// 2. UNIFIED RISK REGISTRY
// ============================================================================

/**
 * @typedef {Object} RiskDefinition
 * @property {string} id - Unique Identifier
 * @property {string} name - Display Name
 * @property {string} severity - SEVERITY.*
 * @property {string} category - CATEGORY.*
 * @property {string} description - Human readable string
 * @property {string[]} [tags] - Semantic tags for virtual grouping
 * @property {string[]} [compliance] - COMPLIANCE.* tags
 * @property {string} [confidence] - 'HIGH'|'MEDIUM'|'LOW' (Defaults to HIGH)
 * @property {string} [source] - 'HEADER'|'API'|'HEURISTIC'
 */

const RAW_RISKS = [
    // --- SECURITY (WEBSITE) ---
    { id: 'RCE', name: 'Remote Code Execution', severity: SEVERITY.CRITICAL, category: CATEGORY.SECURITY, description: 'Scripts can execute arbitrary code', compliance: [COMPLIANCE.CWS, COMPLIANCE.OWASP] },
    { id: 'XSS_STORED', name: 'Stored XSS', severity: SEVERITY.CRITICAL, category: CATEGORY.SECURITY, description: 'Malicious scripts stored and executed for all users', compliance: [COMPLIANCE.CWS, COMPLIANCE.OWASP] },
    { id: 'XSS_REFLECTED', name: 'Reflected XSS', severity: SEVERITY.CRITICAL, category: CATEGORY.SECURITY, description: 'User input reflected as executable code', compliance: [COMPLIANCE.OWASP] },
    { id: 'MALWARE_DELIVERY', name: 'Malware Delivery', severity: SEVERITY.CRITICAL, category: CATEGORY.SECURITY, description: 'Active malware distribution detected', compliance: [COMPLIANCE.CWS] },
    { id: 'CREDENTIAL_HARVEST', name: 'Credential Harvesting', severity: SEVERITY.CRITICAL, category: CATEGORY.SECURITY, description: 'Phishing page collecting login info', compliance: [COMPLIANCE.CWS] },
    { id: 'SESSION_HIJACK', name: 'Session Hijacking', severity: SEVERITY.CRITICAL, category: CATEGORY.SECURITY, description: 'Insecure cookies allow session theft', compliance: [COMPLIANCE.OWASP] },
    { id: 'MITM_VULN', name: 'Man-in-the-Middle Risk', severity: SEVERITY.CRITICAL, category: CATEGORY.SECURITY, description: 'Sensitive data sent over insecure connection', compliance: [COMPLIANCE.GDPR] },
    { id: 'CRYPTOJACKING', name: 'Cryptojacking', severity: SEVERITY.CRITICAL, category: CATEGORY.SECURITY, description: 'Mining cryptocurrency using your device', compliance: [COMPLIANCE.CWS] },
    { id: 'SUPPLY_CHAIN', name: 'Supply Chain Attack', severity: SEVERITY.CRITICAL, category: CATEGORY.SECURITY, description: 'Compromised third-party scripts detected' },
    { id: 'DATA_EXFIL', name: 'Data Exfiltration', severity: SEVERITY.CRITICAL, category: CATEGORY.SECURITY, description: 'Hidden network calls sending data externally', compliance: [COMPLIANCE.GDPR] },

    { id: 'MISSING_CSP', name: 'Missing Content Security Policy', severity: SEVERITY.CRITICAL, category: CATEGORY.SECURITY, description: 'No protection against code injection attacks', source: 'HEADER', compliance: [COMPLIANCE.OWASP] },
    { id: 'MISSING_HSTS', name: 'Missing HSTS', severity: SEVERITY.HIGH, category: CATEGORY.SECURITY, description: 'Does not enforce secure connections', source: 'HEADER', compliance: [COMPLIANCE.OWASP] },
    { id: 'OPEN_REDIRECT', name: 'Open Redirect', severity: SEVERITY.HIGH, category: CATEGORY.SECURITY, description: 'Can redirect users to malicious sites', compliance: [COMPLIANCE.OWASP] },
    { id: 'CSRF_VULN', name: 'CSRF Vulnerability', severity: SEVERITY.HIGH, category: CATEGORY.SECURITY, description: 'Actions can be triggered without consent', compliance: [COMPLIANCE.OWASP] },
    { id: 'EXPOSED_SECRETS', name: 'Exposed API Keys', severity: SEVERITY.HIGH, category: CATEGORY.SECURITY, description: 'Sensitive credentials visible in code', compliance: [COMPLIANCE.OWASP] },
    { id: 'WEAK_CORS', name: 'Weak CORS Policy', severity: SEVERITY.HIGH, category: CATEGORY.SECURITY, description: 'Cross-origin requests not properly restricted', compliance: [COMPLIANCE.OWASP] },
    { id: 'CLICKJACKING', name: 'Clickjacking Risk', severity: SEVERITY.HIGH, category: CATEGORY.SECURITY, description: 'No X-Frame-Options protection', compliance: [COMPLIANCE.OWASP] },
    { id: 'INSECURE_SCRIPTS', name: 'Insecure Third-Party Scripts', severity: SEVERITY.HIGH, category: CATEGORY.SECURITY, description: 'External scripts loaded without integrity checks' },

    { id: 'MIXED_CONTENT', name: 'Mixed Content', severity: SEVERITY.MEDIUM, category: CATEGORY.SECURITY, description: 'HTTP resources loaded on HTTPS page' },
    { id: 'OUTDATED_LIBS', name: 'Outdated Libraries', severity: SEVERITY.MEDIUM, category: CATEGORY.SECURITY, description: 'JavaScript libraries with known vulnerabilities', compliance: [COMPLIANCE.OWASP] },
    { id: 'WEAK_PASSWORDS', name: 'Weak Password Policy', severity: SEVERITY.MEDIUM, category: CATEGORY.SECURITY, description: 'Accepts easily guessable passwords' },
    { id: 'NO_RATE_LIMIT', name: 'No Rate Limiting', severity: SEVERITY.MEDIUM, category: CATEGORY.SECURITY, description: 'Susceptible to brute force attacks' },
    { id: 'INSECURE_COOKIES', name: 'Insecure Cookies', severity: SEVERITY.MEDIUM, category: CATEGORY.SECURITY, description: 'Cookies missing Secure or SameSite flags', compliance: [COMPLIANCE.OWASP] },
    { id: 'STACK_TRACES', name: 'Exposed Stack Traces', severity: SEVERITY.MEDIUM, category: CATEGORY.SECURITY, description: 'Error details visible to users' },

    { id: 'MISSING_REFERRER', name: 'Missing Referrer-Policy', severity: SEVERITY.LOW, category: CATEGORY.SECURITY, description: 'No control over referrer information' },
    { id: 'MISSING_XCTO', name: 'Missing X-Content-Type-Options', severity: SEVERITY.LOW, category: CATEGORY.SECURITY, description: 'MIME type sniffing not prevented' },
    { id: 'MISSING_PERMISSIONS', name: 'Missing Permissions-Policy', severity: SEVERITY.LOW, category: CATEGORY.SECURITY, description: 'Browser features not restricted' },
    { id: 'WEAK_TLS', name: 'Weak TLS Configuration', severity: SEVERITY.LOW, category: CATEGORY.SECURITY, description: 'Outdated encryption protocols supported' },
    { id: 'LONG_COOKIES', name: 'Long-Lived Cookies', severity: SEVERITY.LOW, category: CATEGORY.SECURITY, description: 'Cookies persist longer than necessary' },

    // --- EXTENSION RISKS (ALL CATEGORY: EXTENSION) ---
    // Tags distinguish functional "Privacy" vs "Security" risks for UI
    { id: 'EXT_RCE', name: 'Remote Code Execution', severity: SEVERITY.CRITICAL, category: CATEGORY.EXTENSION, description: 'Executes code from external sources', tags: ['SECURITY'], compliance: [COMPLIANCE.CWS] },
    { id: 'EXT_KEYLOG', name: 'Keylogging Behavior', severity: SEVERITY.CRITICAL, category: CATEGORY.EXTENSION, description: 'Records keyboard input', tags: ['SECURITY', 'PRIVACY'], compliance: [COMPLIANCE.CWS] },
    { id: 'EXT_EXFIL', name: 'Data Exfiltration', severity: SEVERITY.CRITICAL, category: CATEGORY.EXTENSION, description: 'Sends browsing data externally', tags: ['SECURITY', 'PRIVACY'], compliance: [COMPLIANCE.CWS] },
    { id: 'EXT_PERM_ABUSE', name: 'Permission Abuse', severity: SEVERITY.CRITICAL, category: CATEGORY.EXTENSION, description: 'Uses permissions beyond stated purpose', tags: ['SECURITY'], compliance: [COMPLIANCE.CWS] },
    { id: 'EXT_C2', name: 'Command & Control', severity: SEVERITY.CRITICAL, category: CATEGORY.EXTENSION, description: 'Communicates with remote control server', tags: ['SECURITY'], compliance: [COMPLIANCE.CWS] },
    { id: 'EXT_OBFUSCATED', name: 'Obfuscated Malicious Code', severity: SEVERITY.CRITICAL, category: CATEGORY.EXTENSION, description: 'Hidden malicious functionality', tags: ['SECURITY'], compliance: [COMPLIANCE.CWS] },
    { id: 'EXT_TAKEOVER', name: 'Browser Takeover', severity: SEVERITY.CRITICAL, category: CATEGORY.EXTENSION, description: 'Modifies browser settings without consent', tags: ['SECURITY'], compliance: [COMPLIANCE.CWS] },

    { id: 'EXT_READ_PASSWORDS', name: 'Reading Passwords', severity: SEVERITY.CRITICAL, category: CATEGORY.EXTENSION, description: 'Can access your passwords', tags: ['SECURITY', 'PRIVACY'], compliance: [COMPLIANCE.CWS] },
    { id: 'EXT_CLIPBOARD', name: 'Clipboard Access', severity: SEVERITY.CRITICAL, category: CATEGORY.EXTENSION, description: 'Can read your copy/paste content', tags: ['PRIVACY'] },
    { id: 'EXT_HISTORY_SILENT', name: 'Silent History Collection', severity: SEVERITY.CRITICAL, category: CATEGORY.EXTENSION, description: 'Collecting browsing history secretly', tags: ['PRIVACY'] },
    { id: 'EXT_PAGE_CONTENT', name: 'Page Content Transmission', severity: SEVERITY.CRITICAL, category: CATEGORY.EXTENSION, description: 'Sending page content externally', tags: ['PRIVACY'] },
    { id: 'EXT_PERSISTENT_ID', name: 'Persistent User ID', severity: SEVERITY.CRITICAL, category: CATEGORY.EXTENSION, description: 'Tracking you across browser profiles', tags: ['PRIVACY', 'TRACKING'] },
    { id: 'EXT_NO_DISABLE', name: 'No Data Collection Disable', severity: SEVERITY.CRITICAL, category: CATEGORY.EXTENSION, description: 'Cannot disable data collection', tags: ['PRIVACY'] },

    { id: 'EXT_OVERPRIVILEGED', name: 'Over-Privileged', severity: SEVERITY.HIGH, category: CATEGORY.EXTENSION, description: 'Requests more permissions than needed', tags: ['SECURITY'] },
    { id: 'EXT_INLINE_SCRIPTS', name: 'Inline Scripts', severity: SEVERITY.HIGH, category: CATEGORY.EXTENSION, description: 'Uses inline scripts in extension pages', tags: ['SECURITY'] },
    { id: 'EXT_MSG_UNVALIDATED', name: 'Unvalidated Messages', severity: SEVERITY.HIGH, category: CATEGORY.EXTENSION, description: 'Message passing without validation', tags: ['SECURITY'] },
    { id: 'EXT_CROSS_ORIGIN', name: 'Unrestricted Cross-Origin', severity: SEVERITY.HIGH, category: CATEGORY.EXTENSION, description: 'Makes requests to any domain', tags: ['SECURITY'] },
    { id: 'EXT_NO_JUSTIFICATION', name: 'No Permission Justification', severity: SEVERITY.HIGH, category: CATEGORY.EXTENSION, description: 'Permissions not explained to users', tags: ['SECURITY'] },

    { id: 'EXT_EXCESSIVE_TELEM', name: 'Excessive Telemetry', severity: SEVERITY.HIGH, category: CATEGORY.EXTENSION, description: 'Collecting too much usage data', tags: ['PRIVACY'] },
    { id: 'EXT_DATA_SHARE_ADS', name: 'Sharing with Advertisers', severity: SEVERITY.HIGH, category: CATEGORY.EXTENSION, description: 'Sending data to ad networks', tags: ['PRIVACY', 'TRACKING'] },
    { id: 'EXT_VAGUE_POLICY', name: 'Vague Privacy Policy', severity: SEVERITY.HIGH, category: CATEGORY.EXTENSION, description: 'Unclear about data collection', tags: ['PRIVACY'] },
    { id: 'EXT_URL_COLLECTION', name: 'URL Collection', severity: SEVERITY.HIGH, category: CATEGORY.EXTENSION, description: 'Collecting URLs and tab metadata', tags: ['PRIVACY', 'TRACKING'] },
    { id: 'EXT_AUTO_SYNC', name: 'Automatic Data Sync', severity: SEVERITY.HIGH, category: CATEGORY.EXTENSION, description: 'Syncing data without consent', tags: ['PRIVACY'] },

    // Virtual views handle others (Medium/Low) via dynamic filtering below...

    // --- PRIVACY (WEBSITE) ---
    { id: 'COVERT_FINGERPRINT', name: 'Covert Fingerprinting', severity: SEVERITY.CRITICAL, category: CATEGORY.PRIVACY, description: 'Secretly identifying your device', compliance: [COMPLIANCE.GDPR, COMPLIANCE.CCPA] },
    { id: 'SILENT_PII', name: 'Silent PII Collection', severity: SEVERITY.CRITICAL, category: CATEGORY.PRIVACY, description: 'Collecting personal info without consent', compliance: [COMPLIANCE.GDPR, COMPLIANCE.CCPA] },
    { id: 'SESSION_REPLAY_PII', name: 'Session Replay (PII)', severity: SEVERITY.CRITICAL, category: CATEGORY.PRIVACY, description: 'Recording passwords and form inputs', compliance: [COMPLIANCE.GDPR] },
    { id: 'CROSS_SITE_LINKING', name: 'Cross-Site Identity Linking', severity: SEVERITY.CRITICAL, category: CATEGORY.PRIVACY, description: 'Connecting your identity across websites', compliance: [COMPLIANCE.GDPR] },
    { id: 'DARK_PATTERN_CONSENT', name: 'Dark Pattern Consent', severity: SEVERITY.CRITICAL, category: CATEGORY.PRIVACY, description: 'Tricking you into accepting tracking', compliance: [COMPLIANCE.GDPR] },
    { id: 'HIDDEN_TRACKERS', name: 'Hidden Trackers', severity: SEVERITY.CRITICAL, category: CATEGORY.PRIVACY, description: 'Trackers bypassing consent banners', compliance: [COMPLIANCE.GDPR] },
    { id: 'DATA_SELLING', name: 'Data Selling', severity: SEVERITY.CRITICAL, category: CATEGORY.PRIVACY, description: 'Selling user data without opt-out', compliance: [COMPLIANCE.CCPA] },

    { id: 'THIRD_PARTY_TRACK_NO_CONSENT', name: 'Third-Party Tracking', severity: SEVERITY.HIGH, category: CATEGORY.PRIVACY, description: 'Tracking without clear consent', compliance: [COMPLIANCE.GDPR] },
    { id: 'CROSS_SITE_COOKIES', name: 'Cross-Site Tracking Cookies', severity: SEVERITY.HIGH, category: CATEGORY.PRIVACY, description: 'Cookies that follow you across sites' },
    { id: 'FULL_URL_ANALYTICS', name: 'Full URL Analytics', severity: SEVERITY.HIGH, category: CATEGORY.PRIVACY, description: 'Collecting complete browsing URLs' },
    { id: 'PERSISTENT_ID', name: 'Persistent Identifiers', severity: SEVERITY.HIGH, category: CATEGORY.PRIVACY, description: 'Long-lived tracking cookies' },
    { id: 'MULTI_PARTNER_SHARE', name: 'Multi-Partner Data Sharing', severity: SEVERITY.HIGH, category: CATEGORY.PRIVACY, description: 'Sharing data with unknown partners' },
    { id: 'MISLEADING_CONSENT', name: 'Misleading Consent Banner', severity: SEVERITY.HIGH, category: CATEGORY.PRIVACY, description: 'Consent UI designed to confuse' },
    { id: 'LOCATION_TRACKING', name: 'Location Tracking', severity: SEVERITY.HIGH, category: CATEGORY.PRIVACY, description: 'Tracking location without clear purpose', compliance: [COMPLIANCE.GDPR] },

    { id: 'FIRST_PARTY_ANALYTICS', name: 'First-Party Analytics', severity: SEVERITY.MEDIUM, category: CATEGORY.PRIVACY, description: 'Site tracks your behavior' },
    { id: 'AFFILIATE_TRACKING', name: 'Affiliate Tracking', severity: SEVERITY.MEDIUM, category: CATEGORY.PRIVACY, description: 'Tracking for commission purposes' },
    { id: 'SOCIAL_EMBEDS', name: 'Social Media Embeds', severity: SEVERITY.MEDIUM, category: CATEGORY.PRIVACY, description: 'Facebook, Twitter pixels tracking' },
    { id: 'HEATMAPS', name: 'Heatmap Tracking', severity: SEVERITY.MEDIUM, category: CATEGORY.PRIVACY, description: 'Recording mouse movements' },
    { id: 'AB_TESTING', name: 'A/B Testing', severity: SEVERITY.MEDIUM, category: CATEGORY.PRIVACY, description: 'Testing different page versions on you' },
    { id: 'IP_LOGGING', name: 'IP Address Logging', severity: SEVERITY.MEDIUM, category: CATEGORY.PRIVACY, description: 'Recording your IP address' },
    { id: 'DEVICE_METADATA', name: 'Device Metadata Collection', severity: SEVERITY.MEDIUM, category: CATEGORY.PRIVACY, description: 'Collecting device information' },

    { id: 'BASIC_COOKIE_BANNER', name: 'Basic Cookie Banner', severity: SEVERITY.LOW, category: CATEGORY.PRIVACY, description: 'Cookie notice without customization' },
    { id: 'ANON_FIRST_PARTY', name: 'Anonymous First-Party Cookies', severity: SEVERITY.LOW, category: CATEGORY.PRIVACY, description: 'Non-identifying cookies' },
    { id: 'SESSION_ONLY_COOKIES', name: 'Session Cookies', severity: SEVERITY.LOW, category: CATEGORY.PRIVACY, description: 'Short-lived cookies' },
    { id: 'HARD_PRIVACY_POLICY', name: 'Complex Privacy Policy', severity: SEVERITY.LOW, category: CATEGORY.PRIVACY, description: 'Privacy policy hard to understand' },
    { id: 'REGION_DETECT', name: 'Region Detection', severity: SEVERITY.LOW, category: CATEGORY.PRIVACY, description: 'Detecting your language or region' },

    // --- TRACKING RISKS (WEBSITE) ---
    { id: 'CROSS_SITE_NO_CONSENT', name: 'Cross-Site Tracking (No Consent)', severity: SEVERITY.HIGH, category: CATEGORY.TRACKING, description: 'Tracking across sites without permission', compliance: [COMPLIANCE.GDPR] },
    { id: 'FINGERPRINT_TRACKING', name: 'Fingerprint-Based Tracking', severity: SEVERITY.HIGH, category: CATEGORY.TRACKING, description: 'Using device fingerprint to follow you', compliance: [COMPLIANCE.GDPR] },
    { id: 'EVERCOOKIE', name: 'Evercookies', severity: SEVERITY.HIGH, category: CATEGORY.TRACKING, description: 'Zombie cookies that respawn after deletion' },
    { id: 'RESPAWN_ID', name: 'Respawning Identifiers', severity: SEVERITY.HIGH, category: CATEGORY.TRACKING, description: 'Re-creating deleted tracking IDs' },
    { id: 'INCOGNITO_TRACK', name: 'Incognito Tracking', severity: SEVERITY.HIGH, category: CATEGORY.TRACKING, description: 'Tracking even in private browsing' },
    { id: 'HIDDEN_INJECT', name: 'Hidden Script Injection', severity: SEVERITY.HIGH, category: CATEGORY.TRACKING, description: 'Dynamically injecting trackers' },
    { id: 'ID_SYNC', name: 'Identity Sync', severity: SEVERITY.HIGH, category: CATEGORY.TRACKING, description: 'Syncing your ID across domains' },
    { id: 'CONSENT_BYPASS', name: 'Consent Bypass', severity: SEVERITY.HIGH, category: CATEGORY.TRACKING, description: 'Tracking before consent given', compliance: [COMPLIANCE.GDPR] },

    { id: 'THIRD_PARTY_AD_COOKIES', name: 'Third-Party Ad Cookies', severity: SEVERITY.HIGH, category: CATEGORY.TRACKING, description: 'Advertising cookies tracking you' },
    { id: 'TRACKING_PIXELS', name: 'Tracking Pixels', severity: SEVERITY.HIGH, category: CATEGORY.TRACKING, description: 'Facebook, Google invisible trackers' },
    { id: 'RETARGETING', name: 'Retargeting Scripts', severity: SEVERITY.HIGH, category: CATEGORY.TRACKING, description: 'Following you to show ads later' },

    // --- FINGERPRINTING TECHNIQUES ---
    { id: 'FP_CANVAS', name: 'Canvas Fingerprinting', api: 'toDataURL', severity: SEVERITY.HIGH, category: CATEGORY.FINGERPRINTING, description: 'Creating unique image of your graphics', source: 'API' },
    { id: 'FP_WEBGL', name: 'WebGL Fingerprinting', api: 'getParameter', severity: SEVERITY.HIGH, category: CATEGORY.FINGERPRINTING, description: 'Identifying your graphics hardware', source: 'API' },
    { id: 'FP_AUDIO', name: 'AudioContext Fingerprinting', api: 'createOscillator', severity: SEVERITY.HIGH, category: CATEGORY.FINGERPRINTING, description: 'Testing audio hardware uniqueness', source: 'API' },
    { id: 'FP_FONT', name: 'Font Fingerprinting', api: 'measureText', severity: SEVERITY.HIGH, category: CATEGORY.FINGERPRINTING, description: 'Detecting installed fonts', source: 'API' },
    { id: 'FP_BATTERY', name: 'Battery Fingerprinting', api: 'getBattery', severity: SEVERITY.HIGH, category: CATEGORY.FINGERPRINTING, description: 'Using battery status to identify', source: 'API' },

    { id: 'FP_SCREEN', name: 'Screen Fingerprinting', api: 'screen', severity: SEVERITY.HIGH, category: CATEGORY.FINGERPRINTING, description: 'Recording screen dimensions', source: 'API' },
    { id: 'FP_TIMEZONE', name: 'Timezone Fingerprinting', api: 'getTimezoneOffset', severity: SEVERITY.HIGH, category: CATEGORY.FINGERPRINTING, description: 'Using timezone for identification', source: 'API' },
    { id: 'FP_PLUGINS', name: 'Plugin Fingerprinting', api: 'navigator.plugins', severity: SEVERITY.HIGH, category: CATEGORY.FINGERPRINTING, description: 'Listing browser plugins', source: 'API' },
    { id: 'FP_ENTROPY', name: 'High Entropy Values', api: 'getHighEntropyValues', severity: SEVERITY.HIGH, category: CATEGORY.FINGERPRINTING, description: 'Requesting detailed device info', source: 'API' },

    { id: 'FP_HARDWARE', name: 'Hardware Concurrency', api: 'hardwareConcurrency', severity: SEVERITY.MEDIUM, category: CATEGORY.FINGERPRINTING, description: 'Counting processor cores', source: 'API' },
    { id: 'FP_MEMORY', name: 'Device Memory', api: 'deviceMemory', severity: SEVERITY.MEDIUM, category: CATEGORY.FINGERPRINTING, description: 'Checking RAM size', source: 'API' },
    { id: 'FP_LANGUAGE', name: 'Language Detection', api: 'navigator.language', severity: SEVERITY.MEDIUM, category: CATEGORY.FINGERPRINTING, description: 'Reading language settings', source: 'API' }
];

/**
 * STRUCTURED TRACKER REGISTRY (Extensible)
 */
const TRACKER_REGISTRY = [
    { domain: 'doubleclick.net', purpose: 'Ad Network' },
    { domain: 'googlesyndication.com', purpose: 'Ad Network' },
    { domain: 'googleadservices.com', purpose: 'Ad Network' },
    { domain: 'facebook.net', purpose: 'Social Tracking' },
    { domain: 'fbcdn.net', purpose: 'Social Tracking' },
    { domain: 'connect.facebook.net', purpose: 'Social Tracking' },
    { domain: 'ads.twitter.com', purpose: 'Ad Network' },
    { domain: 'ads.linkedin.com', purpose: 'Ad Network' },
    { domain: 'google-analytics.com', purpose: 'Analytics' },
    { domain: 'analytics.google.com', purpose: 'Analytics' },
    { domain: 'criteo.com', purpose: 'Retargeting' },
    { domain: 'taboola.com', purpose: 'Native Ads' },
    { domain: 'outbrain.com', purpose: 'Native Ads' },
    { domain: 'bluekai.com', purpose: 'Data Broker' },
    { domain: 'demdex.net', purpose: 'Data Management Platform' },
    { domain: 'krxd.net', purpose: 'Data Management Platform' },
    { domain: 'adsrvr.org', purpose: 'Ad Tech' },
    { domain: 'adnxs.com', purpose: 'Ad Exchange' },
    { domain: 'pubmatic.com', purpose: 'SSP' }
];

// ============================================================================
// 3. INITIALIZATION & VALIDATION
// ============================================================================

const RISK_MAP = new Map();
const OBSERVED_IDS = new Set();

RAW_RISKS.forEach(risk => {
    // Validation (Dev Mode)
    if (OBSERVED_IDS.has(risk.id)) {
        console.error(`[Classification Error] Duplicate Risk ID detected: ${risk.id}`);
    }
    OBSERVED_IDS.add(risk.id);

    // Normalization
    if (!risk.confidence) risk.confidence = 'HIGH';
    if (!risk.tags) risk.tags = [];
    if (!risk.compliance) risk.compliance = [];

    // Freeze individual risk object
    RISK_MAP.set(risk.id, Object.freeze(risk));
});

// Protect Registry
const RISK_REGISTRY = RISK_MAP; // Map itself is mutable but we won't export mutators needed? API is read only. But consumers can't .set on default export.

// ============================================================================
// 4. EXPORT COMPATIBILITY LAYERS (Virtual Views)
// ============================================================================

const getRisks = (cat, sev) => Array.from(RISK_REGISTRY.values()).filter(r => r.category === cat && r.severity === sev);
const getExtensionRisksByTag = (tag, sev) => Array.from(RISK_REGISTRY.values())
    .filter(r => r.category === CATEGORY.EXTENSION && r.severity === sev && r.tags.includes(tag));

// Standard Website Views
export const SECURITY_RISKS_WEBSITE = {
    CRITICAL: getRisks(CATEGORY.SECURITY, SEVERITY.CRITICAL),
    HIGH: getRisks(CATEGORY.SECURITY, SEVERITY.HIGH),
    MEDIUM: getRisks(CATEGORY.SECURITY, SEVERITY.MEDIUM),
    LOW: getRisks(CATEGORY.SECURITY, SEVERITY.LOW)
};

export const PRIVACY_RISKS_WEBSITE = {
    CRITICAL: getRisks(CATEGORY.PRIVACY, SEVERITY.CRITICAL),
    HIGH: getRisks(CATEGORY.PRIVACY, SEVERITY.HIGH),
    MEDIUM: getRisks(CATEGORY.PRIVACY, SEVERITY.MEDIUM),
    LOW: getRisks(CATEGORY.PRIVACY, SEVERITY.LOW)
};

export const TRACKING_RISKS_WEBSITE = {
    CRITICAL: getRisks(CATEGORY.TRACKING, SEVERITY.CRITICAL),
    HIGH: getRisks(CATEGORY.TRACKING, SEVERITY.HIGH),
    MEDIUM: getRisks(CATEGORY.TRACKING, SEVERITY.MEDIUM),
    LOW: getRisks(CATEGORY.TRACKING, SEVERITY.LOW)
};

// Extension Virtual Views (Mapped by Tags)
export const SECURITY_RISKS_EXTENSION = {
    CRITICAL: getExtensionRisksByTag('SECURITY', SEVERITY.CRITICAL),
    HIGH: getExtensionRisksByTag('SECURITY', SEVERITY.HIGH),
    MEDIUM: getExtensionRisksByTag('SECURITY', SEVERITY.MEDIUM),
    LOW: getExtensionRisksByTag('SECURITY', SEVERITY.LOW)
};

export const PRIVACY_RISKS_EXTENSION = {
    CRITICAL: getExtensionRisksByTag('PRIVACY', SEVERITY.CRITICAL),
    HIGH: getExtensionRisksByTag('PRIVACY', SEVERITY.HIGH),
    MEDIUM: getExtensionRisksByTag('PRIVACY', SEVERITY.MEDIUM),
    LOW: getExtensionRisksByTag('PRIVACY', SEVERITY.LOW)
};

// Other Views
export const FINGERPRINTING_TECHNIQUES = {
    CRITICAL: getRisks(CATEGORY.FINGERPRINTING, SEVERITY.CRITICAL),
    HIGH: getRisks(CATEGORY.FINGERPRINTING, SEVERITY.HIGH),
    MEDIUM: getRisks(CATEGORY.FINGERPRINTING, SEVERITY.MEDIUM),
    LOW: getRisks(CATEGORY.FINGERPRINTING, SEVERITY.LOW)
};

// ============================================================================
// 5. EXTERNAL DATA EXPORTS
// ============================================================================

export const SESSION_REPLAY_SERVICES = [
    { name: 'FullStory', domains: ['fullstory.com', 'fs.com'], scripts: ['fullstory'] },
    { name: 'Hotjar', domains: ['hotjar.com'], scripts: ['hotjar'] },
    { name: 'LogRocket', domains: ['logrocket.com', 'lr-ingest.io'], scripts: ['logrocket'] },
    { name: 'Mouseflow', domains: ['mouseflow.com'], scripts: ['mouseflow'] },
    { name: 'Smartlook', domains: ['smartlook.com'], scripts: ['smartlook'] },
    { name: 'Clarity', domains: ['clarity.ms'], scripts: ['clarity'] },
    { name: 'Heap', domains: ['heap.io', 'heapanalytics.com'], scripts: ['heap'] }
];

// Compatibility Export: Array of strings
export const KNOWN_TRACKER_DOMAINS = TRACKER_REGISTRY.map(t => t.domain);

// ============================================================================
// 6. UTILITIES
// ============================================================================

export function getRiskById(riskId) {
    return RISK_REGISTRY.get(riskId);
}

export function getSeverityForRisk(riskId) {
    return RISK_REGISTRY.get(riskId)?.severity || null;
}

export function isCriticalRisk(riskId) {
    return getSeverityForRisk(riskId) === SEVERITY.CRITICAL;
}

export function getRisksByTag(tag) {
    return Array.from(RISK_REGISTRY.values()).filter(r => r.tags.includes(tag));
}

export default {
    SEVERITY,
    SEVERITY_WEIGHTS,
    SEVERITY_ORDER,
    SCORE_THRESHOLDS,
    CATEGORY,
    CATEGORY_CAPS,
    COMPLIANCE,
    SECURITY_RISKS_WEBSITE,
    SECURITY_RISKS_EXTENSION,
    PRIVACY_RISKS_WEBSITE,
    PRIVACY_RISKS_EXTENSION,
    TRACKING_RISKS_WEBSITE,
    // TRACKING_RISKS_EXTENSION, // Deprecated/Empty in V2, removed in V3 as we use Tag views
    FINGERPRINTING_TECHNIQUES,
    SESSION_REPLAY_SERVICES,
    KNOWN_TRACKER_DOMAINS,
    getRiskById,
    getSeverityForRisk,
    isCriticalRisk,
    getRisksByTag
};
