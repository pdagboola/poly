/**
 * PHASE 4 — CAPITAL FLOW CALCULATION (PER MARKET)
 *
 * Compute deployed capital, returned capital, and realized PnL per market.
 */

/**
 * @typedef {Object} CapitalFlowResult
 * @property {string} conditionId
 * @property {number} capitalDeployed - Net capital deployed (BUY - SELL)
 * @property {number} capitalReturned - Sum of usdcSize for REDEEM activities
 * @property {number} realizedPnl - capitalReturned - capitalDeployed (only meaningful for closed markets)
 */

/**
 * Compute capital flows for all markets in the activity map.
 *
 * @param {Object} phase2Data - Output from Phase 2 normalization
 * @param {Object} phase2Data.marketActivityMap - MarketActivityMap from Phase 2
 * @returns {CapitalFlowResult[]} Array of capital flow results for each market
 */
function computeCapitalFlows(phase2Data) {
  const { marketActivityMap } = phase2Data;

  console.log(`Phase 4: Computing capital flows for ${Object.keys(marketActivityMap).length} markets`);

  const results = [];

  for (const [conditionId, marketData] of Object.entries(marketActivityMap)) {
    const capitalFlow = computeMarketCapitalFlow(conditionId, marketData);
    results.push(capitalFlow);
  }

  // Sort by conditionId for deterministic output
  results.sort((a, b) => a.conditionId.localeCompare(b.conditionId));

  console.log(`Phase 4: Computed capital flows for ${results.length} markets`);

  return results;
}

/**
 * Compute capital flow metrics for a single market.
 *
 * Rules:
 * - Capital Deployed: Net capital deployed = BUY - SELL (current position value)
 * - Capital Returned: Sum of usdcSize where type === "REDEEM" (redemption payouts)
 * - Realized PnL: capitalReturned - capitalDeployed
 *
 * Partial exits are aggregated - multiple BUYs and SELLs are netted together.
 * Only final net PnL determines outcome.
 *
 * @param {string} conditionId
 * @param {Object} marketData - {trades: ActivityRecord[], redeems: ActivityRecord[], other: ActivityRecord[]}
 * @returns {CapitalFlowResult}
 */
function computeMarketCapitalFlow(conditionId, marketData) {
  let buyAmount = 0;    // Total BUY trade amounts
  let sellAmount = 0;   // Total SELL trade amounts
  let redeemAmount = 0; // Total REDEEM amounts

  // Process TRADE activities
  for (const trade of marketData.trades) {
    const amount = parseFloat(trade.usdcSize) || 0;

    if (trade.side === 'BUY') {
      buyAmount += amount;
    } else if (trade.side === 'SELL') {
      sellAmount += amount;
    } else {
      // Unknown side - log but don't count
      console.warn(`Phase 4: Unknown trade side '${trade.side}' for conditionId ${conditionId}, amount: ${amount}`);
    }
  }

  // Process REDEEM activities
  for (const redeem of marketData.redeems) {
    const amount = parseFloat(redeem.usdcSize) || 0;
    redeemAmount += amount;
  }

  // Net capital deployed = BUY - SELL (represents current position value)
  const capitalDeployed = buyAmount - sellAmount;

  // Capital returned = REDEEM payouts (only from resolved markets)
  const capitalReturned = redeemAmount;

  const realizedPnl = capitalReturned - capitalDeployed;

  return {
    conditionId,
    capitalDeployed: roundToDecimal(capitalDeployed, 4),
    capitalReturned: roundToDecimal(capitalReturned, 4),
    realizedPnl: roundToDecimal(realizedPnl, 4)
  };
}

/**
 * Get capital flow for a specific market.
 *
 * @param {string} conditionId
 * @param {CapitalFlowResult[]} capitalFlows
 * @returns {CapitalFlowResult|null}
 */
function getMarketCapitalFlow(conditionId, capitalFlows) {
  return capitalFlows.find(flow => flow.conditionId === conditionId) || null;
}

