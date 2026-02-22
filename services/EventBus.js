/**
 * PrivacyLens Event Bus
 * Real-time event distribution system for UI updates
 */

export class EventBus {
    static listeners = new Map();

    /**
     * Subscribe to an event type
     * @param {string} eventType - Event type to listen for
     * @param {Function} callback - Callback function
     * @returns {Function} Unsubscribe function
     */
    static subscribe(eventType, callback) {
        if (!this.listeners.has(eventType)) {
            this.listeners.set(eventType, new Set());
        }

        this.listeners.get(eventType).add(callback);

        // Return unsubscribe function
        return () => {
            const callbacks = this.listeners.get(eventType);
            if (callbacks) {
                callbacks.delete(callback);
            }
        };
    }

    /**
     * Publish an event to all subscribers
     * @param {string} eventType - Event type
     * @param {*} data - Event data
     */
    static publish(eventType, data) {
        const callbacks = this.listeners.get(eventType);
        if (callbacks) {
            callbacks.forEach(callback => {
                try {
                    const result = callback(data);
                    if (result instanceof Promise) {
                        result.catch(error => {
                            console.error(`EventBus async callback error for ${eventType}:`, error);
                        });
                    }
                } catch (error) {
                    console.error(`EventBus callback error for ${eventType}:`, error);
                }
            });
        }

        // Also broadcast to other contexts via chrome.runtime
        this.broadcastToOtherContexts(eventType, data);
    }

    /**
     * Broadcast event to other extension contexts
     * @param {string} eventType - Event type
     * @param {*} data - Event data
     */
    static broadcastToOtherContexts(eventType, data) {
        if (chrome.runtime?.id) {
            try {
                void chrome.runtime.sendMessage({
                    type: 'EVENTBUS_BROADCAST',
                    eventType,
                    data
                }).catch(() => {
                    // Ignore "Receiving end does not exist" when no UI is open
                });
            } catch (error) {
                // Context may be invalidated, ignore
            }
        }
    }

    /**
     * Initialize EventBus listener for cross-context events
     */
    static init() {
        if (chrome.runtime?.onMessage) {
            chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
                if (message.type === 'EVENTBUS_BROADCAST') {
                    // Re-publish locally (but don't re-broadcast to avoid loops)
                    const callbacks = this.listeners.get(message.eventType);
                    if (callbacks) {
                        callbacks.forEach(callback => {
                            try {
                                callback(message.data);
                            } catch (error) {
                                console.error(`EventBus callback error:`, error);
                            }
                        });
                    }
                }
            });
        }
    }

    /**
     * Clear all listeners
     */
    static clear() {
        this.listeners.clear();
    }

    /**
     * Get subscriber count for an event type
     * @param {string} eventType - Event type
     * @returns {number} Number of subscribers
     */
    static getSubscriberCount(eventType) {
        return this.listeners.get(eventType)?.size || 0;
    }
}

// Auto-initialize
EventBus.init();

export default EventBus;
