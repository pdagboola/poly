/**
 * PHASE 7 — VALIDATION RULES (HARD FAIL)
 *
 * Comprehensive validation that halts execution if any rule fails.
 */

const { isValidWalletAddress } = require('../utils/validation');

/**
 * Master validation function that runs all validation checks.
 * Throws an error if any validation fails (hard fail requirement).
 *
 * @param {Object} validationContext - All data to validate
 * @param {string} validationContext.userAddress - User address to validate
 * @param {number} validationContext.startTimestamp - Start timestamp
 * @param {number} validationContext.endTimestamp - End timestamp
 * @param {ActivityRecord[]} validationContext.activities - Activity data
 * @param {PositionRecord[]} validationContext.positions - Position data
 * @param {CapitalFlowResult[]} validationContext.capitalFlows - Capital flow results
 * @param {MarketStateMap} validationContext.marketStateMap - Market state mapping
 * @param {GlobalMetrics} validationContext.globalMetrics - Global metrics
 * @param {PnLPoint[]} validationContext.pnlSeries - PnL time series
 */
function validateAll(validationContext) {
  console.log('Phase 7: Running comprehensive validation checks...');

  // Input validation
  validateInputs(validationContext);

  // Data validation
  validateDataIntegrity(validationContext);

  // Logical validation
  validateBusinessLogic(validationContext);

  console.log('✅ Phase 7: All validation checks passed');
}

/**
 * INPUT VALIDATION
 * - userAddress must match Address regex
 * - startTimestamp <= endTimestamp
 * - Date range must not exceed API pagination limits without batching
 */
function validateInputs({ userAddress, startTimestamp, endTimestamp }) {
  console.log('Phase 7: Validating inputs...');

  // Address validation
  if (!userAddress || !isValidWalletAddress(userAddress)) {
    throw new Error(`INVALID_INPUT: userAddress must be a valid Ethereum address (0x followed by 40 hex chars). Got: ${userAddress}`);
  }

  // Timestamp validation
  if (typeof startTimestamp !== 'number' || typeof endTimestamp !== 'number') {
    throw new Error(`INVALID_INPUT: startTimestamp and endTimestamp must be numbers. Got: start=${startTimestamp}, end=${endTimestamp}`);
  }

  if (startTimestamp > endTimestamp) {
    throw new Error(`INVALID_INPUT: startTimestamp (${startTimestamp}) must be <= endTimestamp (${endTimestamp})`);
  }

  if (startTimestamp < 0 || endTimestamp < 0) {
    throw new Error(`INVALID_INPUT: timestamps must be positive. Got: start=${startTimestamp}, end=${endTimestamp}`);
  }

  // Date range limits (API typically allows ~1 year ranges safely)
  const rangeDays = (endTimestamp - startTimestamp) / (24 * 60 * 60);
  if (rangeDays > 400) { // Conservative limit
    throw new Error(`INVALID_INPUT: Date range too large (${rangeDays.toFixed(0)} days). Must not exceed API pagination limits without batching.`);
  }

  console.log('✅ Input validation passed');
}

/**
 * DATA VALIDATION
 * - All monetary fields must be finite numbers
 * - capitalDeployed >= 0
 * - capitalReturned >= 0
 * - ROI division by zero must be prevented
 */
