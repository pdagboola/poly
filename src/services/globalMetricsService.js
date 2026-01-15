/**
 * PHASE 5 — GLOBAL METRICS AGGREGATION
 *
 * Compute user-level analytics from all phases.
 */

/**
 * @typedef {Object} GlobalMetrics
 * @property {number} totalVolume - Sum of |usdcSize| for all TRADE activities
 * @property {number} totalMarketsTraded - Count of distinct conditionIds with at least one TRADE
 * @property {number} roiClosedMarkets - ROI for closed markets only (realizedPnl / capitalDeployed)
 * @property {number} winRate - Win rate for closed markets (markets with realizedPnl > 0)
 * @property {number} unclosedPositionsCount - Number of open positions
 * @property {string[]} openConditionIds - Array of conditionIds for open markets
 */

/**
 * Compute global user-level metrics from all phases.
 *
 * @param {Object} allPhaseData - Combined data from all phases
 * @param {ActivityRecord[]} allPhaseData.activity - Raw activity records
 * @param {PositionRecord[]} allPhaseData.openPositions - Current open positions
 * @param {CapitalFlowResult[]} allPhaseData.capitalFlows - Capital flows per market
 * @param {MarketStateMap} allPhaseData.marketStateMap - Market state mapping
 * @returns {GlobalMetrics}
 */
function computeGlobalMetrics(allPhaseData) {
  const { activity, openPositions, capitalFlows, marketStateMap } = allPhaseData;

  console.log(`Phase 5: Computing global metrics from ${activity.length} activities, ${openPositions.length} positions, ${capitalFlows.length} markets`);

  // 1. Total Volume (USD) - Σ |usdcSize| where type === "TRADE"
  const totalVolume = computeTotalVolume(activity);

  // 2. Total Markets Traded - distinct conditionIds with at least one TRADE
  const totalMarketsTraded = computeTotalMarketsTraded(activity);

  // 3. ROI (Closed Markets Only)
  const roiClosedMarkets = computeROIClosedMarkets(capitalFlows, marketStateMap);

  // 4. Win Rate (Market-Based, Closed Markets Only)
  const winRate = computeWinRateClosedMarkets(capitalFlows, marketStateMap);

  // 5. Unclosed Positions
  const unclosedPositionsCount = openPositions.length;

  // Open conditionIds
  const openConditionIds = getOpenConditionIds(marketStateMap);

  console.log(`Phase 5: Global metrics computed successfully`);

  return {
    totalVolume,
    totalMarketsTraded,
    roiClosedMarkets,
    winRate,
    unclosedPositionsCount,
    openConditionIds
  };
}

/**
 * Compute total volume: Σ |usdcSize| for TRADE activities.
 *
 * @param {ActivityRecord[]} activities
 * @returns {number}
 */
function computeTotalVolume(activities) {
  return activities
    .filter(activity => activity.type === 'TRADE')
    .reduce((sum, activity) => sum + Math.abs(activity.usdcSize || 0), 0);
}

/**
 * Count distinct conditionIds with at least one TRADE activity.
 *
 * @param {ActivityRecord[]} activities
 * @returns {number}
 */
function computeTotalMarketsTraded(activities) {
  const tradeConditionIds = new Set();

  activities
    .filter(activity => activity.type === 'TRADE' && activity.conditionId)
    .forEach(activity => tradeConditionIds.add(activity.conditionId));

  return tradeConditionIds.size;
}

/**
 * Compute ROI for closed markets only.
 * Formula: Σ(realizedPnl for closed markets) / Σ(capitalDeployed for closed markets)
 * Excludes markets with zero capitalDeployed.
 *
 * @param {CapitalFlowResult[]} capitalFlows
 * @param {MarketStateMap} marketStateMap
 * @returns {number} ROI as decimal (e.g., 0.15 for 15%)
 */
function computeROIClosedMarkets(capitalFlows, marketStateMap) {
  let totalRealizedPnl = 0;
  let totalCapitalDeployed = 0;

  for (const flow of capitalFlows) {
    const marketState = marketStateMap[flow.conditionId];

    // Only include closed markets
    if (marketState === 'CLOSED') {
      totalRealizedPnl += flow.realizedPnl;
      totalCapitalDeployed += flow.capitalDeployed;
    }
  }

  // Exclude markets with zero capital deployed to avoid division by zero
  if (totalCapitalDeployed === 0) {
    return 0;
  }

  return totalRealizedPnl / totalCapitalDeployed;
}

/**
 * Compute win rate for closed markets only.
 * Formula: number of winning closed markets / total closed markets
 * A market is a win if realizedPnl > 0.
 *
 * @param {CapitalFlowResult[]} capitalFlows
 * @param {MarketStateMap} marketStateMap
 * @returns {number} Win rate as decimal (e.g., 0.6 for 60%)
 */
function computeWinRateClosedMarkets(capitalFlows, marketStateMap) {
  let winningMarkets = 0;
  let totalClosedMarkets = 0;

  for (const flow of capitalFlows) {
    const marketState = marketStateMap[flow.conditionId];

    // Only count closed markets
    if (marketState === 'CLOSED') {
      totalClosedMarkets++;
      if (flow.realizedPnl > 0) {
        winningMarkets++;
      }
    }
  }

  if (totalClosedMarkets === 0) {
    return 0;
  }

  return winningMarkets / totalClosedMarkets;
}

/**
 * Get array of conditionIds for open markets.
 *
 * @param {MarketStateMap} marketStateMap
 * @returns {string[]}
 */
function getOpenConditionIds(marketStateMap) {
  return Object.entries(marketStateMap)
    .filter(([conditionId, state]) => state === 'OPEN')
    .map(([conditionId, state]) => conditionId);
}

module.exports = {
  computeGlobalMetrics,
  computeTotalVolume,
  computeTotalMarketsTraded,
  computeROIClosedMarkets,
  computeWinRateClosedMarkets,
  getOpenConditionIds
};