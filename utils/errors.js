/**
 * PrivacyLens Error Classes
 * Custom error types for better error handling
 */

export class PrivacyLensError extends Error {
    constructor(message, code = 'UNKNOWN_ERROR') {
        super(message);
        this.name = 'PrivacyLensError';
        this.code = code;
        this.timestamp = Date.now();
    }
}

export class PermissionError extends PrivacyLensError {
    constructor(message, permission) {
        super(message, 'PERMISSION_ERROR');
        this.name = 'PermissionError';
        this.permission = permission;
    }
}

export class StorageError extends PrivacyLensError {
    constructor(message) {
        super(message, 'STORAGE_ERROR');
        this.name = 'StorageError';
    }
}

export class ValidationError extends PrivacyLensError {
    constructor(message, field) {
        super(message, 'VALIDATION_ERROR');
        this.name = 'ValidationError';
        this.field = field;
    }
}

export class NetworkError extends PrivacyLensError {
    constructor(message) {
        super(message, 'NETWORK_ERROR');
        this.name = 'NetworkError';
    }
}

export default {
    PrivacyLensError,
    PermissionError,
    StorageError,
    ValidationError,
    NetworkError
};
