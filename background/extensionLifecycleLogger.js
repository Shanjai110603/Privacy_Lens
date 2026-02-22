import StorageManager from '../utils/storageManager.js';
import ExtensionAnalyzer from '../core/analyzers/ExtensionAnalyzer.js';
import EventBus from '../services/EventBus.js';
import { SIGNAL_CATEGORIES } from '../core/engines/TrustScoreEngine.js';

const ExtensionLifecycleLogger = {
    async init() {
        // Initial Audit (Awaiting ensures SW stays alive until done)
        await this.auditExtensions();

        // Listeners
        chrome.management.onInstalled.addListener((info) => {
            this.handleExtensionEvent('INSTALLED', info);
        });

        chrome.management.onUninstalled.addListener((id) => {
            this.auditExtensions();
        });

        chrome.management.onEnabled.addListener((info) => {
            this.handleExtensionEvent('ENABLED', info);
        });

        console.log("Extension Lifecycle Logger Initialized");
    },

    async auditExtensions() {
        return new Promise((resolve, reject) => {
            chrome.management.getAll(async (extensions) => {
                if (chrome.runtime.lastError) {
                    console.error("Audit failed:", chrome.runtime.lastError);
                    resolve(); // Resolve anyway to avoid blocking init
                    return;
                }

                const auditResults = [];

                extensions.forEach(ext => {
                    if (ext.id === chrome.runtime.id) return;

                    const risk = ExtensionAnalyzer.analyze(ext);

                    auditResults.push({
                        id: ext.id,
                        name: ext.name,
                        riskLevel: risk.score >= 40 ? 'CRITICAL' : (risk.score > 20 ? 'HIGH' : (risk.score > 0 ? 'medium' : 'SAFE')),
                        permissions: ext.permissions
                    });

                    this.emitRiskSignal(ext, risk);
                });

                // Persist for Dashboard
                await StorageManager.set('extension_audit_latest', auditResults);
                console.log(`Extension Audit Complete: Scanned ${auditResults.length} extensions.`);
                resolve();
            });
        });
    },

    async handleExtensionEvent(eventType, info) {
        if (info.id === chrome.runtime.id) return;
        this.emitRiskSignal(info);
        this.auditExtensions(); // Re-run full audit to be safe on state

        // REMOVED legacy log
    },

    emitRiskSignal(ext, providedRisk) {
        if (!ext.enabled) return;

        const risk = providedRisk || ExtensionAnalyzer.analyze(ext);
        if (risk.score > 0) {
            // Construct Trust Signal
            const signal = {
                type: 'Extension_Risk',
                category: SIGNAL_CATEGORIES.EXTENSION,
                severity: risk.score >= 40 ? 'CRITICAL' : (risk.score > 15 ? 'HIGH' : 'MEDIUM'),
                description: `Risky extension detected: ${ext.name}`,
                scope: 'GLOBAL',
                metadata: {
                    id: ext.id,
                    permissions: ext.permissions,
                    riskFactors: risk.risks
                }
            };

            EventBus.publish('TRUST_SIGNAL', {
                domain: 'GLOBAL',
                signal: signal
            });
        }
    }
};

export default ExtensionLifecycleLogger;
