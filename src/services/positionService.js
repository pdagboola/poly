const { getPositions } = require("../api/polymarketClient");

// Fetch positions with pagination - returns raw Position[]
async function fetchUserPositions(user, options = {}) {
  const { limit = 500, offset = 0, market, eventId, sizeThreshold, redeemable, mergeable, sortBy, sortDirection } = options;

  // Enforce limit <= 500
  const actualLimit = Math.min(limit, 500);

  const data = await getPositions(user, {
    limit: actualLimit,
    offset,
    market,
    eventId,
    sizeThreshold,
    redeemable,
    mergeable,
    sortBy,
    sortDirection
  });

  return Array.isArray(data) ? data : data?.data || [];
}

// Exhaustively fetch all positions with pagination - returns raw Position[]
async function fetchAllPositions(user, options = {}) {
  const limit = 500; // Must be <= 500 per pagination rules
  let offset = 0;
  const all = [];
  const maxIterations = 1000; // Allow more iterations for large datasets
  let iterations = 0;

  console.log(`Fetching positions for user ${user} with options:`, options);

  while (iterations < maxIterations) {
    const batch = await fetchUserPositions(user, {
      ...options,
      limit,
      offset
    });

    // If batch is empty or not an array, stop
    if (!batch || !Array.isArray(batch)) break;

    console.log(`Batch ${iterations}: offset=${offset}, size=${batch.length}, total_so_far=${all.length}`);

    // If batch is empty, stop
    if (batch.length === 0) break;

    all.push(...batch);

    // If we got fewer results than requested, we're done
    if (batch.length < limit) break;

    // Safety check: prevent excessive data fetching
    if (all.length > 100000) {
      console.log(`Warning: Fetched ${all.length} records, stopping to prevent excessive data`);
      break;
    }

    offset += limit;
    iterations++;
  }

  console.log(`Total fetched: ${all.length} positions in ${iterations} batches`);
  return all;
}

// Legacy function for backward compatibility - now uses fetchAllPositions
async function fetchPositions(user) {
  return fetchAllPositions(user);
}

module.exports = {
  fetchUserPositions,
  fetchAllPositions,
  fetchPositions,
};

