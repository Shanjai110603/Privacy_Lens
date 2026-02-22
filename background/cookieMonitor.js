import StorageManager from '../utils/storageManager.js';
import RuleEngine from '../core/engines/RuleEngine.js';
import EventBus from '../services/EventBus.js';
import { SIGNAL_CATEGORIES } from '../core/engines/TrustScoreEngine.js';
import { normalizeDomain } from '../utils/helpers.js';
import SecurityGuard from '../services/SecurityGuard.js';

const CookieMonitor = {
    init() {
        chrome.cookies.onChanged.addListener(this.handleCookieChange.bind(this));
        console.log("Cookie Monitor Initialized");
    },

    async handleCookieChange(changeInfo) {
        const { cookie, cause, removed } = changeInfo;
        if (removed) return; // We care mostly about setting/tracking

        // 1. Standard Tracking Check
        const isTracking = RuleEngine.isTrackingCookie(cookie.name);

        // 2. Affiliate Check
        let matchedAffiliate = null;
        if (RuleEngine.AFFILIATE_NETWORKS) {
            matchedAffiliate = RuleEngine.AFFILIATE_NETWORKS.find(net =>
                net.cookies.some(pattern => cookie.name.includes(pattern))
            );
        }

        const rawDomain = cookie.domain.startsWith('.') ? cookie.domain.substring(1) : cookie.domain;
        const normalizedDomain = normalizeDomain(rawDomain);

        if (isTracking || matchedAffiliate) {
            // Construct Trust Signal
            const signal = {
                type: matchedAffiliate ? 'Affiliate_Cookie' : 'Tracking_Cookie',
                category: matchedAffiliate ? SIGNAL_CATEGORIES.MONETIZATION : SIGNAL_CATEGORIES.TRACKING,
                severity: matchedAffiliate ? 'LOW' : 'MEDIUM', // Persistent trackers are medium severity
                description: matchedAffiliate ? `Affiliate cookie detected: ${matchedAffiliate.name}` : `Tracking cookie detected: ${cookie.name}`,
                scope: 'DOMAIN',
                metadata: {
                    cookieName: SecurityGuard.sanitizeString(cookie.name),
                    affiliate: matchedAffiliate ? matchedAffiliate.name : null
                }
            };

            // Emit Signal
            EventBus.publish('TRUST_SIGNAL', {
                domain: normalizedDomain,
                signal: signal
            });
        } else {
            // Baseline: Emit Generic Cookie Signal (Low Impact)
            // Just to show "Cookies are in use"
            const signal = {
                type: 'Generic_Cookie',
                category: SIGNAL_CATEGORIES.TRACKING,
                severity: 'LOW',
                description: 'First-party or functional cookie set',
                scope: 'DOMAIN'
            };

            EventBus.publish('TRUST_SIGNAL', {
                domain: normalizedDomain,
                signal: signal
            });
        }
    }
};

export default CookieMonitor;
