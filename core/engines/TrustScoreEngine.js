/**
 * PrivacyLens Trust Score Engine v3.0
 * Single Source of Truth for Privacy Scoring.
 * 
 * CORE RULES:
 * 1. Base Score starts at 100.
 * 2. Deductions applied per risk (with decay).
 * 3. CAPS limit deduction per category.
 * 
 * OVERRIDE RULES (Executed strictly in order):
 * A. MULTI-CRITICAL HARD FAIL: If >= 2 Critical risks in ONE category -> Score MAX 20.
 * B. SINGLE-CRITICAL WARN: If 1 Critical risk -> Score MAX 49.
 * 
 * SCOPE:
 * - Extension risks (Global) are merged into every domain calculation.
 */

import { SEVERITY, SEVERITY_WEIGHTS, CATEGORY, CATEGORY_CAPS, SCORE_THRESHOLDS } from '../../utils/riskClassification.js';

export const SIGNAL_CATEGORIES = CATEGORY;

class TrustScoreEngine {
    constructor() {
        this.domainSignals = new Map(); // Domain -> Set(Signals)
        this.globalSignals = [];        // Signals affecting all domains (e.g. Extensions)
        this.baseScore = 100;
    }

    /**
     * Add a signal (Domain or Global)
     * @param {string} domain - Domain name (ignored if scope is GLOBAL)
     * @param {object} signal 
     */
    addSignal(domain, signal) {
        if (signal.scope === 'GLOBAL') {
            this._addUniqueSignal(this.globalSignals, signal);
        } else {
            if (!this.domainSignals.has(domain)) {
                this.domainSignals.set(domain, []);
            }
            this._addUniqueSignal(this.domainSignals.get(domain), signal);
        }
        this._saveState();
    }

    _addUniqueSignal(list, signal) {
        const signalKey = `${signal.type}:${signal.category}`;
        const existingSignal = list.find(s => `${s.type}:${s.category}` === signalKey);
        const sourceId = signal.metadata?.cookieName || signal.metadata?.url || signal.metadata?.key || 'unknown';

        if (existingSignal) {
            // Deduplication & Aggregation
            if (!existingSignal.instances) existingSignal.instances = new Set();

            if (!existingSignal.instances.has(sourceId)) {
                existingSignal.instances.add(sourceId);
                existingSignal.count = (existingSignal.count || 1) + 1;

                // Track examples
                if (!existingSignal.examples) existingSignal.examples = [];
                if (existingSignal.examples.length < 5) existingSignal.examples.push(sourceId);

                const baseDesc = existingSignal.description.replace(/ \(\+\d+ others\)$/, '');
                existingSignal.description = `${baseDesc} (+${existingSignal.count - 1} others)`;
            }

            // Upgrade severity check
            const currentWeight = SEVERITY_WEIGHTS[existingSignal.severity] || 0;
            const newWeight = SEVERITY_WEIGHTS[signal.severity] || 0;
            if (newWeight > currentWeight) {
                existingSignal.severity = signal.severity;
                existingSignal.description = signal.description;
            }
        } else {
            signal.count = 1;
            signal.instances = new Set([sourceId]);
            signal.examples = [sourceId];
            list.push(signal);
        }
    }

