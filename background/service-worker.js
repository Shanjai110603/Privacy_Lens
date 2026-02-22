import StorageManager from '../utils/storageManager.js';
import CookieMonitor from './cookieMonitor.js';
import ExtensionLifecycleLogger from './extensionLifecycleLogger.js';
import NetworkMonitor from './networkMonitor.js';
import ConsentAnalyzer from '../core/analyzers/ConsentAnalyzer.js';
import EventBus from '../services/EventBus.js';

import SecurityGuard from '../services/SecurityGuard.js';
import { normalizeDomain } from '../utils/helpers.js';
import { migrateOldDomainKeys } from '../utils/storageMigration.js';
import TrustScoreEngine, { SIGNAL_CATEGORIES } from '../core/engines/TrustScoreEngine.js';
import RuleEngine from '../core/engines/RuleEngine.js';
import ImpactTranslator from '../core/analyzers/ImpactTranslator.js';

console.log("PrivacyLens Service Worker Initializing...");

// Run migration on startup (only runs once)
(async () => {
    const migrationDone = await new Promise(resolve => {
        chrome.storage.local.get(['_migration_v1_done'], result => resolve(result._migration_v1_done));
    });

    if (!migrationDone) {
        await migrateOldDomainKeys();
    }
})();

// Initialize monitors with error boundaries
(async () => {
    // 1. Subscribe Trust Engine to Signals FIRST
    EventBus.subscribe('TRUST_SIGNAL', async ({ domain, signal }) => {
        TrustScoreEngine.addSignal(domain, signal);
        console.log(`Trust Signal Added for ${domain}:`, signal.type);

        // Update badge immediately to keep badge and popup in sync
        try {
            const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (activeTab && activeTab.url) {
                const tabDomain = normalizeDomain(new URL(activeTab.url).hostname);
                if (tabDomain === domain) {
                    const { score, color } = TrustScoreEngine.calculateScore(domain);
                    updateBadgeUI(activeTab.id, score, color);
                }
            }
        } catch (e) {
            // Ignore badge update errors
        }
    });

    try {
        CookieMonitor.init();
    } catch (error) {
        console.error('CookieMonitor initialization failed:', error);
    }

    // ... ExtensionLifecycleLogger and NetworkMonitor follow


    try {
        await ExtensionLifecycleLogger.init(); // Critical: Await to prevent early SW termination
    } catch (error) {
        console.error('ExtensionLifecycleLogger initialization failed:', error);
    }

    try {
        NetworkMonitor.init();
    } catch (error) {
        console.error('NetworkMonitor initialization failed:', error);
    }
})();

// Restore Trust Engine State (MV3 Persistence)
TrustScoreEngine.init().catch(err => console.error("TrustEngine init failed", err));

chrome.runtime.onInstalled.addListener((details) => {
    console.log("PrivacyLens installed:", details.reason);
    if (details.reason === "install") {
        StorageManager.set("installTimestamp", Date.now());
    }
});

// Update badge on tab activation
chrome.tabs.onActivated.addListener(async (activeInfo) => {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    if (tab.url) {
        updateBadgeForTab(tab);
    }
});

// Update badge on tab update (navigation)
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete' && tab.url) {
        updateBadgeForTab(tab);
    }
});

// Reset domain score on standard navigation (before content scripts run)
chrome.webNavigation.onBeforeNavigate.addListener((details) => {
    if (details.frameId === 0 && details.url) { // Main frame only
        const domain = normalizeDomain(new URL(details.url).hostname);
        TrustScoreEngine.resetDomain(domain);
        console.log(`Domain score reset for: ${domain}`);
    }
});

// Handle SPA Navigations (History API)
chrome.webNavigation.onHistoryStateUpdated.addListener((details) => {
    if (details.frameId === 0) { // Main frame only
        chrome.tabs.get(details.tabId, (tab) => {
            if (tab && tab.url) {
                // Do NOT reset score on History updates (SPA). 
                // Security headers (CSP/HSTS) belong to the main document and persist.
                // Resetting here wipes them out because no new headers are received.
                updateBadgeForTab(tab);
            }
        });
    }
});

