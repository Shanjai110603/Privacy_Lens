/**
 * PrivacyLens Dashboard
 * 
 * Detailed trust report with:
 * - Score waterfall showing deductions
 * - Expandable category sections
 * - Theme system integration
 * - Extension safety analysis
 */

import { normalizeDomain } from '../../utils/helpers.js';
import { SIGNAL_CATEGORIES } from '../../core/engines/TrustScoreEngine.js';
import { SEVERITY, SEVERITY_ORDER, SCORE_THRESHOLDS } from '../../utils/riskClassification.js';
import ImpactTranslator from '../../core/analyzers/ImpactTranslator.js';
import ExtensionAnalyzer from '../../core/analyzers/ExtensionAnalyzer.js';
import ThemeManager from '../../utils/themeManager.js';
import EventBus from '../../services/EventBus.js';

// Category configuration
const CATEGORY_CONFIG = {
    [SIGNAL_CATEGORIES.SECURITY]: { icon: '🛡️', name: 'Security', color: '#3b82f6' },
    [SIGNAL_CATEGORIES.PRIVACY]: { icon: '🔒', name: 'Privacy', color: '#8b5cf6' },
    [SIGNAL_CATEGORIES.TRACKING]: { icon: '👁️', name: 'Tracking', color: '#f59e0b' },
    [SIGNAL_CATEGORIES.FINGERPRINTING]: { icon: '🔍', name: 'Fingerprinting', color: '#ef4444' },
    [SIGNAL_CATEGORIES.MONETIZATION]: { icon: '💰', name: 'Monetization', color: '#10b981' }
};

document.addEventListener('DOMContentLoaded', async () => {
    // Initialize theme
    await ThemeManager.init();
    updateThemeButtons();

    // Theme buttons
    document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const theme = btn.dataset.theme;
            await ThemeManager.setTheme(theme);
            updateThemeButtons();
        });
    });

    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', () => handleNavigation(item));
        item.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' || e.key === ' ') handleNavigation(item);
        });
    });

    // Initialize dashboard
    await initDashboard();

    // Subscribe to Trust Signals
    EventBus.subscribe('TRUST_SIGNAL', ({ domain }) => {
        // Dashboard might display current domain or a different one. 
        // For now, if we are viewing this domain, refresh.
        const viewedDomain = document.getElementById('site-domain')?.textContent;
        if (viewedDomain && domain === viewedDomain) {
            loadScoreForDomain(domain);
        }
    });
});

function updateThemeButtons() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'auto';
    document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.theme === currentTheme);
    });
}

function handleNavigation(item) {
    const viewId = item.dataset.view;

    document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
    item.classList.add('active');

    document.querySelectorAll('.view-section').forEach(view => view.classList.remove('active'));
    document.getElementById(`view-${viewId}`)?.classList.add('active');
}

/**
 * Initializes the dashboard by loading extension risks and the active tab's trust score.
 * Falls back to the most recent HTTP tab if the current tab is invalid.
 */
async function initDashboard() {
    renderExtensions();

    try {
        // Find most recent HTTP tab
        const allTabs = await chrome.tabs.query({ currentWindow: true });
        const httpTabs = allTabs.filter(t => t.url && t.url.startsWith('http'));
        httpTabs.sort((a, b) => (b.lastAccessed || b.index) - (a.lastAccessed || a.index));

        const validTab = httpTabs[0];

        if (!validTab) {
            const otherTabs = await chrome.tabs.query({});
            const otherHttpTab = otherTabs.find(t => t.url && t.url.startsWith('http'));

            if (!otherHttpTab) {
                renderEmptyState();
                return;
            }

            const domain = normalizeDomain(new URL(otherHttpTab.url).hostname);
            await loadScoreForDomain(domain);
            return;
        }

        const domain = normalizeDomain(new URL(validTab.url).hostname);
        await loadScoreForDomain(domain);

    } catch (e) {
        console.error("Dashboard Init Error", e);
        renderErrorState();
    }
}

/**
 * Fetches and displays the trust score for a specific domain.
 * @param {string} domain - The domain to analyze
 */
