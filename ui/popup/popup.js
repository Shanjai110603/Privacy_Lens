/**
 * PrivacyLens Popup
 * 
 * Quick scan view with strict information hierarchy:
 * 1. Header (logo + domain)
 * 2. Trust Score (primary focus)
 * 3. Risk summary grouped by severity (deduplicated)
 * 4. Actions
 * 5. Privacy footer
 * 
 * Performance target: Render in < 300ms
 */

import { normalizeDomain } from '../../utils/helpers.js';
import { SEVERITY_ORDER } from '../../utils/riskClassification.js';
import ImpactTranslator from '../../core/analyzers/ImpactTranslator.js';
import ThemeManager from '../../utils/themeManager.js';
import EventBus from '../../services/EventBus.js';

let currentDomain = '';

document.addEventListener('DOMContentLoaded', async () => {
    // Initialize theme
    await ThemeManager.init();

    // Theme toggle
    document.getElementById('theme-toggle')?.addEventListener('click', async () => {
        await ThemeManager.cycle();
        updateThemeIcon();
    });

    // Initialize popup content
    await initPopup();

    // Subscribe to Trust Signals for real-time updates
    EventBus.subscribe('TRUST_SIGNAL', ({ domain }) => {
        if (currentDomain && domain === currentDomain) {
            refreshScore();
        }
    });

    // Dashboard button
    document.getElementById('btn-dashboard')?.addEventListener('click', () => {
        chrome.tabs.create({ url: chrome.runtime.getURL('ui/dashboard/dashboard.html') });
    });

    // Clear button
    document.getElementById('btn-clear')?.addEventListener('click', async () => {
        if (!currentDomain) return;
        try {
            await chrome.runtime.sendMessage({
                type: 'RESET_TRUST_SCORE',
                payload: { domain: currentDomain }
            });
            await refreshScore();
        } catch (e) {
            console.error("Failed to clear score", e);
        }
    });
});

function updateThemeIcon() {
    const icon = document.getElementById('theme-icon');
    if (icon) {
        icon.innerHTML = ThemeManager.getThemeIcon();
    }
}

async function initPopup() {
    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        if (!tab || !tab.url || !tab.url.startsWith('http')) {
            renderSystemPage();
            return;
        }

        currentDomain = normalizeDomain(new URL(tab.url).hostname);
        await refreshScore();

    } catch (e) {
        console.error("Popup Init Error", e);
        renderError();
    }
}

async function refreshScore() {
    if (!currentDomain) return;

    try {
        const response = await chrome.runtime.sendMessage({
            type: 'GET_TRUST_SCORE',
            payload: { domain: currentDomain }
        });

        if (response && response.score !== undefined) {
            renderContent(response);
        } else {
            renderContent({ score: 100, level: 'A+', color: 'green', topFactors: [], categoryPenalties: {} });
        }
    } catch (e) {
        renderError();
    }
}

function renderContent(data) {
    const { score, level, color, topFactors } = data;
    const summary = ImpactTranslator.getScoreSummary(score);

    // Deduplicate signals by type+category
    const seen = new Set();
    const uniqueSignals = topFactors.filter(signal => {
        const key = `${signal.type}:${signal.category}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });



    // Sort by severity
    uniqueSignals.sort((a, b) => (SEVERITY_ORDER[a.severity] || 4) - (SEVERITY_ORDER[b.severity] || 4));

    // Determine score circle class
    let circleClass = '';
    if (color === 'red') circleClass = 'danger';
    else if (color === 'orange') circleClass = 'warning';
    else if (color === 'yellow') circleClass = 'caution';

    const mainContent = document.getElementById('main-content');

    mainContent.innerHTML = `
        <!-- Domain -->
        <div class="domain">${currentDomain}</div>

        <!-- Trust Score -->
        <section class="score-section">
            <div class="score-circle ${circleClass}">
                ${score}
            </div>
            <div class="score-label">${summary.label}</div>
            <div class="score-explanation">${summary.text}</div>
        </section>

        <!-- Risk Summary -->
        <section class="risks-section">
            ${uniqueSignals.length > 0 ? `
                <div class="risks-header">Detected Issues</div>
                ${renderRisks(uniqueSignals.slice(0, 4))}
            ` : `
                <div class="clean-state">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
                    </svg>
                    <p>No issues detected. This site appears safe.</p>
                </div>
            `}
        </section>
    `;
}

function renderRisks(signals) {
    return signals.map(signal => {
        const explanation = ImpactTranslator.translate(signal);
        const severityLower = signal.severity.toLowerCase();

        return `
            <div class="risk-item ${severityLower}">
                <span class="severity-badge ${severityLower}">${signal.severity}</span>
                <div class="risk-content">
                    <div class="risk-title">${signal.category}</div>
                    <div class="risk-detail">${explanation}</div>
                </div>
            </div>
        `;
    }).join('');
}

function renderSystemPage() {
    const mainContent = document.getElementById('main-content');
    mainContent.innerHTML = `
        <div class="system-page">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                <path d="M12 8v4m0 4h.01"/>
            </svg>
            <h3>System Page</h3>
            <p>PrivacyLens cannot analyze this page.</p>
        </div>
    `;
}

function renderError() {
    const mainContent = document.getElementById('main-content');
    mainContent.innerHTML = `
        <div class="system-page">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
            </svg>
            <h3>Connection Error</h3>
            <p>Could not connect to extension. Try reloading.</p>
        </div>
    `;
}
