const { getActivity, getPositions } = require("../api/polymarketClient");
const { isValidWalletAddress } = require("../utils/validation");

/**
 * PHASE 1 — DATA INGESTION & PAGINATION
 *
 * Reliably fetch all relevant user activity and current open positions within a validated date range.
 *
 * @param {string} userAddress - Required, must match Address schema (0x followed by 40 hex chars)
 * @param {number} startTimestamp - Unix seconds
 * @param {number} endTimestamp - Unix seconds
 * @returns {Promise<{activity: ActivityRecord[], openPositions: PositionRecord[]}>}
 */
async function fetchUserDataInRange(userAddress, startTimestamp, endTimestamp) {
  // Input validation
  if (!userAddress || typeof userAddress !== 'string') {
    throw new Error('userAddress is required and must be a string');
  }

  if (!isValidWalletAddress(userAddress)) {
    throw new Error('userAddress must be a valid Ethereum address (0x followed by 40 hexadecimal characters)');
  }

  if (typeof startTimestamp !== 'number' || typeof endTimestamp !== 'number') {
    throw new Error('startTimestamp and endTimestamp must be numbers (unix seconds)');
  }

  if (startTimestamp >= endTimestamp) {
    throw new Error('startTimestamp must be less than endTimestamp');
  }

  if (startTimestamp < 0 || endTimestamp < 0) {
    throw new Error('timestamps must be positive unix seconds');
  }

  console.log(`Phase 1: Starting data ingestion for user ${userAddress} from ${startTimestamp} to ${endTimestamp}`);

  // Step 1: Fetch all activity within the date range
  const activity = await fetchAllActivityInRange(userAddress, startTimestamp, endTimestamp);

  // Step 2: Fetch current open positions (after activity ingestion completes)
  const openPositions = await fetchAllOpenPositions(userAddress);

  console.log(`Phase 1: Completed data ingestion. Activity records: ${activity.length}, Open positions: ${openPositions.length}`);

  return {
    activity,
    openPositions
  };
}

/**
 * Fetch all activity records within the specified timestamp range using pagination.
 * Does not filter activity types - fetches all activity as per Phase 1 requirements.
 *
 * @param {string} userAddress
 * @param {number} startTimestamp
 * @param {number} endTimestamp
 * @returns {Promise<ActivityRecord[]>}
 */
async function fetchAllActivityInRange(userAddress, startTimestamp, endTimestamp) {
  const limit = 500; // API limit per request
  let offset = 0;
  const allActivity = [];
  const maxIterations = 1000; // Prevent infinite loops
  let iterations = 0;

  console.log(`Fetching activity for user ${userAddress} in range ${startTimestamp}-${endTimestamp}`);

  while (iterations < maxIterations) {
    const batch = await getActivity(userAddress, {
      limit,
      offset,
      start: startTimestamp,
      end: endTimestamp
    });

    // Ensure we have an array
    const activityBatch = Array.isArray(batch) ? batch : batch?.data || [];

    console.log(`Activity batch ${iterations}: offset=${offset}, received=${activityBatch.length}, total_so_far=${allActivity.length}`);

    // If batch is empty, we're done
    if (activityBatch.length === 0) {
      break;
    }

    // Add all records (no activity type filtering per Phase 1 requirements)
    allActivity.push(...activityBatch);

    // If we got fewer results than requested, we're done
    if (activityBatch.length < limit) {
      break;
    }

    // Safety check: prevent excessive data fetching
    if (allActivity.length > 100000) {
      console.log(`Warning: Fetched ${allActivity.length} activity records, stopping to prevent excessive data`);
      break;
    }

    offset += limit;
    iterations++;
  }

  // Final filter to ensure all records are within the timestamp range
  // (API may return some records outside the range due to pagination)
  const filteredActivity = allActivity.filter(record =>
    record.timestamp >= startTimestamp && record.timestamp <= endTimestamp
  );

  console.log(`Total activity records fetched and filtered: ${filteredActivity.length} (from ${allActivity.length} raw records)`);
  return filteredActivity;
}

/**
 * Fetch all current open positions for the user.
 * Called after activity ingestion completes per Phase 1 requirements.
 *
 * @param {string} userAddress
 * @returns {Promise<PositionRecord[]>}
 */
async function fetchAllOpenPositions(userAddress) {
  const limit = 500; // API limit per request
  let offset = 0;
  const allPositions = [];
  const maxIterations = 1000; // Prevent infinite loops
  let iterations = 0;

  console.log(`Fetching open positions for user ${userAddress}`);

  while (iterations < maxIterations) {
    const batch = await getPositions(userAddress, {
      limit,
      offset
    });

    // Ensure we have an array
    const positionsBatch = Array.isArray(batch) ? batch : batch?.data || [];

    console.log(`Positions batch ${iterations}: offset=${offset}, received=${positionsBatch.length}, total_so_far=${allPositions.length}`);

    // If batch is empty, we're done
    if (positionsBatch.length === 0) {
      break;
    }

    allPositions.push(...positionsBatch);

    // If we got fewer results than requested, we're done
    if (positionsBatch.length < limit) {
      break;
    }

    // Safety check: prevent excessive data fetching
    if (allPositions.length > 100000) {
      console.log(`Warning: Fetched ${allPositions.length} position records, stopping to prevent excessive data`);
      break;
    }

    offset += limit;
    iterations++;
  }

  console.log(`Total open positions fetched: ${allPositions.length}`);
  return allPositions;
}

module.exports = {
  fetchUserDataInRange,
  fetchAllActivityInRange,
  fetchAllOpenPositions
};