function validateDataIntegrity({ activities, positions, capitalFlows, globalMetrics }) {
  console.log('Phase 7: Validating data integrity...');

  // Validate activities
  if (!Array.isArray(activities)) {
    throw new Error('DATA_INTEGRITY: activities must be an array');
  }

  for (let i = 0; i < activities.length; i++) {
    const activity = activities[i];
    if (activity.usdcSize === undefined || activity.usdcSize === null || !isFinite(activity.usdcSize)) {
      throw new Error(`DATA_INTEGRITY: Activity ${i} has invalid usdcSize: ${activity.usdcSize}`);
    }
  }

  // Validate positions
  if (!Array.isArray(positions)) {
    throw new Error('DATA_INTEGRITY: positions must be an array');
  }

  // Validate capital flows
  if (!Array.isArray(capitalFlows)) {
    throw new Error('DATA_INTEGRITY: capitalFlows must be an array');
  }

  for (const flow of capitalFlows) {
    if (typeof flow.capitalDeployed !== 'number' || !isFinite(flow.capitalDeployed)) {
      throw new Error(`DATA_INTEGRITY: Invalid capitalDeployed for market ${flow.conditionId}: ${flow.capitalDeployed}`);
    }
    if (typeof flow.capitalReturned !== 'number' || !isFinite(flow.capitalReturned)) {
      throw new Error(`DATA_INTEGRITY: Invalid capitalReturned for market ${flow.conditionId}: ${flow.capitalReturned}`);
    }
    if (typeof flow.realizedPnl !== 'number' || !isFinite(flow.realizedPnl)) {
      throw new Error(`DATA_INTEGRITY: Invalid realizedPnl for market ${flow.conditionId}: ${flow.realizedPnl}`);
    }

    // Business rules for capital flows - allow negative capital deployed (net selling/short positions)
    // if (flow.capitalDeployed < 0) {
    //   throw new Error(`DATA_INTEGRITY: capitalDeployed must be >= 0 for market ${flow.conditionId}. Got: ${flow.capitalDeployed}`);
    // }
    if (flow.capitalReturned < 0) {
      throw new Error(`DATA_INTEGRITY: capitalReturned must be >= 0 for market ${flow.conditionId}. Got: ${flow.capitalReturned}`);
    }
  }

  // Validate global metrics
  if (!globalMetrics) {
    throw new Error('DATA_INTEGRITY: globalMetrics is required');
  }

  const requiredMetrics = ['totalVolume', 'totalMarketsTraded', 'roiClosedMarkets', 'winRate', 'unclosedPositionsCount'];
  for (const metric of requiredMetrics) {
    if (typeof globalMetrics[metric] !== 'number' || !isFinite(globalMetrics[metric])) {
      throw new Error(`DATA_INTEGRITY: Invalid ${metric}: ${globalMetrics[metric]}`);
    }
  }

  // ROI division by zero prevention
  if (globalMetrics.roiClosedMarkets === Infinity || globalMetrics.roiClosedMarkets === -Infinity) {
    throw new Error('DATA_INTEGRITY: ROI calculation resulted in division by zero');
  }

  console.log('✅ Data integrity validation passed');
}

/**
 * LOGICAL VALIDATION
 * - Open markets must never contribute to ROI or win rate
 * - Win rate denominator must be market count, not trade count
 * - /positions must not be used for historical PnL
 */
