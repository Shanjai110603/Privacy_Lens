/**
 * Storage Migration Script
 * Consolidates old www. prefixed domain keys into normalized keys
 * Run this once to fix existing data
 */

import { normalizeDomain } from '../utils/helpers.js';

export async function migrateOldDomainKeys() {
    console.log('PrivacyLens: Starting storage migration...');

    try {
        // Get all storage keys
        const allData = await new Promise(resolve => {
            chrome.storage.local.get(null, resolve);
        });

        const migrations = [];
        const keysToRemove = [];

        // Find all logs_www.* keys
        for (const key in allData) {
            if (key.startsWith('logs_www.')) {
                const oldDomain = key.replace('logs_', '');
                const normalizedDomain = normalizeDomain(oldDomain);
                const newKey = `logs_${normalizedDomain}`;

                // If the new key already exists, merge the data
                const existingData = allData[newKey] || [];
                const oldData = allData[key] || [];

                // Merge and deduplicate by timestamp
                const merged = [...existingData, ...oldData];
                const uniqueData = Array.from(
                    new Map(merged.map(item => [item.timestamp, item])).values()
                );

                console.log(`Migrating ${key} → ${newKey} (${oldData.length} events)`);

                migrations.push({ [newKey]: uniqueData });
                keysToRemove.push(key);
            }

            // Also migrate consent and other domain-specific keys with www.
            if (key.startsWith('consent_meta_www.') || key.startsWith('consent_status_www.')) {
                const oldDomain = key.replace(/^(consent_meta_|consent_status_)/, '');
                const normalizedDomain = normalizeDomain(oldDomain);
                const prefix = key.startsWith('consent_meta_') ? 'consent_meta_' : 'consent_status_';
                const newKey = prefix + normalizedDomain;

                migrations.push({ [newKey]: allData[key] });
                keysToRemove.push(key);
            }
        }

        // Apply migrations
        if (migrations.length > 0) {
            for (const migration of migrations) {
                await new Promise(resolve => {
                    chrome.storage.local.set(migration, resolve);
                });
            }

            // Remove old keys
            await new Promise(resolve => {
                chrome.storage.local.remove(keysToRemove, resolve);
            });

            console.log(`PrivacyLens: Migration complete. Migrated ${migrations.length} keys, removed ${keysToRemove.length} old keys.`);
        } else {
            console.log('PrivacyLens: No migration needed.');
        }

        // Set migration flag so we don't run this again
        await new Promise(resolve => {
            chrome.storage.local.set({ _migration_v1_done: true }, resolve);
        });

    } catch (error) {
        console.error('PrivacyLens: Migration failed:', error);
    }
}