async function loadScoreForDomain(domain) {
    document.getElementById('site-domain').textContent = domain;

    const response = await chrome.runtime.sendMessage({
        type: 'GET_TRUST_SCORE',
        payload: { domain }
    });

    if (response) {
        renderScoreOverview(response);
        renderCategories(response.topFactors, response.categoryPenalties);
    } else {
        renderScoreOverview({ score: 100, level: 'A+', color: 'green', topFactors: [], categoryPenalties: {} });
        renderCategories([], {});
    }
}

function renderScoreOverview(data) {
    const { score, color, categoryPenalties } = data;
    const summary = ImpactTranslator.getScoreSummary(score);

    // Score ring
    const ring = document.getElementById('score-ring');
    ring.textContent = score;
    ring.className = 'score-ring';
    if (color === 'red') ring.classList.add('danger');
    else if (color === 'orange') ring.classList.add('warning');
    else if (color === 'yellow') ring.classList.add('caution');

    // Labels
    document.getElementById('score-label').textContent = summary.label;
    document.getElementById('score-explanation').textContent = summary.text;

    // Waterfall
    const waterfall = document.getElementById('score-waterfall');
    const deductions = Object.entries(categoryPenalties || {})
        .filter(([_, value]) => value > 0)
        .sort((a, b) => b[1] - a[1]);

    if (deductions.length === 0) {
        waterfall.innerHTML = '<span class="waterfall-item waterfall-base">No deductions</span>';
        return;
    }

    let html = '<span class="waterfall-item waterfall-base">100</span>';

    deductions.forEach(([cat, value]) => {
        const config = CATEGORY_CONFIG[cat] || { name: cat };
        html += `
            <span class="waterfall-arrow">→</span>
            <span class="waterfall-item waterfall-deduction">−${value} ${config.name}</span>
        `;
    });

    html += `
        <span class="waterfall-arrow">→</span>
        <span class="waterfall-item waterfall-final" style="background: ${getScoreColor(score)}20; color: ${getScoreColor(score)};">${score}</span>
    `;

    waterfall.innerHTML = html;
}

function getScoreColor(score) {
    if (score >= SCORE_THRESHOLDS.SAFE) return 'var(--safe)';
    if (score >= SCORE_THRESHOLDS.MEDIUM) return 'var(--medium)';
    if (score >= SCORE_THRESHOLDS.HIGH) return 'var(--high)';
    return 'var(--critical)';
}

function renderCategories(factors, penalties) {
    const list = document.getElementById('category-list');
    if (!list) return;

    // Group factors by category
    const grouped = {};
    Object.values(SIGNAL_CATEGORIES).forEach(cat => grouped[cat] = []);

    factors.forEach(factor => {
        if (grouped[factor.category]) {
            grouped[factor.category].push(factor);
        }
    });

    // Render HTML
    list.innerHTML = ''; // Clear first

    Object.entries(grouped).forEach(([category, issues]) => {
        const penalty = penalties[category] || 0;
        const config = CATEGORY_CONFIG[category] || { icon: '🧩', name: category, color: '#6b7280' };

        // Handle Extension labeling clearly
        const displayName = category === 'EXTENSION' ? 'Browser Extensions (Global Risk)' : config.name;

        const hasIssues = issues.length > 0;

        // Deduplicate issues
        const uniqueIssues = [];
        const seen = new Set();
        issues.forEach(issue => {
            const key = issue.description;
            if (!seen.has(key)) {
                seen.add(key);
                uniqueIssues.push(issue);
            }
        });

        const item = document.createElement('div');
        item.className = `category-item ${hasIssues ? 'has-issues' : ''}`;
        item.style.borderLeft = `4px solid ${config.color}`;

        // Header
        item.innerHTML = `
            <div class="category-header">
                <div class="category-title" style="display:flex; align-items:center; gap:10px; flex:1;">
                    <span class="category-icon">${config.icon}</span>
                    <span class="category-name">${displayName}</span>
                </div>
                <div class="category-score" style="margin-right:15px; font-weight:bold; color: ${penalty > 0 ? 'var(--critical)' : 'var(--safe)'}">
                    ${penalty > 0 ? `−${penalty}` : '✓'}
                </div>
                ${hasIssues ? `
                <svg class="category-expand" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M6 9l6 6 6-6"/>
                </svg>` : ''}
            </div>
            <div class="category-content">
                ${hasIssues ? renderIssueList(uniqueIssues) : '<div class="no-issues">No issues detected</div>'}
            </div>
        `;

        // Toggle Logic
        if (hasIssues) {
            item.querySelector('.category-header').addEventListener('click', () => {
                item.classList.toggle('expanded');
            });
        }

        list.appendChild(item);
    });
}

