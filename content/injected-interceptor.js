/**
 * PrivacyLens Injected Interceptor
 * Runs in the MAIN world (page context) to monkey-patch APIs.
 * 
 * CORE PRINCIPLES:
 * - Read-only logging (mostly)
 * - Do not break site functionality
 * - Catch access to Storage, Canvas, Cookies, etc.
 */

(function () {
    const ORIGINAL_APIS = {
        localStorage: {
            setItem: window.localStorage.setItem,
            getItem: window.localStorage.getItem // Optional: monitor reads too? User said "Detect and log... access"
        },
        sessionStorage: {
            setItem: window.sessionStorage.setItem,
            getItem: window.sessionStorage.getItem
        },
        canvas: {
            toDataURL: HTMLCanvasElement.prototype.toDataURL,
            toBlob: HTMLCanvasElement.prototype.toBlob,
            getImageData: CanvasRenderingContext2D.prototype.getImageData
        },
        document: {
            cookie: Object.getOwnPropertyDescriptor(Document.prototype, 'cookie') || {}
        }
    };

    // Helper to send data to content script
    function notify(type, data) {
        // [SEC-02] Fix: Restrict targetOrigin to self (window.origin)
        // This prevents other frames from snooping if they manage to listen (though they are separate origins usually).
        // Since we are top, targetting window.origin matches our own origin.
        const targetOrigin = window.origin;

        window.postMessage({
            source: 'PRIVACYLENS_INTERCEPTOR',
            type: type,
            payload: data
        }, targetOrigin);
    }

    // --- 1. Storage Monitoring ---
    function patchStorage(storageArea, name) {
        const originalSet = storageArea.setItem;
        storageArea.setItem = function (key, value) {
            notify('STORAGE_ACCESS', {
                type: name,
                method: 'setItem',
                key: key
                // We do NOT log the value for privacy safety unless strictly needed.
                // The user said "Reveal WHAT data is accessed", identity WHO.
            });
            return originalSet.apply(this, arguments);
        };
    }

    try {
        patchStorage(window.localStorage, 'localStorage');
        patchStorage(window.sessionStorage, 'sessionStorage');
    } catch (e) {
        console.warn("PrivacyLens: Failed to patch storage", e);
    }

    // --- 2. Canvas Fingerprinting ---
    // Heuristic: Canvas fingerprinting usually involves drawing text/shapes and then extracting data.
    // We monitor data extraction (toDataURL, getImageData).

    HTMLCanvasElement.prototype.toDataURL = function () {
        // Only flag if the canvas is somewhat large or potentially suspicious?
        // For now, log all executions.
        notify('CANVAS_FINGERPRINT', {
            method: 'toDataURL',
            width: this.width,
            height: this.height
        });
        return ORIGINAL_APIS.canvas.toDataURL.apply(this, arguments);
    };

    CanvasRenderingContext2D.prototype.getImageData = function () {
        const { width, height } = this.canvas;
        // Heuristic: excessive reads or full canvas reads are suspicious
        if (arguments[2] >= 16 && arguments[3] >= 16) { // Ignore tiny reads (e.g. 1x1 color pickers)
            notify('CANVAS_FINGERPRINT', {
                method: 'getImageData',
                width,
                height,
                args: [arguments[0], arguments[1], arguments[2], arguments[3]]
            });
        }
        return ORIGINAL_APIS.canvas.getImageData.apply(this, arguments);
    };

    // --- 3. Cookie Monitoring (via document.cookie) ---
    // Note: document.cookie is an accessor property.

    try {
        const cookieDescriptor = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie');
        if (cookieDescriptor && cookieDescriptor.set) {
            Object.defineProperty(document, 'cookie', {
                configurable: true,
                enumerable: true,
                get: function () {
                    return cookieDescriptor.get.call(this);
                },
                set: function (value) {
                    notify('COOKIE_CHANGE', {
                        method: 'document.cookie.set',
                        cookieStr: value.split(';')[0] // Only the key=value part roughly
                    });
                    return cookieDescriptor.set.call(this, value);
                }
            });
        }
    } catch (e) {
        // Fail silently if we can't patch cookies (e.g. security policy)
    }

    // --- 4. AudioContext Fingerprinting ---
    if (window.AudioContext || window.webkitAudioContext) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const originalCreateOscillator = AudioCtx.prototype.createOscillator;

        AudioCtx.prototype.createOscillator = function () {
            notify('AUDIO_CONTEXT_FINGERPRINT', {
                method: 'createOscillator'
            });
            return originalCreateOscillator.apply(this, arguments);
        };
    }

    // --- 5. WebGL Fingerprinting ---
    // Monitor getParameter which is used to read renderer info
    if (window.WebGLRenderingContext) {
        const originalGetParameter = WebGLRenderingContext.prototype.getParameter;
        WebGLRenderingContext.prototype.getParameter = function () {
            // We can check arguments to see what they are asking for
            // e.g. 37446 (RENDERER), 37445 (VENDOR)
            if (arguments[0] === 37445 || arguments[0] === 37446) {
                notify('WEBGL_FINGERPRINT', {
                    method: 'getParameter',
                    param: arguments[0]
                });
            }
            return originalGetParameter.apply(this, arguments);
        };
    }

    // --- 6. Clipboard Access ---
    if (navigator.clipboard) {
        const originalReadText = navigator.clipboard.readText;
        navigator.clipboard.readText = function () {
            notify('CLIPBOARD_ACCESS', {
                method: 'readText'
            });
            return originalReadText.apply(this, arguments);
        };
    }

    // --- 7. Client Hints (High Entropy) ---
    if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) {
        const originalGetHighEntropyValues = navigator.userAgentData.getHighEntropyValues;
        navigator.userAgentData.getHighEntropyValues = function (hints) {
            notify('CLIENT_HINTS', {
                method: 'getHighEntropyValues',
                hints: hints
            });
            return originalGetHighEntropyValues.apply(this, arguments);
        }
    }

    // --- 8. Consent Framework Detection (Poll & Hook) ---
    // We poll for common globals
    const CONSENT_VARS = ['__tcfapi', 'Cookiebot', 'OneTrust', 'Usercentrics'];

    function checkConsentGlobals() {
        CONSENT_VARS.forEach(varName => {
            if (window[varName] && !window['__hasDetected_' + varName]) {
                window['__hasDetected_' + varName] = true;
                notify('CONSENT_FRAMEWORK_DETECTED', {
                    framework: varName
                });

                // Try to hook TCF
                if (varName === '__tcfapi' && typeof window.__tcfapi === 'function') {
                    // TCF v2 listener
                    try {
                        window.__tcfapi('addEventListener', 2, (tcData, success) => {
                            if (success) {
                                notify('CONSENT_DECISION', {
                                    framework: 'TCF',
                                    data: tcData
                                });
                            }
                        });
                    } catch (e) { }
                }
            }
        });
    }

    // --- 9. IndexedDB Monitoring ---
    if (window.indexedDB) {
        const originalOpen = window.indexedDB.open;
        window.indexedDB.open = function (name, version) {
            notify('STORAGE_ACCESS', {
                type: 'IndexedDB',
                method: 'open',
                key: name
            });
            return originalOpen.apply(this, arguments);
        };
    }

    // --- 10. Device Info / Fingerprinting (Screen, Hardare) ---
    // Monitor screen property access (often used in fingerprinting)
    if (window.screen) {
        // We can't easily proxy the whole screen object without breakage, 
        // but we can try to intercept specific high-entropy reads if we used a Proxy.
        // For simplicity/stability, we'll log access to navigator properties only.
    }

    if (navigator) {
        // Hardware Concurrency
        let originalHardwareConcurrency = navigator.hardwareConcurrency;
        Object.defineProperty(navigator, 'hardwareConcurrency', {
            get: function () {
                notify('FINGERPRINTING', {
                    method: 'navigator.hardwareConcurrency'
                });
                return originalHardwareConcurrency;
            }
        });

        // Device Memory
        if ('deviceMemory' in navigator) {
            let originalDeviceMemory = navigator.deviceMemory;
            Object.defineProperty(navigator, 'deviceMemory', {
                get: function () {
                    notify('FINGERPRINTING', {
                        method: 'navigator.deviceMemory'
                    });
                    return originalDeviceMemory;
                }
            });
        }
    }

    // --- 11. Clipboard (execCommand fallback) ---
    // Modern API is already handled, checking legacy
    if (document.execCommand) {
        const originalExecCommand = document.execCommand;
        document.execCommand = function (command) {
            if (command === 'copy' || command === 'cut' || command === 'paste') {
                notify('CLIPBOARD_ACCESS', {
                    method: 'execCommand',
                    details: command
                });
            }
            return originalExecCommand.apply(this, arguments);
        };
    }

    // Check periodically (imported constant would require build step, so keeping inline for now)
    setInterval(checkConsentGlobals, 2000); // TIMING.CONSENT_POLL_MS

})();
