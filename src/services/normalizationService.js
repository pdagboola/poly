/**
 * PHASE 2 — NORMALIZATION & INDEXING
 *
 * Transform raw API responses into indexed, computation-ready structures.
 */

/**
 * @typedef {Object} MarketActivityMap
 * @property {string} conditionId
 * @property {ActivityRecord[]} trades - Activities with type === "TRADE"
 * @property {ActivityRecord[]} redeems - Activities with type === "REDEEM"
 * @property {ActivityRecord[]} other - All other activity types (ignored for PnL)
 */

/**
 * @typedef {Set<string>} OpenMarketSet - conditionIds from /positions
 */

/**
 * @typedef {Object} MarketLedger
 * @property {string} conditionId
 * @property {number} capitalDeployed - BUY usdcSize sum
 * @property {number} capitalReturned - SELL + REDEEM usdcSize sum
 * @property {number} realizedPnl
 * @property {boolean} isClosed
 */

/**
 * Transform Phase 1 raw data into canonical indexed structures for computation.
 *
 * @param {Object} phase1Data - Output from Phase 1
 * @param {ActivityRecord[]} phase1Data.activity
 * @param {PositionRecord[]} phase1Data.openPositions
 * @returns {Object} Normalized data structures
 */
function normalizeData(phase1Data) {
  const { activity, openPositions } = phase1Data;

  console.log(`Phase 2: Normalizing ${activity.length} activity records and ${openPositions.length} open positions`);

  // Create Market Activity Map - index activities by conditionId
  const marketActivityMap = createMarketActivityMap(activity);

  // Create Open Market Set - conditionIds from positions
  const openMarketSet = createOpenMarketSet(openPositions);

  console.log(`Phase 2: Created activity map for ${Object.keys(marketActivityMap).length} markets`);
  console.log(`Phase 2: Identified ${openMarketSet.size} open markets`);

  return {
    marketActivityMap,
    openMarketSet,
    // marketLedgers will be computed in a later phase
    marketLedgers: [] // Placeholder for future derivation
  };
}

/**
 * Create MarketActivityMap by indexing activities by conditionId.
 * Categorizes activities into trades, redeems, and other.
 *
 * @param {ActivityRecord[]} activities
 * @returns {Object.<string, {trades: ActivityRecord[], redeems: ActivityRecord[], other: ActivityRecord[]}>}
 */
function createMarketActivityMap(activities) {
  const marketActivityMap = {};

  for (const activity of activities) {
    const conditionId = activity.conditionId;

    // Skip activities without conditionId
    if (!conditionId) {
      console.warn(`Phase 2: Skipping activity without conditionId:`, activity);
      continue;
    }

    // Initialize market entry if it doesn't exist
    if (!marketActivityMap[conditionId]) {
      marketActivityMap[conditionId] = {
        trades: [],
        redeems: [],
        other: []
      };
    }

    // Categorize activity based on type
    if (activity.type === "TRADE") {
      marketActivityMap[conditionId].trades.push(activity);
    } else if (activity.type === "REDEEM") {
      marketActivityMap[conditionId].redeems.push(activity);
    } else {
      marketActivityMap[conditionId].other.push(activity);
    }
  }

  // Sort activities within each category by timestamp for deterministic ordering
  for (const marketData of Object.values(marketActivityMap)) {
    marketData.trades.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
    marketData.redeems.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
    marketData.other.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
  }

  return marketActivityMap;
}

/**
 * Create OpenMarketSet from position data.
 * Contains all conditionIds that appear in the positions array.
 *
 * @param {PositionRecord[]} openPositions
 * @returns {Set<string>}
 */
function createOpenMarketSet(openPositions) {
  const openMarketSet = new Set();

  for (const position of openPositions) {
    const conditionId = position.conditionId;

    if (conditionId) {
      openMarketSet.add(conditionId);
    } else {
      console.warn(`Phase 2: Position record missing conditionId:`, position);
    }
  }

  return openMarketSet;
}

/**
 * Define MarketLedger structure (computation deferred to later phase).
 *
 * @param {string} conditionId
 * @param {number} capitalDeployed
 * @param {number} capitalReturned
 * @param {number} realizedPnl
 * @param {boolean} isClosed
 * @returns {MarketLedger}
 */
function createMarketLedger(conditionId, capitalDeployed = 0, capitalReturned = 0, realizedPnl = 0, isClosed = false) {
  return {
    conditionId,
    capitalDeployed,
    capitalReturned,
    realizedPnl,
    isClosed
  };
}

module.exports = {
  normalizeData,
  createMarketActivityMap,
  createOpenMarketSet,
  createMarketLedger
};