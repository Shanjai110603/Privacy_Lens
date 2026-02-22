/**
 * PrivacyLens Permission Service
 * Manages extension permissions and requests
 */

import { PermissionError } from '../utils/errors.js';

export class PermissionService {
    /**
     * Check if a permission is granted
     * @param {string} permission - Permission to check
     * @returns {Promise<boolean>} True if granted
     */
    static async hasPermission(permission) {
        try {
            return await chrome.permissions.contains({ permissions: [permission] });
        } catch (error) {
            console.error(`Failed to check permission ${permission}:`, error);
            return false;
        }
    }

    /**
     * Ensure a permission is granted, throw if not
     * @param {string} permission - Required permission
     * @throws {PermissionError} If permission not granted
     */
    static async ensurePermission(permission) {
        const has = await this.hasPermission(permission);
        if (!has) {
            throw new PermissionError(
                `Missing required permission: ${permission}`,
                permission
            );
        }
    }

    /**
     * Request an optional permission
     * @param {string} permission - Permission to request
     * @returns {Promise<boolean>} True if granted
     */
    static async requestPermission(permission) {
        try {
            return await chrome.permissions.request({ permissions: [permission] });
        } catch (error) {
            console.error(`Failed to request permission ${permission}:`, error);
            return false;
        }
    }

    /**
     * Remove an optional permission
     * @param {string} permission - Permission to remove
     * @returns {Promise<boolean>} True if removed
     */
    static async removePermission(permission) {
        try {
            return await chrome.permissions.remove({ permissions: [permission] });
        } catch (error) {
            console.error(`Failed to remove permission ${permission}:`, error);
            return false;
        }
    }

    /**
     * Get all granted permissions
     * @returns {Promise<object>} Permissions object
     */
    static async getAllPermissions() {
        try {
            return await chrome.permissions.getAll();
        } catch (error) {
            console.error('Failed to get permissions:', error);
            return { permissions: [], origins: [] };
        }
    }

    /**
     * Check if multiple permissions are granted
     * @param {Array<string>} permissions - Permissions to check
     * @returns {Promise<object>} Map of permission to boolean
     */
    static async checkMultiple(permissions) {
        const results = {};
        for (const permission of permissions) {
            results[permission] = await this.hasPermission(permission);
        }
        return results;
    }
}

export default PermissionService;
