const { fetchPage } = require('../utils/fetcher');

/**
 * Crawls a website and generates an XML sitemap.
 */
async function generateSitemap(startUrl, options = {}) {
  const maxPages = options.maxPages || 100;
  const baseUrl = new URL(startUrl);
  const visited = new Set();
  const queue = [startUrl];
  const pages = [];

  while (queue.length > 0 && visited.size < maxPages) {
    const url = queue.shift();
    const normalized = normalizeUrl(url);

    if (visited.has(normalized)) continue;
    visited.add(normalized);

    try {
      const pageData = await fetchPage(url);
      if (pageData.statusCode === 200) {
        pages.push({
          loc: normalized,
          lastmod: pageData.headers['last-modified']
            ? new Date(pageData.headers['last-modified']).toISOString().split('T')[0]
            : new Date().toISOString().split('T')[0],
          changefreq: guessChangeFreq(normalized),
          priority: guessPriority(normalized, startUrl),
        });

        // Extract links to crawl
        pageData.$('a[href]').each((_, el) => {
          const href = pageData.$(el).attr('href');
          try {
            const absoluteUrl = new URL(href, url).href;
            const absNormalized = normalizeUrl(absoluteUrl);
            if (
              new URL(absoluteUrl).hostname === baseUrl.hostname &&
              !visited.has(absNormalized) &&
              !absoluteUrl.includes('#') &&
              !absoluteUrl.match(/\.(jpg|jpeg|png|gif|svg|pdf|zip|css|js)$/i)
            ) {
              queue.push(absoluteUrl);
            }
          } catch (e) {
            // Skip invalid URLs
          }
        });
      }

      if (options.onProgress) {
        options.onProgress(visited.size, queue.length);
      }
    } catch (e) {
      // Skip failed URLs
    }
  }

  return buildSitemapXml(pages);
}

function normalizeUrl(url) {
  try {
    const u = new URL(url);
    u.hash = '';
    u.search = '';
    let path = u.pathname;
    if (path.endsWith('/') && path !== '/') {
      path = path.slice(0, -1);
    }
    return `${u.protocol}//${u.host}${path}`;
  } catch {
    return url;
  }
}

function guessChangeFreq(url) {
  if (url.match(/\/(blog|news|articles)\//)) return 'daily';
  if (url.match(/\/(about|contact|privacy|terms)/)) return 'monthly';
  if (new URL(url).pathname === '/') return 'daily';
  return 'weekly';
}

function guessPriority(url, startUrl) {
  const path = new URL(url).pathname;
  if (path === '/' || url === startUrl) return '1.0';
  const depth = path.split('/').filter(Boolean).length;
  if (depth === 1) return '0.8';
  if (depth === 2) return '0.6';
  return '0.4';
}

function buildSitemapXml(pages) {
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';

  for (const page of pages) {
    xml += '  <url>\n';
    xml += `    <loc>${escapeXml(page.loc)}</loc>\n`;
    xml += `    <lastmod>${page.lastmod}</lastmod>\n`;
    xml += `    <changefreq>${page.changefreq}</changefreq>\n`;
    xml += `    <priority>${page.priority}</priority>\n`;
    xml += '  </url>\n';
  }

  xml += '</urlset>\n';
  return { xml, pageCount: pages.length, pages };
}

function escapeXml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

module.exports = { generateSitemap };
