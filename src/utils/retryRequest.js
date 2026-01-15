const axios = require("axios");

/**
 * Generic HTTP GET with retry and backoff.
 * This centralizes retry semantics so the API client stays thin.
 *
 * @param {string} url
 * @param {object} [options]
 * @param {number} [retries]
 * @param {number} [delay]
 * @returns {Promise<any>}
 */
async function retryGet(url, options = {}, retries = 3, delay = 1000) {
  console.log(`Making API request to: ${url}`);

  for (let i = 0; i < retries; i++) {
    try {
      const response = await axios.get(url, {
        timeout: options.timeout || 10000,
        headers: {
          "User-Agent": "Polymarket-Analyzer/1.0",
          ...(options.headers || {}),
        },
      });
      console.log(`API request successful, status: ${response.status}`);
      return response.data;
    } catch (error) {
      console.error(
        `API request failed (attempt ${i + 1}/${retries}):`,
        error.message
      );
      if (error.response) {
        console.error(`Response status: ${error.response.status}`);
        console.error(`Response data:`, error.response.data);
      }
      if (i === retries - 1) throw error;
      await new Promise((resolve) =>
        setTimeout(resolve, delay * Math.pow(2, i))
      );
    }
  }
}

module.exports = {
  retryGet,
};

