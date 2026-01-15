const { fetchUserDataInRange } = require('../services/dataIngestionService');
const { normalizeData } = require('../services/normalizationService');
const { determineMarketStates } = require('../services/marketStateService');
const { computeCapitalFlows } = require('../services/capitalFlowService');
const { computeGlobalMetrics } = require('../services/globalMetricsService');
const { generateProfitOverTime } = require('../services/profitOverTimeService');
const { validateAll } = require('../services/validationService');
const { createAnalysisResult } = require('../services/outputContractService');
const { fetchPositions } = require('../services/positionService');
const { isValidWalletAddress } = require('../utils/validation');

// GET /api/analytics/:wallet?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
async function getAnalytics(req, res) {
  try {
    const { wallet } = req.params;
    const { startDate, endDate } = req.query;

    // Validate inputs
    if (!isValidWalletAddress(wallet)) {
      return res.status(400).json({
        error: 'Invalid wallet address',
        message: 'Wallet address must be a valid Ethereum address (0x...)'
      });
    }

    if (!startDate || !endDate) {
      return res.status(400).json({
        error: 'Date range required',
        message: 'Both start date and end date are required for analytics'
      });
    }

    // Convert dates to timestamps
    const startTimestamp = new Date(startDate).getTime() / 1000;
    const endTimestamp = new Date(endDate).getTime() / 1000;

    console.log(`Running analytics for wallet: ${wallet} (${startDate} to ${endDate})`);

    // Execute all phases in sequence
    const phase1Data = await fetchUserDataInRange(wallet, startTimestamp, endTimestamp);
    const phase2Data = normalizeData(phase1Data);
    const marketStateMap = determineMarketStates(phase2Data);
    const capitalFlows = computeCapitalFlows(phase2Data);
    const globalMetrics = computeGlobalMetrics({
      activity: phase1Data.activity,
      openPositions: phase1Data.openPositions,
      capitalFlows,
      marketStateMap
    });
    const pnlSeries = generateProfitOverTime(phase1Data.activity);

    // Run validation
    const validationContext = {
      userAddress: wallet,
      startTimestamp,
      endTimestamp,
      activities: phase1Data.activity,
      positions: phase1Data.openPositions,
      capitalFlows,
      marketStateMap,
      globalMetrics,
      pnlSeries
    };

    validateAll(validationContext);

    // Create standardized output
    const allPhaseResults = {
      phase1Data,
      phase2Data,
      marketStateMap,
      capitalFlows,
      globalMetrics,
      pnlSeries
    };

    const analysisResult = createAnalysisResult(allPhaseResults);

    // Return comprehensive results
    res.json({
      wallet,
      dateRange: {
        start: startDate,
        end: endDate,
        startTimestamp,
        endTimestamp
      },
      analysisResult,
      // Include detailed phase data for advanced users
      details: {
        activityCount: phase1Data.activity.length,
        positionCount: phase1Data.openPositions.length,
        marketsAnalyzed: Object.keys(phase2Data.marketActivityMap).length,
        capitalFlows,
        globalMetrics,
        pnlSeries: pnlSeries.slice(0, 100), // Limit for performance
        marketStates: marketStateMap
      },
      validation: {
        passed: true,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({
      error: 'Analytics failed',
      message: error.message || 'Failed to compute analytics'
    });
  }
}

// GET /api/analytics/:wallet/status - Check if wallet has activity
async function checkWalletStatus(req, res) {
  try {
    const { wallet } = req.params;

    if (!isValidWalletAddress(wallet)) {
      return res.status(400).json({
        error: 'Invalid wallet address',
        message: 'Wallet address must be a valid Ethereum address (0x...)'
      });
    }

    // Quick check using positions (current state)
    const positions = await fetchPositions(wallet);

    res.json({
      wallet,
      hasPositions: positions.length > 0,
      positionCount: positions.length,
      // Don't reveal actual position data for privacy
      status: positions.length > 0 ? 'active' : 'inactive'
    });

  } catch (error) {
    console.error('Wallet status check error:', error);
    res.status(500).json({
      error: 'Status check failed',
      message: error.message || 'Failed to check wallet status'
    });
  }
}

module.exports = {
  getAnalytics,
  checkWalletStatus
};