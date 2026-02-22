/**
 * PrivacyLens Consent Detector
 * Isolated World script.
 * 1. Checks for DOM elements related to CMPs.
 * 2. Relays consent messages from Injected Interceptor to Background.
 */

(() => {
    const TIMING = {
        DEBOUNCE_DOM_MS: 500
    };

    const CONSENT_SELECTORS = [
        { name: 'OneTrust', selector: '#onetrust-consent-sdk' },
        { name: 'Cookiebot', selector: '#CybotCookiebotDialog' },
        { name: 'TCF (Generic)', selector: '.qc-cmp2-container' },
        { name: 'Usercentrics', selector: '#usercentrics-root' }
    ];

    // Track which frameworks we've already detected to avoid duplicate messages
    const detectedFrameworks = new Set();

    function checkConsentDOM() {
        CONSENT_SELECTORS.forEach(item => {
            if (document.querySelector(item.selector) && !detectedFrameworks.has(item.name)) {
                detectedFrameworks.add(item.name);

                // Safe message sending with context validation
                if (chrome.runtime?.id) {
                    try {
                        chrome.runtime.sendMessage({
                            type: "CONSENT_DETECTED",
                            payload: {
                                framework: item.name,
                                method: 'DOM_SELECTOR'
                            }
                        });
                    } catch (error) {
                        console.warn('Failed to send consent detection message:', error);
                    }
                }
            }
        });
    }

    // Check on load
    checkConsentDOM();

    // Debounced mutation observer to prevent CPU spikes
    let debounceTimer;
    const observer = new MutationObserver(() => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(checkConsentDOM, TIMING.DEBOUNCE_DOM_MS);
    });

    // Only observe if body exists
    if (document.body) {
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    } else {
        // Wait for body to be available
        document.addEventListener('DOMContentLoaded', () => {
            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
        });
    }

    console.log("PrivacyLens Consent Detector Active");
})();
