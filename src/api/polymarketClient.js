const { retryGet } = require("../utils/retryRequest");

const DATA_API_BASE = "https://data-api.polymarket.com";
const GAMMA_API_BASE = "https://gamma-api.polymarket.com";
const LEADERBOARD_API_BASE = "https://data-api.polymarket.com";

// --- Low-level wrappers (no business logic) ---

async function getPositions(user, options = {}) {
  const params = new URLSearchParams();
  params.append("user", user.toLowerCase());

  // Add optional parameters exactly as documented
  if (options.limit !== undefined) params.append("limit", String(options.limit));
  if (options.offset !== undefined) params.append("offset", String(options.offset));
  if (options.market !== undefined) params.append("market", String(options.market));
  if (options.eventId !== undefined) params.append("eventId", String(options.eventId));
  if (options.sizeThreshold !== undefined) params.append("sizeThreshold", String(options.sizeThreshold));
  if (options.redeemable !== undefined) params.append("redeemable", String(options.redeemable));
  if (options.mergeable !== undefined) params.append("mergeable", String(options.mergeable));
  if (options.sortBy !== undefined) params.append("sortBy", String(options.sortBy));
  if (options.sortDirection !== undefined) params.append("sortDirection", String(options.sortDirection));

  const url = `${DATA_API_BASE}/positions?${params.toString()}`;
  return retryGet(url);
}

async function getActivity(user, options = {}) {
  const params = new URLSearchParams();
  params.append("user", user.toLowerCase());

  // Add optional parameters exactly as documented
  if (options.limit !== undefined) params.append("limit", String(options.limit));
  if (options.offset !== undefined) params.append("offset", String(options.offset));
  if (options.start !== undefined) params.append("start", String(options.start));
  if (options.end !== undefined) params.append("end", String(options.end));
  if (options.type !== undefined) params.append("type", String(options.type));
  if (options.side !== undefined) params.append("side", String(options.side));
  if (options.sortBy !== undefined) params.append("sortBy", String(options.sortBy));
  if (options.sortDirection !== undefined) params.append("sortDirection", String(options.sortDirection));

  const url = `${DATA_API_BASE}/activity?${params.toString()}`;
  return retryGet(url);
}

async function getTradesByMarket(marketId, extraParams = {}) {
  const params = new URLSearchParams();
  Object.entries(extraParams).forEach(([k, v]) =>
    v !== undefined && v !== null && params.append(k, String(v))
  );
  const url = `${DATA_API_BASE}/trades?${params.toString()}`;
  return retryGet(url);
}

async function getMarketHoldersRaw(paramsObj) {
  const params = new URLSearchParams();
  Object.entries(paramsObj).forEach(([k, v]) =>
    v !== undefined && v !== null && params.append(k, String(v))
  );
  const url = `${DATA_API_BASE}/holders?${params.toString()}`;
  return retryGet(url);
}

async function getLeaderboard(paramsObj) {
  const params = new URLSearchParams();
  Object.entries(paramsObj).forEach(([k, v]) =>
    v !== undefined && v !== null && params.append(k, String(v))
  );
  const url = `${LEADERBOARD_API_BASE}/v1/leaderboard?${params.toString()}`;
  return retryGet(url);
}

async function getMarketDetails(marketId) {
  // Try gamma first, then data-api as fallback
  try {
    const url = `${GAMMA_API_BASE}/markets/${marketId}`;
    return await retryGet(url);
  } catch (gammaErr) {
    console.warn(
      `Gamma market details failed for ${marketId}, trying data-api:`,
      gammaErr.message
    );
    const url = `${DATA_API_BASE}/markets/${marketId}`;
    return retryGet(url);
  }
}

module.exports = {
  getPositions,
  getActivity,
  getTradesByMarket,
  getMarketHoldersRaw,
  getLeaderboard,
  getMarketDetails,
};

