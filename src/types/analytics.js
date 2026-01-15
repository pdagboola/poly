/**
 * Shared Type Definitions for Polymarket Analytics
 * 
 * Single source of truth for API response shapes.
 * Used by both backend (controllers) and frontend (apiClient).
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
 * @typedef {Object} ErrorResponse
 * @property {string} error - Error type/category
 * @property {string} message - User-friendly error message
 */

module.exports = {
  AnalysisResult: null, // Type placeholder
  ApiResponse: null,   // Type placeholder
  WalletStatus: null,  // Type placeholder
  ErrorResponse: null  // Type placeholder
};
