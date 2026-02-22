/**
 * PrivacyLens Privacy Controls
 * Handles optional privacy hardening features.
 * - Block 3rd party cookies (via chrome.privacy)
 * - Strip tracking params (via DNR rules - dynamic)
 */

import StorageManager from '../utils/storageManager.js';

const PrivacyControls = {
    async setThirdPartyCookies(allow) {
        // Requires 'privacy' permission
        const hasPermission = await chrome.permissions.contains({ permissions: ['privacy'] });
        if (!hasPermission) {
            console.warn("Privacy permission missing for 3rd party cookie control");
            return false;
        }

        chrome.privacy.websites.thirdPartyCookiesAllowed.set({ value: allow });
        await StorageManager.set('setting_3rdPartyCookies', allow);
        return true;
    },

    async enableTrackingParamStripping(enable) {
        // Requires 'declarativeNetRequest' permission
        const hasPermission = await chrome.permissions.contains({ permissions: ['declarativeNetRequest'] });
        if (!hasPermission) {
            console.warn("DNR permission missing for param stripping");
            return false;
        }

        const ruleId = 1;
        if (enable) {
            // Add dynamic rule to remove common tracking params
            const rules = [
                {
                    id: ruleId,
                    priority: 1,
                    action: {
                        type: "redirect",
                        redirect: {
                            transform: {
                                queryTransform: {
                                    removeParams: ["utm_source", "utm_medium", "utm_campaign", "gclid", "fbclid"]
                                }
                            }
                        }
                    },
                    condition: {
                        urlFilter: "*",
                        resourceTypes: ["main_frame"]
                    }
                }
            ];
            await chrome.declarativeNetRequest.updateDynamicRules({
                removeRuleIds: [ruleId], // Clean up first
                addRules: rules
            });
        } else {
            await chrome.declarativeNetRequest.updateDynamicRules({
                removeRuleIds: [ruleId]
            });
        }
        await StorageManager.set('setting_stripTrackingParams', enable);
        return true;
    }
};

export default PrivacyControls;
