/**
 * PrivacyLens Theme Manager
 * 
 * Handles theme switching and persistence.
 * Modes: 'light', 'dark', 'auto' (match browser)
 * Stored locally - no sync, no telemetry.
 */

const ThemeManager = {
    STORAGE_KEY: 'privacylens_theme',
    DEFAULT_THEME: 'auto',

    /**
     * Initialize theme on page load
     */
    async init() {
        const theme = await this.getStoredTheme();
        this.applyTheme(theme);
        this.setupSystemListener();
        return theme;
    },

    /**
     * Get stored theme preference
     * @returns {Promise<string>}
     */
    async getStoredTheme() {
        return new Promise((resolve) => {
            chrome.storage.local.get([this.STORAGE_KEY], (result) => {
                resolve(result[this.STORAGE_KEY] || this.DEFAULT_THEME);
            });
        });
    },

    /**
     * Set theme and persist
     * @param {string} theme - 'light', 'dark', or 'auto'
     */
    async setTheme(theme) {
        if (!['light', 'dark', 'auto'].includes(theme)) {
            theme = this.DEFAULT_THEME;
        }

        await chrome.storage.local.set({ [this.STORAGE_KEY]: theme });
        this.applyTheme(theme);
        return theme;
    },

    /**
     * Apply theme to document
     * @param {string} theme
     */
    applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);

        // Dispatch event for any listeners
        window.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
    },

    /**
     * Get current effective theme (resolves 'auto')
     * @returns {string} 'light' or 'dark'
     */
    getEffectiveTheme() {
        const stored = document.documentElement.getAttribute('data-theme') || 'auto';

        if (stored === 'auto') {
            return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        }

        return stored;
    },

    /**
     * Toggle between light and dark (skips auto)
     */
    async toggle() {
        const current = this.getEffectiveTheme();
        const next = current === 'light' ? 'dark' : 'light';
        return this.setTheme(next);
    },

    /**
     * Cycle through all themes: light → dark → auto → light
     */
    async cycle() {
        const stored = document.documentElement.getAttribute('data-theme') || 'auto';
        const order = ['light', 'dark', 'auto'];
        const currentIndex = order.indexOf(stored);
        const nextIndex = (currentIndex + 1) % order.length;
        return this.setTheme(order[nextIndex]);
    },

    /**
     * Listen for system theme changes (for auto mode)
     */
    setupSystemListener() {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

        mediaQuery.addEventListener('change', () => {
            const current = document.documentElement.getAttribute('data-theme');
            if (current === 'auto') {
                // Re-apply to trigger any CSS that depends on effective theme
                window.dispatchEvent(new CustomEvent('themechange', {
                    detail: { theme: 'auto', effective: this.getEffectiveTheme() }
                }));
            }
        });
    },

    /**
     * Get theme icon for current state
     * @returns {string} SVG icon path
     */
    getThemeIcon() {
        const theme = document.documentElement.getAttribute('data-theme') || 'auto';

        const icons = {
            light: `<path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/>`,
            dark: `<path d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/>`,
            auto: `<path d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>`
        };

        return icons[theme] || icons.auto;
    },

    /**
     * Get theme label
     * @returns {string}
     */
    getThemeLabel() {
        const theme = document.documentElement.getAttribute('data-theme') || 'auto';
        const labels = {
            light: 'Light',
            dark: 'Dark',
            auto: 'Auto'
        };
        return labels[theme] || 'Auto';
    }
};

export default ThemeManager;
