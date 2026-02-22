/**
 * PrivacyLens Affiliate Scanner (Cookie Guard Module)
 * Scans DOM for affiliate links and highlights them with network identification.
 */

(() => {
    const TIMING = {
        DEBOUNCE_SCAN_MS: 500
    };

    // Comprehensive Network List (Synced with RuleEngine roughly)
    const AFFILIATE_DATA = [
        { name: 'Amazon', regex: /amazon\.com.*[?&](tag|ascsubtag)=|amzn\.to/ },
        { name: 'AWIN', regex: /awin1\.com|zenid\.net|[?&]awc=/ },
        { name: 'CJ', regex: /anrdoezrs\.net|cj\.com|[?&]cjevent=/ },
        { name: 'Rakuten', regex: /click\.linksynergy\.com|rakuten\.com|[?&]ranMID=/ },
        { name: 'Impact', regex: /impactradius\.com|[?&]irclickid=/ },
        { name: 'ShareASale', regex: /shareasale\.com|[?&]sscid=/ },
        { name: 'Skimlinks', regex: /skimlinks\.com/ },
        { name: 'VigLink', regex: /vglnk\.com/ },
        { name: 'Pepperjam', regex: /pjn\.com|[?&]clickId=/ },
        { name: 'Google Ads', regex: /[?&]gclid=/ },
        { name: 'Facebook', regex: /[?&]fbclid=/ }
    ];

    // URL Parameter patterns
    const URL_PARAMS = [
        { name: 'Amazon', regex: /[?&](tag|ascsubtag|amzn_id)=/ },
        { name: 'Google Ads', regex: /[?&]gclid=/ },
        { name: 'Facebook', regex: /[?&]fbclid=/ },
        { name: 'AWIN', regex: /[?&]awc=/ },
        { name: 'CJ', regex: /[?&]cjevent=/ },
        { name: 'Rakuten', regex: /[?&]ranMID=/ },
        { name: 'Impact', regex: /[?&]irclickid=/ },
        { name: 'ShareASale', regex: /[?&]sscid=/ },
        { name: 'Pepperjam', regex: /[?&]clickId=/ },
        { name: 'Microsoft Ads', regex: /[?&]msclkid=/ }
    ];

    // Known Affiliate Cookies
    const AFFILIATE_COOKIES = [
        { name: 'AWIN', regex: /awc/ },
        { name: 'CJ', regex: /cje/ },
        { name: 'Rakuten', regex: /ranMID/ },
        { name: 'Impact', regex: /irclickid/ },
        { name: 'ShareASale', regex: /sscid/ }
    ];

    function scanCurrentURL() {
        const href = window.location.href;
        URL_PARAMS.forEach(param => {
            if (param.regex.test(href)) {
                reportTracking("URL_PARAMETER", param.name, "Affiliate tracking parameter detected in URL");
            }
        });
    }

    function scanCookies() {
        try {
            // Simple scan of observable cookies
            if (!document.cookie) return; // Guard against null/empty

            const cookies = document.cookie.split(';');
            cookies.forEach(cookie => {
                const [name] = cookie.trim().split('=');
                AFFILIATE_COOKIES.forEach(ac => {
                    if (ac.regex.test(name)) {
                        reportTracking("COOKIE", ac.name, "Affiliate tracking cookie detected");
                    }
                });
            });
        } catch (e) {
            // Ignore SecurityError in sandboxed iframes
        }
    }

    function reportTracking(method, network, description) {
        if (!chrome.runtime?.id) return;

        // Debounce/Dedup logic could go here, but background handles duplicates reasonably well
        chrome.runtime.sendMessage({
            type: "AFFILIATE_TRACKING_DETECTED",
            payload: {
                network: network,
                method: method,
                description: description
            }
        });
    }

    function scanLinks() {
        const links = document.querySelectorAll('a[href]:not([data-privacylens-scanned])');

        links.forEach(link => {
            link.setAttribute('data-privacylens-scanned', 'true'); // Prevent re-scan
            const href = link.href;

            // Check against patterns
            const matchedNetwork = AFFILIATE_DATA.find(net => net.regex.test(href));

            if (matchedNetwork) {
                highlightLink(link, matchedNetwork.name);

                // Notify background
                chrome.runtime.sendMessage({
                    type: "AFFILIATE_LINK_FOUND",
                    payload: {
                        network: matchedNetwork.name,
                        url: href
                    }
                });
            }
        });
    }

    function highlightLink(element, networkName) {
        // 1. Visual Border
        element.style.outline = "2px dashed #f87171"; // Red dashed
        element.style.outlineOffset = "2px";
        element.style.borderRadius = "2px";

        // 2. Icon / Tooltip (injected into DOM specially)
        const badge = document.createElement('span');
        badge.textContent = `🛡️ ${networkName}`;
        badge.style.position = "absolute";
        badge.style.background = "#dc2626";
        badge.style.color = "white";
        badge.style.fontSize = "10px";
        badge.style.padding = "2px 4px";
        badge.style.borderRadius = "4px";
        badge.style.zIndex = "99999";
        badge.style.pointerEvents = "none";
        badge.style.whiteSpace = "nowrap";
        badge.style.fontWeight = "bold";

        // Positioning logic
        element.title = `PrivacyLens: ${networkName} Affiliate Link`;

        // Check if it contains an image
        const img = element.querySelector('img');
        if (img) {
            img.style.border = "3px solid #f87171";
        }
    }

    // Optimization: Debounce/Throttle
    let timeout;
    function onDomKeyChange() {
        clearTimeout(timeout);
        timeout = setTimeout(scanLinks, TIMING.DEBOUNCE_SCAN_MS);
    }

    // Init
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            scanLinks();
            scanCurrentURL();
            scanCookies();
            observe();
        });
    } else {
        scanLinks();
        scanCurrentURL();
        scanCookies();
        observe();
    }

    function observe() {
        const observer = new MutationObserver((mutations) => {
            // Detect if nodes added
            const hasNodes = mutations.some(m => m.addedNodes.length > 0);
            if (hasNodes) onDomKeyChange();
        });
        observer.observe(document.body, { childList: true, subtree: true });

        // Cleanup
        window.addEventListener('unload', () => {
            observer.disconnect();
            clearTimeout(timeout);
        });
    }
})();
