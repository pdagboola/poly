/**
 * Polymarket Analytics API Client
 *
 * Single source for all API interactions with typed response contracts.
 * Only uses the new analytics endpoints - no legacy API references.
 *
 * Type definitions are shared with backend in src/types/analytics.js
 */

/**
 * @typedef {Object} AnalysisResult
 * @property {number} totalVolumeUsd - Total USD volume of all trades
 * @property {number} totalMarketsTraded - Total number of unique markets traded
 * @property {number} closedMarkets - Number of closed/resolved markets
 * @property {number} openMarkets - Number of currently open markets
 * @property {number} winRate - Win rate for closed markets (0.0 to 1.0)
 * @property {number} roi - ROI for closed markets (as decimal)
 * @property {number} realizedPnl - Total realized PnL from closed markets
 * @property {string[]} openMarketIds - Array of conditionIds for open markets
 */

/**
 * @typedef {Object} ApiResponse
 * @property {string} wallet - Wallet address analyzed
 * @property {Object} dateRange - Date range analyzed
 * @property {string} dateRange.start - Start date (YYYY-MM-DD)
 * @property {string} dateRange.end - End date (YYYY-MM-DD)
 * @property {number} dateRange.startTimestamp - Start timestamp (unix seconds)
 * @property {number} dateRange.endTimestamp - End timestamp (unix seconds)
 * @property {AnalysisResult} analysisResult - Core analytics results
 * @property {Object} details - Additional technical details (optional)
 * @property {Object} validation - Validation status
 * @property {boolean} validation.passed - Whether validation passed
 * @property {string} validation.timestamp - ISO timestamp of validation
 */

/**
 * @typedef {Object} WalletStatus
 * @property {string} wallet - Wallet address
 * @property {boolean} hasPositions - Whether wallet has active positions
 * @property {number} positionCount - Number of positions
 * @property {string} status - 'active' or 'inactive'
 */

/**
 * Polymarket Analytics API Client
 * Enforces typed contracts and validates responses
 */
class AnalyticsApiClient {
    constructor() {
        this.baseUrl = '';
    }

