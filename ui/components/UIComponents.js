/**
 * PrivacyLens UI Components
 * Reusable UI components for consistent user experience
 */

export class UIComponents {
    /**
     * Render a loading spinner
     * @param {HTMLElement} container - Container element
     * @param {string} message - Optional loading message
     */
    static renderLoadingSpinner(container, message = 'Loading...') {
        container.innerHTML = '';

        const wrapper = document.createElement('div');
        wrapper.className = 'loading-wrapper';
        wrapper.style.cssText = `
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 40px 20px;
            gap: 16px;
        `;

        const spinner = document.createElement('div');
        spinner.className = 'spinner';
        spinner.style.cssText = `
            width: 40px;
            height: 40px;
            border: 3px solid rgba(56, 189, 248, 0.2);
            border-top-color: #38bdf8;
            border-radius: 50%;
            animation: spin 0.8s linear infinite;
        `;

        const text = document.createElement('p');
        text.textContent = message;
        text.style.cssText = `
            color: #94a3b8;
            font-size: 0.875rem;
            margin: 0;
        `;

        wrapper.appendChild(spinner);
        wrapper.appendChild(text);
        container.appendChild(wrapper);
    }

    /**
     * Render an error state
     * @param {HTMLElement} container - Container element
     * @param {Error|string} error - Error object or message
     * @param {Function} retryCallback - Optional retry function
     */
    static renderError(container, error, retryCallback = null) {
        container.innerHTML = '';

        const wrapper = document.createElement('div');
        wrapper.className = 'error-wrapper';
        wrapper.style.cssText = `
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 40px 20px;
            gap: 16px;
            text-align: center;
        `;

        const icon = document.createElement('div');
        icon.textContent = '⚠️';
        icon.style.cssText = `
            font-size: 48px;
            opacity: 0.8;
        `;

        const title = document.createElement('h3');
        title.textContent = 'Something went wrong';
        title.style.cssText = `
            color: #f87171;
            font-size: 1.125rem;
            font-weight: 600;
            margin: 0;
        `;

        const message = document.createElement('p');
        message.textContent = error instanceof Error ? error.message : error;
        message.style.cssText = `
            color: #94a3b8;
            font-size: 0.875rem;
            margin: 0;
            max-width: 300px;
        `;

        wrapper.appendChild(icon);
        wrapper.appendChild(title);
        wrapper.appendChild(message);

        if (retryCallback) {
            const retryBtn = document.createElement('button');
            retryBtn.className = 'glass-button';
            retryBtn.textContent = 'Try Again';
            retryBtn.style.marginTop = '8px';
            retryBtn.onclick = retryCallback;
            wrapper.appendChild(retryBtn);
        }

        container.appendChild(wrapper);
    }

    /**
     * Render an empty state
     * @param {HTMLElement} container - Container element
     * @param {string} icon - Emoji icon
     * @param {string} title - Title text
     * @param {string} message - Description message
     */
    static renderEmptyState(container, icon, title, message) {
        container.innerHTML = '';

        const wrapper = document.createElement('div');
        wrapper.className = 'empty-state-wrapper';
        wrapper.style.cssText = `
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 40px 20px;
            gap: 12px;
            text-align: center;
        `;

        const iconEl = document.createElement('div');
        iconEl.textContent = icon;
        iconEl.style.cssText = `
            font-size: 48px;
            opacity: 0.6;
        `;

        const titleEl = document.createElement('h3');
        titleEl.textContent = title;
        titleEl.style.cssText = `
            color: #e2e8f0;
            font-size: 1rem;
            font-weight: 600;
            margin: 0;
        `;

        const messageEl = document.createElement('p');
        messageEl.textContent = message;
        messageEl.style.cssText = `
            color: #94a3b8;
            font-size: 0.875rem;
            margin: 0;
            max-width: 300px;
        `;

        wrapper.appendChild(iconEl);
        wrapper.appendChild(titleEl);
        wrapper.appendChild(messageEl);
        container.appendChild(wrapper);
    }

    /**
     * Show a toast notification
     * @param {string} message - Notification message
     * @param {string} type - Type: 'success', 'error', 'warning', 'info'
     * @param {number} duration - Duration in ms (0 for persistent)
     */
    static showToast(message, type = 'info', duration = 3000) {
        const colors = {
            success: '#10b981',
            error: '#f87171',
            warning: '#fbbf24',
            info: '#38bdf8'
        };

        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            background: rgba(30, 41, 59, 0.95);
            backdrop-filter: blur(12px);
            border: 1px solid ${colors[type]}33;
            border-left: 3px solid ${colors[type]};
            border-radius: 8px;
            padding: 12px 16px;
            color: #e2e8f0;
            font-size: 0.875rem;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.3);
            z-index: 10000;
            animation: slideIn 0.3s ease-out;
            max-width: 300px;
        `;
        toast.textContent = message;

        document.body.appendChild(toast);

        if (duration > 0) {
            setTimeout(() => {
                toast.style.animation = 'slideOut 0.3s ease-in';
                setTimeout(() => toast.remove(), 300);
            }, duration);
        }

        return toast;
    }

    /**
     * Create a skeleton loader
     * @param {number} lines - Number of skeleton lines
     * @returns {HTMLElement} Skeleton element
     */
    static createSkeleton(lines = 3) {
        const wrapper = document.createElement('div');
        wrapper.className = 'skeleton-wrapper';
        wrapper.style.cssText = `
            display: flex;
            flex-direction: column;
            gap: 12px;
            padding: 16px;
        `;

        for (let i = 0; i < lines; i++) {
            const line = document.createElement('div');
            line.className = 'skeleton-line';
            line.style.cssText = `
                height: 16px;
                background: linear-gradient(
                    90deg,
                    rgba(255,255,255,0.05) 25%,
                    rgba(255,255,255,0.1) 50%,
                    rgba(255,255,255,0.05) 75%
                );
                background-size: 200% 100%;
                animation: shimmer 1.5s infinite;
                border-radius: 4px;
                width: ${100 - (i * 10)}%;
            `;
            wrapper.appendChild(line);
        }

        return wrapper;
    }
}

// Add CSS animations to document
if (typeof document !== 'undefined') {
    const style = document.createElement('style');
    style.textContent = `
        @keyframes spin {
            to { transform: rotate(360deg); }
        }
        @keyframes slideIn {
            from {
                transform: translateX(400px);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        @keyframes slideOut {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(400px);
                opacity: 0;
            }
        }
        @keyframes shimmer {
            0% { background-position: -200% 0; }
            100% { background-position: 200% 0; }
        }
    `;
    document.head.appendChild(style);
}

export default UIComponents;
