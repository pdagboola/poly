/**
 * PHASE 6 — PROFIT OVER TIME (OPTIONAL BUT RECOMMENDED)
 *
 * Produce a cumulative realized PnL time series.
 */

/**
 * @typedef {Object} PnLPoint
 * @property {number} timestamp - Unix timestamp
 * @property {number} cumulativePnl - Running total PnL up to this point
 * @property {string} activityType - 'TRADE' or 'REDEEM'
 * @property {string} side - 'BUY', 'SELL', or undefined for REDEEM
 * @property {number} amount - usdcSize of the activity
 * @property {string} conditionId - Market identifier
 */

/**
 * Generate cumulative realized PnL time series from all activities.
 *
 * Rules:
 * - Sort all TRADE and REDEEM activities by timestamp
 * - Maintain running balance: BUY → subtract usdcSize, SELL/REDEEM → add usdcSize
 * - Emit timestamped PnL points
 *
 * @param {ActivityRecord[]} activities - All activity records from Phase 1
 * @returns {PnLPoint[]} Time series of cumulative PnL points
 */
function generateProfitOverTime(activities) {
  console.log(`Phase 6: Generating profit over time from ${activities.length} activities`);

  // Filter for TRADE and REDEEM activities only
  const relevantActivities = activities.filter(activity =>
    activity.type === 'TRADE' || activity.type === 'REDEEM'
  );

  console.log(`Phase 6: Found ${relevantActivities.length} relevant activities (TRADE + REDEEM)`);

  // Sort by timestamp (ascending)
  relevantActivities.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));

  const pnlPoints = [];
  let cumulativePnl = 0;

  for (const activity of relevantActivities) {
    const amount = parseFloat(activity.usdcSize) || 0;
    let pnlChange = 0;

    // Apply the rules:
    // BUY → subtract usdcSize (capital going out = negative for PnL)
    // SELL/REDEEM → add usdcSize (capital coming in = positive for PnL)
    if (activity.type === 'TRADE') {
      if (activity.side === 'BUY') {
        pnlChange = -amount; // Capital deployed
      } else if (activity.side === 'SELL') {
        pnlChange = amount; // Capital returned
      } else {
        // Unknown side - skip
        console.warn(`Phase 6: Skipping TRADE activity with unknown side: ${activity.side}`);
        continue;
      }
    } else if (activity.type === 'REDEEM') {
      pnlChange = amount; // Redemption payout
    }

    cumulativePnl += pnlChange;

    const pnlPoint = {
      timestamp: activity.timestamp,
      cumulativePnl: Math.round(cumulativePnl * 10000) / 10000, // Round to 4 decimals
      activityType: activity.type,
      side: activity.side,
      amount: amount,
      conditionId: activity.conditionId
    };

    pnlPoints.push(pnlPoint);
  }

  console.log(`Phase 6: Generated ${pnlPoints.length} PnL time series points`);
  console.log(`Phase 6: Final cumulative PnL: $${cumulativePnl.toFixed(2)}`);

  return pnlPoints;
}

/**
 * Get PnL at specific time points.
 *
 * @param {PnLPoint[]} pnlSeries
 * @param {number[]} timestamps - Unix timestamps to query
 * @returns {Object.<string, number>} Map of timestamp to cumulative PnL
 */
function getPnlAtTimes(pnlSeries, timestamps) {
  const result = {};

  for (const targetTime of timestamps) {
    // Find the last PnL point before or at the target time
    const point = pnlSeries
      .filter(p => p.timestamp <= targetTime)
      .sort((a, b) => b.timestamp - a.timestamp)[0];

    result[targetTime] = point ? point.cumulativePnl : 0;
  }

  return result;
}

/**
 * Calculate period-by-period PnL changes.
 *
 * @param {PnLPoint[]} pnlSeries
 * @returns {Array} Array of period changes with timestamps
 */
function getPeriodPnL(pnlSeries) {
  if (pnlSeries.length === 0) return [];

  const periods = [];
  let previousPnl = 0;

  for (const point of pnlSeries) {
    const periodChange = point.cumulativePnl - previousPnl;
    periods.push({
      timestamp: point.timestamp,
      startPnl: previousPnl,
      endPnl: point.cumulativePnl,
      change: Math.round(periodChange * 10000) / 10000
    });
    previousPnl = point.cumulativePnl;
  }

  return periods;
}

/**
 * Get summary statistics from PnL series.
 *
 * @param {PnLPoint[]} pnlSeries
 * @returns {Object} Summary statistics
 */
function getPnlStatistics(pnlSeries) {
  if (pnlSeries.length === 0) {
    return {
      totalActivities: 0,
      finalPnl: 0,
      maxDrawdown: 0,
      maxProfit: 0,
      totalBuyVolume: 0,
      totalSellVolume: 0,
      totalRedeemVolume: 0
    };
  }

  let maxDrawdown = 0;
  let maxProfit = 0;
  let peak = 0;
  let totalBuyVolume = 0;
  let totalSellVolume = 0;
  let totalRedeemVolume = 0;

  for (const point of pnlSeries) {
    // Track drawdown
    if (point.cumulativePnl > peak) {
      peak = point.cumulativePnl;
      maxProfit = Math.max(maxProfit, point.cumulativePnl);
    }
    const drawdown = peak - point.cumulativePnl;
    maxDrawdown = Math.max(maxDrawdown, drawdown);

    // Accumulate volumes
    if (point.activityType === 'TRADE') {
      if (point.side === 'BUY') {
        totalBuyVolume += point.amount;
      } else if (point.side === 'SELL') {
        totalSellVolume += point.amount;
      }
    } else if (point.activityType === 'REDEEM') {
      totalRedeemVolume += point.amount;
    }
  }

  return {
    totalActivities: pnlSeries.length,
    finalPnl: pnlSeries[pnlSeries.length - 1].cumulativePnl,
    maxDrawdown: Math.round(maxDrawdown * 100) / 100,
    maxProfit: Math.round(maxProfit * 100) / 100,
    totalBuyVolume: Math.round(totalBuyVolume * 100) / 100,
    totalSellVolume: Math.round(totalSellVolume * 100) / 100,
    totalRedeemVolume: Math.round(totalRedeemVolume * 100) / 100
  };
}

module.exports = {
  generateProfitOverTime,
  getPnlAtTimes,
  getPeriodPnL,
  getPnlStatistics
};