/**
 * PHASE 3 — MARKET STATE DETERMINATION
 *
 * Determine whether each traded market is open or closed.
 */

/**
 * @typedef {'OPEN' | 'CLOSED'} MarketState
 */

/**
 * @typedef {Object.<string, MarketState>} MarketStateMap
 */

/**
 * Determine market states based on doc-faithful rules.
 *
 * Rules:
 * - A market is OPEN if its conditionId appears in /positions (OpenMarketSet)
 * - A market is CLOSED if it appears in /activity AND does not appear in /positions
 *
 * ⚠️ Do not infer closure from REDEEM alone.
 *
 * @param {Object} phase2Data - Output from Phase 2 normalization
 * @param {Object} phase2Data.marketActivityMap - MarketActivityMap from Phase 2
 * @param {Set<string>} phase2Data.openMarketSet - OpenMarketSet from Phase 2
 * @returns {MarketStateMap} Map of conditionId to market state
 */
function determineMarketStates(phase2Data) {
  const { marketActivityMap, openMarketSet } = phase2Data;

  console.log(`Phase 3: Determining market states for ${Object.keys(marketActivityMap).length} markets with ${openMarketSet.size} open positions`);

  const marketStateMap = {};

  // Get all conditionIds that appear in activity
  const activityConditionIds = new Set(Object.keys(marketActivityMap));

  console.log(`Phase 3: Found ${activityConditionIds.size} unique conditionIds in activity data, ${openMarketSet.size} open positions`);

  // Determine state for each market that appears in activity
  for (const conditionId of activityConditionIds) {
    if (openMarketSet.has(conditionId)) {
      // Rule: OPEN if conditionId appears in /positions
      marketStateMap[conditionId] = 'OPEN';
    } else {
      // Rule: CLOSED if appears in /activity AND does not appear in /positions
      marketStateMap[conditionId] = 'CLOSED';
    }
  }

  // Count states for logging
  const openCount = Object.values(marketStateMap).filter(state => state === 'OPEN').length;
  const closedCount = Object.values(marketStateMap).filter(state => state === 'CLOSED').length;

  console.log(`Phase 3: Determined ${openCount} OPEN markets and ${closedCount} CLOSED markets`);

  return marketStateMap;
}

/**
 * Get all conditionIds that are currently open.
 *
 * @param {MarketStateMap} marketStateMap
 * @returns {string[]} Array of open conditionIds
 */
function getOpenMarkets(marketStateMap) {
  return Object.entries(marketStateMap)
    .filter(([_, state]) => state === 'OPEN')
    .map(([conditionId, _]) => conditionId);
}

/**
 * Get all conditionIds that are currently closed.
 *
 * @param {MarketStateMap} marketStateMap
 * @returns {string[]} Array of closed conditionIds
 */
function getClosedMarkets(marketStateMap) {
  return Object.entries(marketStateMap)
    .filter(([_, state]) => state === 'CLOSED')
    .map(([conditionId, _]) => conditionId);
}

/**
 * Check if a specific market is open.
 *
 * @param {MarketStateMap} marketStateMap
 * @param {string} conditionId
 * @returns {boolean} True if market is open
 */
function isMarketOpen(marketStateMap, conditionId) {
  return marketStateMap[conditionId] === 'OPEN';
}

/**
 * Check if a specific market is closed.
 *
 * @param {MarketStateMap} marketStateMap
 * @param {string} conditionId
 * @returns {boolean} True if market is closed
 */
function isMarketClosed(marketStateMap, conditionId) {
  return marketStateMap[conditionId] === 'CLOSED';
}

module.exports = {
  determineMarketStates,
  getOpenMarkets,
  getClosedMarkets,
  isMarketOpen,
  isMarketClosed
};