// Listener for messages from content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    // Validate sender
    if (!SecurityGuard.validateSender(sender)) {
        console.warn('Rejected message from invalid sender');
        return;
    }

    // Rate limit message processing
    const senderKey = sender.tab?.id || sender.id || 'unknown';
    if (!SecurityGuard.rateLimit(`message_${senderKey}`, 50, 1000)) {
        console.warn('Rate limit exceeded for sender:', senderKey);
        return;
    }

    if (message.type === "DATA_ACCESS_EVENT") {
        handleDataAccess(message.payload, sender);
    } else if (message.type === "CONSENT_DETECTED") {
        handleConsentEvent(message.payload, sender);
    } else if (message.type === "CONSENT_DECISION") {
        handleConsentDecision(message.payload, sender);
    } else if (message.type === "AFFILIATE_LINK_FOUND") {
        handleAffiliateEvent(message.payload, sender);
    } else if (message.type === "AFFILIATE_TRACKING_DETECTED") {
        handleAffiliateTracking(message.payload, sender);
    } else if (message.type === "GET_TRUST_SCORE") {
        handleGetTrustScore(message.payload, sendResponse);
        // No return true needed as response is synchronous
    } else if (message.type === "RESET_TRUST_SCORE") {
        handleResetTrustScore(message.payload, sendResponse);
    }
});

function handleResetTrustScore(payload, sendResponse) {
    const { domain } = payload;
    try {
        TrustScoreEngine.resetDomain(domain);
        sendResponse({ success: true });
    } catch (e) {
        sendResponse({ error: e.message });
    }
}

function handleGetTrustScore(payload, sendResponse) {
    const { domain } = payload;
    try {
        const result = TrustScoreEngine.calculateScore(domain);
        sendResponse(result); // { score, level, color, topFactors }
    } catch (e) {
        sendResponse({ error: e.message });
    }
}

async function updateBadgeForTab(tab) {
    try {
        if (!tab.url || !tab.url.startsWith('http')) {
            chrome.action.setBadgeText({ text: "", tabId: tab.id });
            return;
        }
        const domain = normalizeDomain(new URL(tab.url).hostname);
        const { score, color } = TrustScoreEngine.calculateScore(domain);
        updateBadgeUI(tab.id, score, color);
    } catch (e) {
        // Ignore errors
    }
}

function updateBadgeUI(tabId, score, color) {
    const text = score.toString();

    // Map engine color names to hex
    const colorMap = {
        'green': '#10B981',
        'yellow': '#F59E0B',
        'red': '#EF4444'
    };
    const hex = colorMap[color] || '#10B981';

    chrome.action.setBadgeText({ text, tabId });
    chrome.action.setBadgeBackgroundColor({ color: hex, tabId });
}

// --- HANDLERS ---

async function handleDataAccess(payload, sender) {
    // Validate Schema - Relax 'key' requirement as fingerprinting events don't have it
    if (!SecurityGuard.validatePayload(payload, { required: ['type', 'method'] })) {
        return;
    }

    // Map Data Access -> Trust Signal
    const { type, key, method } = payload;
    if (!sender.tab) return;

    const url = sender.tab.url;
    const domain = normalizeDomain(new URL(url).hostname);

    // 1. Consent Check
    const consentStatus = await ConsentAnalyzer.getStatus(domain);
    const violationType = ConsentAnalyzer.detectViolation({ type, method }, consentStatus);

    // 2. Malicious Check
    const isMalicious = RuleEngine.isFingerprinting(method);

    // 3. Construct Signal with Sanitization
    let severity = 'LOW';
    let category = SIGNAL_CATEGORIES.TRACKING;

    if (isMalicious) {
        severity = 'CRITICAL';
        category = SIGNAL_CATEGORIES.FINGERPRINTING;
    } else if (violationType === "CONSENT_VIOLATION") {
        severity = 'HIGH';
    } else if (violationType === "PRE_CONSENT_ACCESS") {
        severity = 'MEDIUM';
    }

    const safeMethod = SecurityGuard.sanitizeString(method);
    const safeType = SecurityGuard.sanitizeString(type);

    const signal = {
        type: isMalicious ? 'Fingerprinting_Generic' : `Storage_${safeType}`,
        category: category,
        severity: severity,
        description: isMalicious ? `Potential fingerprinting detected via ${safeMethod}` : `Accessed ${safeType} storage`,
        scope: 'DOMAIN',
        metadata: {
            method: safeMethod,
            key: SecurityGuard.sanitizeString(key),
            violation: violationType
        }
    };

    // 4. Emit via EventBus
    EventBus.publish('TRUST_SIGNAL', { domain, signal });
}

