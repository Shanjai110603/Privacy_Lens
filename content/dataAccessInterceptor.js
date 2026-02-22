/**
 * PrivacyLens Content Script
 * 1. Injects `injected-interceptor.js` into the page.
 * 2. Listens for messages from the interceptor.
 * 3. Relays messages to the Background Service Worker.
 */

// Script injection handled by Manifest V3 (World: MAIN)
// const scriptPath = chrome.runtime.getURL('content/injected-interceptor.js');
// injectScript(scriptPath);

console.log("PrivacyLens Content Script Loaded (Isolated World)");

// Listen for messages from the injected script
window.addEventListener('message', function (event) {
    // We only accept messages from ourselves (Top frame or same frame)
    if (event.source !== window) return;
    // [SEC-02] Verify origin matches exactly
    if (event.origin !== window.location.origin) return;

    if (!event.data || event.data.source !== 'PRIVACYLENS_INTERCEPTOR') return;

    const { type, payload } = event.data;

    // Relay to background if context is valid
    if (chrome.runtime?.id) {
        try {
            chrome.runtime.sendMessage({
                type: "DATA_ACCESS_EVENT",
                payload: {
                    type: type,
                    ...payload,
                    timestamp: Date.now()
                }
            });
        } catch (e) {
            console.warn("PrivacyLens: Connection lost (context invalidated). Please refresh the page.");
        }
    } else {
        console.warn("PrivacyLens: Extension context invalidated. Please refresh the page to restore monitoring.");
        // Optional: Notify user via UI if possible (but we can't inject UI easily here without more code)
    }
});