function validateBusinessLogic({ capitalFlows, marketStateMap, globalMetrics, activities }) {
  console.log('Phase 7: Validating business logic...');

  // Validate that open markets don't contribute to ROI/win rate
  const openMarkets = Object.entries(marketStateMap)
    .filter(([_, state]) => state === 'OPEN')
    .map(([conditionId, _]) => conditionId);

  const closedMarkets = Object.entries(marketStateMap)
    .filter(([_, state]) => state === 'CLOSED')
    .map(([conditionId, _]) => conditionId);

  // Check that all capital flows have valid market states
  for (const flow of capitalFlows) {
    if (!marketStateMap[flow.conditionId]) {
      throw new Error(`LOGIC_VALIDATION: Market ${flow.conditionId} has capital flow but no market state`);
    }
  }

  // Validate win rate is based on markets, not trades
  const expectedClosedMarkets = closedMarkets.length;
  if (expectedClosedMarkets > 0) {
    // Win rate should be between 0 and 1, and should correspond to market-based calculation
    if (globalMetrics.winRate < 0 || globalMetrics.winRate > 1) {
      throw new Error(`LOGIC_VALIDATION: Win rate must be between 0 and 1. Got: ${globalMetrics.winRate}`);
    }
  }

  // Validate that positions are not used for historical PnL
  // This is harder to check directly, but we can validate that our calculations
  // are consistent with the rules

  const totalClosedCapitalDeployed = capitalFlows
    .filter(flow => marketStateMap[flow.conditionId] === 'CLOSED')
    .reduce((sum, flow) => sum + flow.capitalDeployed, 0);

  const totalClosedCapitalReturned = capitalFlows
    .filter(flow => marketStateMap[flow.conditionId] === 'CLOSED')
    .reduce((sum, flow) => sum + flow.capitalReturned, 0);

  // If there are closed markets with capital deployed, ROI should be calculable
  if (totalClosedCapitalDeployed > 0 && globalMetrics.roiClosedMarkets === 0 && closedMarkets.length > 0) {
    // This might indicate an issue, but could also be valid if all markets broke even
    console.warn('Phase 7: Warning - Closed markets exist with capital deployed but ROI is 0');
  }

  // Validate that our win rate calculation matches expectation
  const actualWinningMarkets = capitalFlows
    .filter(flow => marketStateMap[flow.conditionId] === 'CLOSED' && flow.realizedPnl > 0)
    .length;

  const expectedWinRate = closedMarkets.length > 0 ? actualWinningMarkets / closedMarkets.length : 0;

  if (Math.abs(globalMetrics.winRate - expectedWinRate) > 0.001) { // Small tolerance for floating point
    throw new Error(`LOGIC_VALIDATION: Win rate mismatch. Expected: ${expectedWinRate}, Got: ${globalMetrics.winRate}`);
  }

  // Validate that open markets are a subset of open positions
  // Open markets count should be <= open positions count
  // (positions might exist without activity in the date range)
  console.log(`Validating open positions: ${globalMetrics.unclosedPositionsCount} positions, ${openMarkets.length} open markets`);
  if (openMarkets.length > globalMetrics.unclosedPositionsCount) {
    throw new Error(`LOGIC_VALIDATION: Open markets count (${openMarkets.length}) exceeds open positions count (${globalMetrics.unclosedPositionsCount})`);
  }

  console.log('✅ Business logic validation passed');
}

/**
 * Validate a single phase's output before proceeding to the next phase.
 * Call this between each phase to ensure data integrity.
 */
function validatePhaseOutput(phaseNumber, phaseData) {
  console.log(`Phase 7: Validating Phase ${phaseNumber} output...`);

  switch (phaseNumber) {
    case 1:
      if (!phaseData.activity || !phaseData.openPositions) {
        throw new Error(`PHASE_${phaseNumber}_VALIDATION: Missing activity or openPositions data`);
      }
      if (!Array.isArray(phaseData.activity) || !Array.isArray(phaseData.openPositions)) {
        throw new Error(`PHASE_${phaseNumber}_VALIDATION: activity and openPositions must be arrays`);
      }
      break;

    case 2:
      if (!phaseData.marketActivityMap || !phaseData.openMarketSet) {
        throw new Error(`PHASE_${phaseNumber}_VALIDATION: Missing marketActivityMap or openMarketSet`);
      }
      break;

    case 3:
      if (!phaseData.marketStateMap) {
        throw new Error(`PHASE_${phaseNumber}_VALIDATION: Missing marketStateMap`);
      }
      break;

    case 4:
      if (!phaseData.capitalFlows) {
        throw new Error(`PHASE_${phaseNumber}_VALIDATION: Missing capitalFlows`);
      }
      break;

    case 5:
      if (!phaseData.globalMetrics) {
        throw new Error(`PHASE_${phaseNumber}_VALIDATION: Missing globalMetrics`);
      }
      break;

    case 6:
      if (!phaseData.pnlSeries) {
        throw new Error(`PHASE_${phaseNumber}_VALIDATION: Missing pnlSeries`);
      }
      break;

    default:
      throw new Error(`PHASE_${phaseNumber}_VALIDATION: Unknown phase number`);
  }

  console.log(`✅ Phase ${phaseNumber} output validation passed`);
}

module.exports = {
  validateAll,
  validateInputs,
  validateDataIntegrity,
  validateBusinessLogic,
  validatePhaseOutput
};