async function handleAffiliateEvent(payload, sender) {
    if (!sender.tab) return;
    if (!SecurityGuard.validatePayload(payload, { required: ['network'] })) return;

    const domain = normalizeDomain(new URL(sender.tab.url).hostname);
    const safeNetwork = SecurityGuard.sanitizeString(payload.network);

    const signal = {
        type: 'Affiliate_Link',
        category: SIGNAL_CATEGORIES.MONETIZATION,
        severity: 'LOW',
        description: `Affiliate link detected for ${safeNetwork}`,
        scope: 'DOMAIN',
        metadata: { network: safeNetwork, url: SecurityGuard.sanitizeString(payload.url || '') }
    };

    EventBus.publish('TRUST_SIGNAL', { domain, signal });
}

async function handleAffiliateTracking(payload, sender) {
    if (!sender.tab) return;
    if (!SecurityGuard.validatePayload(payload, { required: ['network'] })) return;

    const domain = normalizeDomain(new URL(sender.tab.url).hostname);
    const safeNetwork = SecurityGuard.sanitizeString(payload.network);
    const safeDesc = SecurityGuard.sanitizeString(payload.description || '');

    const signal = {
        type: 'Affiliate_Tracking',
        category: SIGNAL_CATEGORIES.MONETIZATION,
        severity: 'MEDIUM',
        description: safeDesc || `Tracking via ${safeNetwork}`,
        scope: 'DOMAIN',
        metadata: { network: safeNetwork, description: safeDesc }
    };

    EventBus.publish('TRUST_SIGNAL', { domain, signal });
}

async function handleConsentEvent(payload, sender) {
    if (!sender.tab) return;
    const domain = normalizeDomain(new URL(sender.tab.url).hostname);

    // Just detection is info/low, violation is handled in DataAccess
    const signal = {
        type: 'Consent_Framework_Detected',
        category: SIGNAL_CATEGORIES.TRACKING,
        severity: 'LOW',
        description: `Consent framework detected: ${payload.framework}`,
        scope: 'DOMAIN',
        metadata: payload
    };

    // Update Analyzer State
    const current = await ConsentAnalyzer.getStatus(domain);
    if (current === RuleEngine.CONSENT_STATUS.UNKNOWN) {
        await ConsentAnalyzer.setStatus(domain, RuleEngine.CONSENT_STATUS.PENDING);
    }

    EventBus.publish('TRUST_SIGNAL', { domain, signal });
}

async function handleConsentDecision(payload, sender) {
    if (!sender.tab) return;
    const domain = normalizeDomain(new URL(sender.tab.url).hostname);

    // Update Analyzer
    await ConsentAnalyzer.setStatus(domain, RuleEngine.CONSENT_STATUS.GRANTED); // Simply assume granted for now per simplified logic

    // Good signal? Maybe bonus? For now INFO.
    const signal = {
        type: 'Consent_Decision',
        category: SIGNAL_CATEGORIES.TRACKING,
        severity: 'LOW',
        description: 'User interacted with consent popup',
        scope: 'DOMAIN'
    };

    EventBus.publish('TRUST_SIGNAL', { domain, signal });
}