    /**
     * Analyze wallet trading performance
     * @param {string} walletAddress - Ethereum wallet address
     * @param {string} startDate - Start date (YYYY-MM-DD)
     * @param {string} endDate - End date (YYYY-MM-DD)
     * @returns {Promise<ApiResponse>} Typed analysis response
     */
    async analyzeWallet(walletAddress, startDate, endDate) {
        const url = `/api/analytics/${walletAddress}?startDate=${startDate}&endDate=${endDate}`;

        const response = await fetch(url);

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `Analysis failed: ${response.status}`);
        }

        const data = await response.json();

        // Validate response structure
        this.validateApiResponse(data);

        return data;
    }

    /**
     * Check if wallet has active positions
     * @param {string} walletAddress - Ethereum wallet address
     * @returns {Promise<WalletStatus>} Wallet status
     */
    async checkWalletStatus(walletAddress) {
        const url = `/api/analytics/${walletAddress}/status`;

        const response = await fetch(url);

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `Status check failed: ${response.status}`);
        }

        const data = await response.json();

        // Validate response structure
        this.validateWalletStatus(data);

        return data;
    }

    /**
     * Validate API response structure and types
     * @param {*} data - Response data to validate
     * @throws {Error} If validation fails
     */
    validateApiResponse(data) {
        // Required top-level fields
        const requiredFields = ['wallet', 'dateRange', 'analysisResult', 'validation'];
        for (const field of requiredFields) {
            if (!(field in data)) {
                throw new Error(`Invalid API response: missing field '${field}'`);
            }
        }

        // Validate dateRange
        if (!data.dateRange || typeof data.dateRange !== 'object') {
            throw new Error('Invalid API response: dateRange must be an object');
        }
        if (!data.dateRange.start || !data.dateRange.end) {
            throw new Error('Invalid API response: dateRange must have start and end dates');
        }

        // Validate analysisResult
        this.validateAnalysisResult(data.analysisResult);

        // Validate validation field
        if (!data.validation || typeof data.validation !== 'object') {
            throw new Error('Invalid API response: validation must be an object');
        }
        if (data.validation.passed !== true) {
            throw new Error('API response indicates validation failed');
        }
    }

    /**
     * Validate AnalysisResult structure and types
     * @param {*} result - AnalysisResult to validate
     * @throws {Error} If validation fails
     */
    validateAnalysisResult(result) {
        if (!result || typeof result !== 'object') {
            throw new Error('Invalid analysis result: must be an object');
        }

        // Required fields with type validation
        const validations = [
            { field: 'totalVolumeUsd', type: 'number', validator: (v) => v >= 0 },
            { field: 'totalMarketsTraded', type: 'number', validator: (v) => Number.isInteger(v) && v >= 0 },
            { field: 'closedMarkets', type: 'number', validator: (v) => Number.isInteger(v) && v >= 0 },
            { field: 'openMarkets', type: 'number', validator: (v) => Number.isInteger(v) && v >= 0 },
            { field: 'winRate', type: 'number', validator: (v) => v >= 0 && v <= 1 },
            { field: 'roi', type: 'number', validator: (v) => isFinite(v) },
            { field: 'realizedPnl', type: 'number', validator: (v) => isFinite(v) },
            { field: 'openMarketIds', type: 'array', validator: (v) => v.every(id => typeof id === 'string') }
        ];

        for (const { field, type, validator } of validations) {
            const value = result[field];

            if (value === undefined || value === null) {
                throw new Error(`Invalid analysis result: missing field '${field}'`);
            }

            if (type === 'number' && typeof value !== 'number') {
                throw new Error(`Invalid analysis result: '${field}' must be a number`);
            }

            if (type === 'array' && !Array.isArray(value)) {
                throw new Error(`Invalid analysis result: '${field}' must be an array`);
            }

            if (!validator(value)) {
                throw new Error(`Invalid analysis result: '${field}' value '${value}' failed validation`);
            }
        }

        // Cross-field validation
        if (result.openMarkets !== result.openMarketIds.length) {
            throw new Error('Invalid analysis result: openMarkets count doesn\'t match openMarketIds length');
        }
    }

    /**
     * Validate wallet status response
     * @param {*} data - Status data to validate
     * @throws {Error} If validation fails
     */
    validateWalletStatus(data) {
        const requiredFields = ['wallet', 'hasPositions', 'positionCount', 'status'];

        for (const field of requiredFields) {
            if (!(field in data)) {
                throw new Error(`Invalid wallet status: missing field '${field}'`);
            }
        }

        if (typeof data.hasPositions !== 'boolean') {
            throw new Error('Invalid wallet status: hasPositions must be boolean');
        }

        if (typeof data.positionCount !== 'number' || !Number.isInteger(data.positionCount) || data.positionCount < 0) {
            throw new Error('Invalid wallet status: positionCount must be non-negative integer');
        }

        if (typeof data.status !== 'string' || !['active', 'inactive'].includes(data.status)) {
            throw new Error('Invalid wallet status: status must be "active" or "inactive"');
        }
    }

    /**
     * Handle API errors consistently with categorized error types
     * @param {Error} error - Original error
     * @returns {Object} Error object with type and user-friendly message
     */
    handleApiError(error) {
        console.log('API Error:', error); // For debugging only

        // Network connectivity issues
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            return {
                type: 'network',
                title: 'Connection Problem',
                message: 'Unable to connect to the analytics service. Please check your internet connection and try again.',
                icon: '📡'
            };
        }

        // Server errors (5xx)
        if (error.message.includes('500') || error.message.includes('502') || error.message.includes('503') || error.message.includes('504')) {
            return {
                type: 'server',
                title: 'Service Unavailable',
                message: 'The analytics service is temporarily down. Please try again in a few minutes.',
                icon: '🔧'
            };
        }

        // Rate limiting (429)
        if (error.message.includes('429') || error.message.includes('rate limit') || error.message.includes('too many requests')) {
            return {
                type: 'rate_limit',
                title: 'Too Many Requests',
                message: 'You\'ve made too many requests. Please wait a moment before trying again.',
                icon: '⏱️'
            };
        }

        // Client errors (4xx) - validation or bad requests
        if (error.message.includes('400') || error.message.includes('Invalid wallet') || error.message.includes('Invalid input')) {
            return {
                type: 'validation',
                title: 'Invalid Request',
                message: 'The wallet address or date range provided is not valid. Please check your input and try again.',
                icon: '❌'
            };
        }

        // Not found (404) - wallet has no data
        if (error.message.includes('404') || error.message.includes('No data found') || error.message.includes('Empty activity')) {
            return {
                type: 'no_data',
                title: 'No Trading Activity',
                message: 'No trading activity was found for this wallet address in the selected date range. Try a different date range or wallet.',
                icon: '📭'
            };
        }

        // Partial data or incomplete results
        if (error.message.includes('partial') || error.message.includes('incomplete')) {
            return {
                type: 'partial_data',
                title: 'Incomplete Data',
                message: 'Some trading data could not be retrieved. The results shown may be incomplete.',
                icon: '⚠️'
            };
        }

        // Generic fallback - never expose raw error details
        return {
            type: 'unknown',
            title: 'Something Went Wrong',
            message: 'An unexpected error occurred while analyzing your data. Please try again.',
            icon: '🤔'
        };
    }
}

// Export singleton instance
const analyticsApi = new AnalyticsApiClient();

module.exports = analyticsApi;