function renderIssueList(issues) {
    if (!issues || issues.length === 0) return '';

    // Create a copy to sort
    const sortedIssues = [...issues];

    // Sort by severity
    sortedIssues.sort((a, b) => (SEVERITY_ORDER[a.severity] || 4) - (SEVERITY_ORDER[b.severity] || 4));

    return `
        <div class="issue-list">
            ${sortedIssues.map(issue => {
        const explanation = ImpactTranslator.translate(issue);
        const severityLower = issue.severity.toLowerCase();

        return `
                    <div class="issue-item">
                        <span class="severity-badge ${severityLower}">${issue.severity}</span>
                        <div class="issue-content">
                            <div class="issue-title">${issue.type || 'Unknown'}</div>
                            <div class="issue-description">${explanation}</div>
                        </div>
                    </div>
                `;
    }).join('')}
        </div>
    `;
}

function renderEmptyState() {
    document.getElementById('site-domain').textContent = 'PrivacyLens';
    document.getElementById('score-ring').textContent = '—';
    document.getElementById('score-label').textContent = 'Browse to a website';
    document.getElementById('score-explanation').textContent = 'Open a website in another tab to see its trust analysis.';
    document.getElementById('score-waterfall').innerHTML = '';
    document.getElementById('category-list').innerHTML = `
        <div class="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                <path d="M9 10h.01M15 10h.01M9.5 15.5h5"/>
            </svg>
            <h3>No site selected</h3>
            <p>Navigate to a website and click the extension icon to analyze it.</p>
        </div>
    `;
}

function renderErrorState() {
    document.getElementById('score-label').textContent = 'Connection Error';
    document.getElementById('score-explanation').textContent = 'Could not connect to background service.';
}

function renderExtensions() {
    const tbody = document.getElementById('extensions-body');
    if (!tbody) return;

    chrome.management.getAll((extensions) => {
        const analyzed = extensions
            .filter(ext => ext.id !== chrome.runtime.id && ext.type === 'extension')
            .map(ext => ({ ...ext, risk: ExtensionAnalyzer.analyze(ext) }))
            .sort((a, b) => b.risk.score - a.risk.score);

        if (analyzed.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="4" style="text-align: center; padding: 40px; color: var(--text-muted);">
                        No other extensions installed.
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = analyzed.map(ext => {
            const iconUrl = ext.icons?.length ? ext.icons[ext.icons.length - 1].url : '../../icons/icon48.png';
            const concern = ext.risk.risks[0] || 'No significant concerns';

            let badgeClass = 'low';
            if (ext.risk.level === 'DANGER') badgeClass = 'critical';
            else if (ext.risk.level === 'WARNING') badgeClass = 'medium';

            return `
                <tr>
                    <td>
                        <div class="ext-name">
                            <img class="ext-icon" src="${iconUrl}" alt="" onerror="this.src='../../icons/icon48.png'">
                            <div>
                                <div>${ext.name}</div>
                                <div class="ext-meta">v${ext.version}</div>
                            </div>
                        </div>
                    </td>
                    <td style="color: ${ext.enabled ? 'var(--safe)' : 'var(--text-muted)'};">
                        ${ext.enabled ? '● Enabled' : '○ Disabled'}
                    </td>
                    <td>
                        <span class="severity-badge ${badgeClass}">${ext.risk.level}</span>
                    </td>
                    <td>${concern}</td>
                </tr>
            `;
        }).join('');
    });
}
