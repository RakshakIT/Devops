const axios = require('axios');
const cheerio = require('cheerio');

/**
 * Fetches a URL and returns parsed HTML with cheerio and raw data.
 */
async function fetchPage(url, options = {}) {
  const timeout = options.timeout || 15000;
  const headers = {
    'User-Agent': 'SEO-Toolkit/1.0 (Audit Bot)',
    'Accept': 'text/html,application/xhtml+xml',
    'Accept-Language': 'en-US,en;q=0.9',
    ...options.headers,
  };

  const startTime = Date.now();
  const response = await axios.get(url, {
    timeout,
    headers,
    maxRedirects: 5,
    validateStatus: (status) => status < 500,
  });
  const loadTime = Date.now() - startTime;

  const $ = cheerio.load(response.data);

  return {
    url,
    statusCode: response.status,
    headers: response.headers,
    html: response.data,
    $,
    loadTime,
    contentLength: response.headers['content-length']
      ? parseInt(response.headers['content-length'], 10)
      : Buffer.byteLength(response.data, 'utf8'),
  };
}

/**
 * Fetches multiple URLs concurrently with a concurrency limit.
 */
async function fetchPages(urls, concurrency = 5) {
  const results = [];
  for (let i = 0; i < urls.length; i += concurrency) {
    const batch = urls.slice(i, i + concurrency);
    const batchResults = await Promise.allSettled(
      batch.map((url) => fetchPage(url))
    );
    for (const result of batchResults) {
      if (result.status === 'fulfilled') {
        results.push(result.value);
      } else {
        results.push({ url: batch[results.length % batch.length], error: result.reason.message });
      }
    }
  }
  return results;
}

module.exports = { fetchPage, fetchPages };
