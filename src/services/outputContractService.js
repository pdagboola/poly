/**
 * PHASE 8 — OUTPUT CONTRACT
 *
 * Standardized output format for complete analytics results.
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
 * Create standardized AnalysisResult from all phase outputs.
 *
 * @param {Object} allPhaseResults - Results from all completed phases
 * @param {Object} allPhaseResults.phase1Data - Phase 1 data ingestion results
 * @param {Object} allPhaseResults.phase2Data - Phase 2 normalization results
 * @param {Object} allPhaseResults.marketStateMap - Phase 3 market state results
 * @param {CapitalFlowResult[]} allPhaseResults.capitalFlows - Phase 4 capital flow results
 * @param {GlobalMetrics} allPhaseResults.globalMetrics - Phase 5 global metrics
 * @param {PnLPoint[]} allPhaseResults.pnlSeries - Phase 6 profit over time results
 * @returns {AnalysisResult} Standardized analytics output
 */
function createAnalysisResult(allPhaseResults) {
  const {
    globalMetrics,
    marketStateMap,
    capitalFlows
  } = allPhaseResults;

  // Extract required fields from global metrics
  const totalVolumeUsd = Math.round(globalMetrics.totalVolume * 100) / 100;
  const totalMarketsTraded = globalMetrics.totalMarketsTraded;

  // Calculate market counts from market state map
  const closedMarkets = Object.values(marketStateMap).filter(state => state === 'CLOSED').length;
  const openMarkets = Object.values(marketStateMap).filter(state => state === 'OPEN').length;

  // Win rate and ROI from global metrics
  const winRate = Math.round(globalMetrics.winRate * 10000) / 10000; // 4 decimal precision
  const roi = Math.round(globalMetrics.roiClosedMarkets * 10000) / 10000;

  // Realized PnL from capital flows (closed markets only)
  const realizedPnl = capitalFlows
    .filter(flow => marketStateMap[flow.conditionId] === 'CLOSED')
    .reduce((sum, flow) => sum + flow.realizedPnl, 0);
  const roundedRealizedPnl = Math.round(realizedPnl * 100) / 100;

  // Open market IDs
  const openMarketIds = Object.entries(marketStateMap)
    .filter(([conditionId, state]) => state === 'OPEN')
    .map(([conditionId, state]) => conditionId)
    .sort(); // Deterministic ordering

  return {
    totalVolumeUsd,
    totalMarketsTraded,
    closedMarkets,
    openMarkets,
    winRate,
    roi,
    realizedPnl: roundedRealizedPnl,
    openMarketIds
  };
}

/**
 * Validate that AnalysisResult conforms to the contract.
 *
 * @param {AnalysisResult} result - Result to validate
 * @returns {boolean} True if valid
 * @throws {Error} If validation fails
 */
function validateAnalysisResult(result) {
  const requiredFields = [
    'totalVolumeUsd', 'totalMarketsTraded', 'closedMarkets', 'openMarkets',
    'winRate', 'roi', 'realizedPnl', 'openMarketIds'
  ];

  // Check all required fields exist
  for (const field of requiredFields) {
    if (!(field in result)) {
      throw new Error(`OUTPUT_CONTRACT: Missing required field: ${field}`);
    }
  }

  // Validate field types and ranges
  if (typeof result.totalVolumeUsd !== 'number' || !isFinite(result.totalVolumeUsd) || result.totalVolumeUsd < 0) {
    throw new Error(`OUTPUT_CONTRACT: totalVolumeUsd must be a non-negative finite number. Got: ${result.totalVolumeUsd}`);
  }

  if (typeof result.totalMarketsTraded !== 'number' || !Number.isInteger(result.totalMarketsTraded) || result.totalMarketsTraded < 0) {
    throw new Error(`OUTPUT_CONTRACT: totalMarketsTraded must be a non-negative integer. Got: ${result.totalMarketsTraded}`);
  }

  if (typeof result.closedMarkets !== 'number' || !Number.isInteger(result.closedMarkets) || result.closedMarkets < 0) {
    throw new Error(`OUTPUT_CONTRACT: closedMarkets must be a non-negative integer. Got: ${result.closedMarkets}`);
  }

  if (typeof result.openMarkets !== 'number' || !Number.isInteger(result.openMarkets) || result.openMarkets < 0) {
    throw new Error(`OUTPUT_CONTRACT: openMarkets must be a non-negative integer. Got: ${result.openMarkets}`);
  }

  if (typeof result.winRate !== 'number' || !isFinite(result.winRate) || result.winRate < 0 || result.winRate > 1) {
    throw new Error(`OUTPUT_CONTRACT: winRate must be a number between 0 and 1. Got: ${result.winRate}`);
  }

  if (typeof result.roi !== 'number' || !isFinite(result.roi)) {
    throw new Error(`OUTPUT_CONTRACT: roi must be a finite number. Got: ${result.roi}`);
  }

  if (typeof result.realizedPnl !== 'number' || !isFinite(result.realizedPnl)) {
    throw new Error(`OUTPUT_CONTRACT: realizedPnl must be a finite number. Got: ${result.realizedPnl}`);
  }

  if (!Array.isArray(result.openMarketIds)) {
    throw new Error(`OUTPUT_CONTRACT: openMarketIds must be an array. Got: ${typeof result.openMarketIds}`);
  }

  // Validate openMarketIds contains valid strings
  for (let i = 0; i < result.openMarketIds.length; i++) {
    if (typeof result.openMarketIds[i] !== 'string') {
      throw new Error(`OUTPUT_CONTRACT: openMarketIds[${i}] must be a string. Got: ${typeof result.openMarketIds[i]}`);
    }
  }

  // Validate consistency between counts and arrays
  if (result.openMarkets !== result.openMarketIds.length) {
    throw new Error(`OUTPUT_CONTRACT: openMarkets count (${result.openMarkets}) doesn't match openMarketIds length (${result.openMarketIds.length})`);
  }

  return true;
}

/**
 * Format AnalysisResult for human-readable display.
 *
 * @param {AnalysisResult} result - Analysis result to format
 * @returns {string} Formatted output
 */
function formatAnalysisResult(result) {
  return `
📊 POLYMARKET ANALYSIS RESULT
═══════════════════════════════════════════════════════════════

💰 Total Volume: $${result.totalVolumeUsd.toLocaleString()}
🏪 Markets Traded: ${result.totalMarketsTraded}
🔒 Closed Markets: ${result.closedMarkets}
🔓 Open Markets: ${result.openMarkets}

📈 Win Rate: ${(result.winRate * 100).toFixed(1)}%
💹 ROI: ${(result.roi * 100).toFixed(2)}%
💵 Realized PnL: ${result.realizedPnl >= 0 ? '📈' : '📉'} $${result.realizedPnl.toFixed(2)}

🏷️  Open Market IDs (${result.openMarketIds.length}):
${result.openMarketIds.length > 0
    ? result.openMarketIds.map(id => `   • ${id}`).join('\n')
    : '   (none)'}

═══════════════════════════════════════════════════════════════
`;
}

module.exports = {
  createAnalysisResult,
  validateAnalysisResult,
  formatAnalysisResult
};