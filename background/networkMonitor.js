import RuleEngine from '../core/engines/RuleEngine.js';
import EventBus from '../services/EventBus.js';
import { SIGNAL_CATEGORIES } from '../core/engines/TrustScoreEngine.js';
import { normalizeDomain } from '../utils/helpers.js';

const NetworkMonitor = {
    init() {
        chrome.webRequest.onBeforeRequest.addListener(
            this.handleRequest.bind(this),
            { urls: ["<all_urls>"] }
        );

        chrome.webRequest.onHeadersReceived.addListener(
            this.handleHeaders.bind(this),
            { urls: ["<all_urls>"] },
            ["responseHeaders"]
        );

        console.log("Network Monitor Initialized");
    },

    async handleHeaders(details) {
        // Only main frame (type 'main_frame') matters for page-level security headers
        if (details.type !== 'main_frame') return;

        const headers = details.responseHeaders || [];
        const hasCSP = headers.some(h => h.name.toLowerCase() === 'content-security-policy');
        const hasHSTS = headers.some(h => h.name.toLowerCase() === 'strict-transport-security');

        const rawDomain = new URL(details.url).hostname;
        const domain = normalizeDomain(rawDomain);

        // Emit Security Signals with correct severity
        if (!hasCSP) {
            this.emitSecuritySignal(domain, 'Missing_CSP', 'Missing Content Security Policy (CSP)', 'CRITICAL');
        }
        if (!hasHSTS && details.url.startsWith('https')) {
            this.emitSecuritySignal(domain, 'Missing_HSTS', 'Missing Strict-Transport-Security (HSTS)', 'HIGH');
        }
    },

    emitSecuritySignal(domain, type, description, severity = 'LOW') {
        const signal = {
            type: type,
            category: SIGNAL_CATEGORIES.SECURITY,
            severity: severity,
            description: description,
            scope: 'DOMAIN'
        };
        EventBus.publish('TRUST_SIGNAL', { domain, signal });
    },

    async handleRequest(details) {
        const { url, initiator, tabId } = details;
        if (!initiator) return;

        // Case A: Extension Initiated Request
        if (initiator.startsWith('chrome-extension://')) {
            await this.handleExtensionRequest(details);
            return;
        }

        // Case B: Website Initiated Request (3rd Party Check)
        if (initiator.startsWith('http')) {
            await this.handleWebsiteRequest(details);
        }
    },

    async handleExtensionRequest(details) {
        const extId = new URL(details.initiator).hostname;
        if (extId === chrome.runtime.id) return;
        // Legacy logging removed
    },

    async handleWebsiteRequest(details) {
        try {
            const initiatorUrl = new URL(details.initiator);
            const targetUrl = new URL(details.url);

            // 1. Check for 3rd Party
            if (initiatorUrl.hostname !== targetUrl.hostname && !targetUrl.hostname.endsWith(initiatorUrl.hostname)) {
                // Is it tracking?
                const isTracking = RuleEngine.hasTrackingParams(details.url) || RuleEngine.isTrackingCookie(targetUrl.hostname); // heuristic
                const normalizedDomain = normalizeDomain(initiatorUrl.hostname);

                if (isTracking || this.isKnownTracker(targetUrl.hostname)) {
                    // Emit Tracker Signal
                    const signal = {
                        type: 'Network_Tracker',
                        category: SIGNAL_CATEGORIES.TRACKING,
                        severity: 'MEDIUM',
                        description: `Contacted known tracker: ${targetUrl.hostname}`,
                        scope: 'DOMAIN',
                        metadata: { url: details.url }
                    };

                    EventBus.publish('TRUST_SIGNAL', {
                        domain: normalizedDomain,
                        signal: signal
                    });
                } else {
                    // Emit Generic 3rd Party Signal (Baseline)
                    // We throttle/dedup this in EventBus/Engine usually, but here we just emit one generic per domain usually? 
                    // For now, emit it, relying on TrustScoreEngine deduping by description/type.
                    const signal = {
                        type: 'ThirdParty_Generic',
                        category: SIGNAL_CATEGORIES.TRACKING, // Broadly tracking related
                        severity: 'LOW',
                        description: `External connection to ${targetUrl.hostname}`,
                        scope: 'DOMAIN'
                    };

                    EventBus.publish('TRUST_SIGNAL', {
                        domain: normalizedDomain,
                        signal: signal
                    });
                }
            }
        } catch (e) {
            // Invalid URLs
        }
    },

    isKnownTracker(hostname) {
        return /google-analytics|doubleclick|facebook|tr\.|ads|pixel/.test(hostname);
    }
};

export default NetworkMonitor;