    /**
     * Calculate Score
     * @param {string} domain 
     */
    calculateScore(domain) {
        // MERGE: Domain Signals + Global Signals (Extensions)
        const relevantSignals = [
            ...this.globalSignals,
            ...(this.domainSignals.get(domain) || [])
        ];

        let score = this.baseScore;
        const categoryPenalties = {};

        // Critical Risk Tracking
        let hasCriticalRisk = false;
        const criticalCounts = {}; // Category -> Count

        // 1. Calculate Penalties
        for (const signal of relevantSignals) {
            const cat = signal.category;
            const severity = signal.severity;
            const baseWeight = SEVERITY_WEIGHTS[severity] || 0;

            // Track Criticals
            if (severity === SEVERITY.CRITICAL) {
                hasCriticalRisk = true;
                criticalCounts[cat] = (criticalCounts[cat] || 0) + 1;
            }

            // Decay Formula for repeated signals
            const count = signal.count || 1;
            const extraInstances = Math.max(0, count - 1);
            const totalSignalPenalty = baseWeight + (extraInstances * (baseWeight * 0.2));

            if (!categoryPenalties[cat]) categoryPenalties[cat] = 0;

            // Apply Cap
            const currentCatPenalty = categoryPenalties[cat];
            const cap = CATEGORY_CAPS[cat];

            if (currentCatPenalty < cap) {
                let nextPenalty = currentCatPenalty + totalSignalPenalty;
                if (nextPenalty > cap) nextPenalty = cap;
                categoryPenalties[cat] = nextPenalty;
            }
        }

        // 2. Apply Standard Deduction
        const totalPenalty = Object.values(categoryPenalties).reduce((a, b) => a + b, 0);
        score -= totalPenalty;

        // 3. OVERRIDE A: MULTI-CRITICAL HARD FAIL
        // If 2+ Critical Risks in ANY single category => Score MAX 20.
        let isMultiCriticalFail = false;
        for (const cat in criticalCounts) {
            if (criticalCounts[cat] >= 2) {
                isMultiCriticalFail = true;
                break;
            }
        }

        if (isMultiCriticalFail) {
            if (score > 20) score = 20;
        }
        // 4. OVERRIDE B: SINGLE CRITICAL WARN
        // If any critical exists (but not multi-fail via logic above) => Score MAX 49.
        else if (hasCriticalRisk) {
            if (score > 49) score = 49;
        }

        // 5. Clamp
        score = Math.max(0, Math.min(100, score));

        // 6. Grade
        const { level, color } = this.getGrade(score);

        // 7. Sort Top Factors
        const topFactors = [...relevantSignals].sort((a, b) => {
            const wA = SEVERITY_WEIGHTS[a.severity] || 0;
            const wB = SEVERITY_WEIGHTS[b.severity] || 0;
            if (wA !== wB) return wB - wA; // Descending severity
            return a.category.localeCompare(b.category);
        });

        return { score, level, color, topFactors, categoryPenalties };
    }

    getGrade(score) {
        if (score >= 95) return { level: 'A+', color: 'green' };
        if (score >= SCORE_THRESHOLDS.SAFE) return { level: 'A', color: 'green' };
        if (score >= SCORE_THRESHOLDS.MEDIUM) return { level: 'C', color: 'yellow' };
        if (score >= SCORE_THRESHOLDS.HIGH) return { level: 'D', color: 'orange' };
        return { level: 'F', color: 'red' };
    }

    resetDomain(domain) {
        this.domainSignals.delete(domain);
        this._saveState();
    }

    async init() {
        try {
            const data = await chrome.storage.session.get('trust_engine_state');
            if (data.trust_engine_state) {
                const { global, domains } = data.trust_engine_state;
                if (global) {
                    global.forEach(s => {
                        if (Array.isArray(s.instances)) s.instances = new Set(s.instances);
                        this._addUniqueSignal(this.globalSignals, s);
                    });
                }
                if (domains) {
                    Object.entries(domains).forEach(([domain, signals]) => {
                        if (!this.domainSignals.has(domain)) {
                            this.domainSignals.set(domain, []);
                        }
                        const list = this.domainSignals.get(domain);
                        signals.forEach(s => {
                            if (Array.isArray(s.instances)) s.instances = new Set(s.instances);
                            this._addUniqueSignal(list, s);
                        });
                    });
                }
            }
        } catch (e) { console.warn('TrustEngine init failed', e); }
    }

    async _saveState() {
        try {
            const serializeSignals = (signals) => signals.map(s => ({
                ...s,
                instances: s.instances ? Array.from(s.instances) : []
            }));
            const domainObj = {};
            for (const [domain, signals] of this.domainSignals) {
                domainObj[domain] = serializeSignals(signals);
            }
            await chrome.storage.session.set({
                'trust_engine_state': {
                    global: serializeSignals(this.globalSignals),
                    domains: domainObj
                }
            });
        } catch (e) { }
    }
}

const engine = new TrustScoreEngine();
export default engine;