/**
 * Get total capital deployed across all markets.
 *
 * @param {CapitalFlowResult[]} capitalFlows
 * @returns {number}
 */
function getTotalCapitalDeployed(capitalFlows) {
  return capitalFlows.reduce((sum, flow) => sum + flow.capitalDeployed, 0);
}

/**
 * Get total capital returned across all markets.
 *
 * @param {CapitalFlowResult[]} capitalFlows
 * @returns {number}
 */
function getTotalCapitalReturned(capitalFlows) {
  return capitalFlows.reduce((sum, flow) => sum + flow.capitalReturned, 0);
}

/**
 * Get total realized PnL across all markets.
 *
 * @param {CapitalFlowResult[]} capitalFlows
 * @returns {number}
 */
function getTotalRealizedPnl(capitalFlows) {
  return capitalFlows.reduce((sum, flow) => sum + flow.realizedPnl, 0);
}

/**
 * Get markets with positive realized PnL (wins).
 *
 * @param {CapitalFlowResult[]} capitalFlows
 * @returns {CapitalFlowResult[]}
 */
function getWinningMarkets(capitalFlows) {
  return capitalFlows.filter(flow => flow.realizedPnl > 0);
}

/**
 * Get markets with negative realized PnL (losses).
 *
 * @param {CapitalFlowResult[]} capitalFlows
 * @returns {CapitalFlowResult[]}
 */
function getLosingMarkets(capitalFlows) {
  return capitalFlows.filter(flow => flow.realizedPnl < 0);
}

/**
 * Get markets with zero realized PnL (break even).
 *
 * @param {CapitalFlowResult[]} capitalFlows
 * @returns {CapitalFlowResult[]}
 */
function getBreakEvenMarkets(capitalFlows) {
  return capitalFlows.filter(flow => flow.realizedPnl === 0);
}

/**
 * Compute corrected totals separating realized vs unrealized positions.
 * Realized metrics only include closed markets with actual redemption returns.
 * Unrealized positions are open markets with capital still deployed.
 *
 * @param {CapitalFlowResult[]} capitalFlows
 * @param {MarketStateMap} marketStateMap
 * @returns {Object}
 */
function computeRealizedVsUnrealizedTotals(capitalFlows, marketStateMap) {
  let totalRealizedPnl = 0;
  let totalCapitalReturned = 0;
  let totalUnrealizedPositionValue = 0;

  for (const flow of capitalFlows) {
    const marketState = marketStateMap[flow.conditionId];

    if (marketState === 'CLOSED') {
      // Closed markets contribute to realized P&L (only from redemptions)
      totalRealizedPnl += flow.realizedPnl; // This is capitalReturned - capitalDeployed for closed markets
      totalCapitalReturned += flow.capitalReturned;
    } else if (marketState === 'OPEN') {
      // Open markets have unrealized positions (capital still deployed)
      totalUnrealizedPositionValue += flow.capitalDeployed;
    }
  }

  return {
    totalRealizedPnl: roundToDecimal(totalRealizedPnl, 4),
    totalCapitalReturned: roundToDecimal(totalCapitalReturned, 4),
    totalUnrealizedPositionValue: roundToDecimal(totalUnrealizedPositionValue, 4),
    totalAccountValue: roundToDecimal(totalRealizedPnl + totalUnrealizedPositionValue, 4)
  };
}

/**
 * Round a number to specified decimal places.
 * Used for consistent financial calculations.
 *
 * @param {number} value
 * @param {number} decimals
 * @returns {number}
 */
function roundToDecimal(value, decimals = 4) {
  return Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals);
}

module.exports = {
  computeCapitalFlows,
  computeMarketCapitalFlow,
  getMarketCapitalFlow,
  getTotalCapitalDeployed,
  getTotalCapitalReturned,
  getTotalRealizedPnl,
  getWinningMarkets,
  getLosingMarkets,
  getBreakEvenMarkets,
  computeRealizedVsUnrealizedTotals,
  roundToDecimal
};