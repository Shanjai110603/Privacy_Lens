/**
 * PrivacyLens Constants
 * Centralized configuration and magic numbers
 */

export const STORAGE = {
    // Maximum entries per log array before pruning
    MAX_LOG_ENTRIES: 1000,

    // Storage quota threshold (4.5MB) before triggering cleanup
    QUOTA_THRESHOLD_BYTES: 4718592,

    // Number of oldest log keys to remove during pruning
    PRUNE_COUNT: 10,

    // Default TTL for stored items (30 days in milliseconds)
    DEFAULT_TTL_MS: 30 * 24 * 60 * 60 * 1000,

    // TTL for consent status cache (1 day)
    CONSENT_TTL_MS: 24 * 60 * 60 * 1000
};

export const TIMING = {
    // Debounce delay for DOM mutation observers
    DEBOUNCE_DOM_MS: 500,

    // Debounce delay for affiliate link scanning
    DEBOUNCE_SCAN_MS: 1000,

    // Polling interval for consent framework detection
    CONSENT_POLL_MS: 2000,

    // Popup render timeout
    POPUP_TIMEOUT_MS: 5000
};

export const UI = {
    // Maximum cookies to render initially
    INITIAL_COOKIE_LIMIT: 100,

    // Maximum timeline events to show in popup
    POPUP_EVENT_LIMIT: 10,

    // Cookie value truncation length
    COOKIE_VALUE_MAX_LENGTH: 30,

    // Maximum extension name length before truncation
    EXTENSION_NAME_MAX_LENGTH: 50
};

export const VALIDATION = {
    // Maximum cookie name length
    MAX_COOKIE_NAME_LENGTH: 256,

    // Maximum URL length
    MAX_URL_LENGTH: 2048,

    // Allowed cookie name characters
    COOKIE_NAME_PATTERN: /^[a-zA-Z0-9_-]+$/
};

export const RISK_THRESHOLDS = {
    SAFE: 0,
    LOW: 30,
    WARNING: 70,
    DANGER: 100
};

export const BADGE_COLORS = {
    SAFE: '#10b981',
    WARNING: '#f59e0b',
    DANGER: '#dc2626'
};

export default {
    STORAGE,
    TIMING,
    UI,
    VALIDATION,
    RISK_THRESHOLDS,
    BADGE_COLORS
};
