const { formatIssue } = require('../utils/scoring');

/**
 * Analyzes technical SEO: performance, structured data, security, mobile.
 */
function analyzeTechnical($, pageData) {
  const issues = [];
  const data = {};

  // --- Page Load Time ---
  data.loadTime = pageData.loadTime;
  if (pageData.loadTime > 3000) {
    issues.push(formatIssue('critical',
      `Slow page load: ${pageData.loadTime}ms`,
      'Optimize server response time. Target under 3 seconds for good UX.'
    ));
  } else if (pageData.loadTime > 1500) {
    issues.push(formatIssue('warning',
      `Page load time: ${pageData.loadTime}ms`,
      'Good but aim for under 1.5s for the best user experience.'
    ));
  } else {
    issues.push(formatIssue('pass', `Fast page load: ${pageData.loadTime}ms`, ''));
  }

  // --- Page Size ---
  data.pageSize = pageData.contentLength;
  const pageSizeKB = Math.round(pageData.contentLength / 1024);
  if (pageSizeKB > 3000) {
    issues.push(formatIssue('warning',
      `Large page size: ${pageSizeKB}KB`,
      'Compress and minify resources. Target under 3MB total page weight.'
    ));
  } else {
    issues.push(formatIssue('pass', `Page size: ${pageSizeKB}KB`, ''));
  }

  // --- HTTPS ---
  const isHttps = pageData.url.startsWith('https://');
  data.https = isHttps;
  if (!isHttps) {
    issues.push(formatIssue('critical', 'Page not served over HTTPS', 'Migrate to HTTPS. It is a confirmed Google ranking factor.'));
  } else {
    issues.push(formatIssue('pass', 'Page served over HTTPS', ''));
  }

  // --- Status Code ---
  data.statusCode = pageData.statusCode;
  if (pageData.statusCode !== 200) {
    issues.push(formatIssue('critical',
      `HTTP status ${pageData.statusCode}`,
      'Page should return 200 status code for proper indexing.'
    ));
  } else {
    issues.push(formatIssue('pass', 'HTTP 200 OK', ''));
  }

  // --- Structured Data (JSON-LD) ---
  const jsonLdScripts = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      jsonLdScripts.push(JSON.parse($(el).html()));
    } catch (e) {
      issues.push(formatIssue('warning', 'Invalid JSON-LD structured data found', 'Fix JSON syntax errors in your structured data.'));
    }
  });
  data.structuredData = jsonLdScripts;

  if (jsonLdScripts.length === 0) {
    issues.push(formatIssue('warning',
      'No structured data (JSON-LD) found',
      'Add Schema.org structured data to enable rich results in search.'
    ));
  } else {
    issues.push(formatIssue('pass', `${jsonLdScripts.length} structured data block(s) found`, ''));
  }

  // --- Mobile Friendliness ---
  const viewport = $('meta[name="viewport"]').attr('content') || '';
  const hasResponsiveHints = viewport.includes('width=device-width');
  data.mobileReady = hasResponsiveHints;
  if (!hasResponsiveHints) {
    issues.push(formatIssue('critical',
      'Not mobile-friendly (missing responsive viewport)',
      'Add proper viewport meta tag for mobile-first indexing.'
    ));
  } else {
    issues.push(formatIssue('pass', 'Responsive viewport configured', ''));
  }

  // --- Favicon ---
  const favicon = $('link[rel="icon"], link[rel="shortcut icon"]').attr('href');
  data.favicon = favicon || null;
  if (!favicon) {
    issues.push(formatIssue('info', 'No favicon detected', 'Add a favicon for brand recognition in browser tabs and bookmarks.'));
  }

  // --- CSS/JS Resources ---
  const stylesheets = $('link[rel="stylesheet"]').length;
  const scripts = $('script[src]').length;
  const inlineStyles = $('style').length;
  const inlineScripts = $('script:not([src])').filter((_, el) => $(el).attr('type') !== 'application/ld+json').length;
  data.resources = { stylesheets, scripts, inlineStyles, inlineScripts };

  if (stylesheets > 10) {
    issues.push(formatIssue('warning',
      `Too many CSS files (${stylesheets})`,
      'Combine and minify CSS files to reduce HTTP requests.'
    ));
  }
  if (scripts > 15) {
    issues.push(formatIssue('warning',
      `Too many JS files (${scripts})`,
      'Bundle and minify JavaScript to improve load times.'
    ));
  }

  // --- Render-blocking resources ---
  const renderBlocking = $('link[rel="stylesheet"]:not([media]):not([rel="preload"])').length;
  const blockingScripts = $('script[src]:not([async]):not([defer])').length;
  data.renderBlocking = { css: renderBlocking, js: blockingScripts };

  if (blockingScripts > 3) {
    issues.push(formatIssue('warning',
      `${blockingScripts} render-blocking scripts detected`,
      'Add async or defer attribute to non-critical scripts.'
    ));
  }

  // --- Compression hints ---
  const contentEncoding = pageData.headers['content-encoding'] || '';
  data.compression = contentEncoding;
  if (!contentEncoding) {
    issues.push(formatIssue('info',
      'No content compression detected',
      'Enable gzip or brotli compression on your server.'
    ));
  } else {
    issues.push(formatIssue('pass', `Compression enabled: ${contentEncoding}`, ''));
  }

  // --- Hreflang ---
  const hreflangTags = [];
  $('link[rel="alternate"][hreflang]').each((_, el) => {
    hreflangTags.push({ lang: $(el).attr('hreflang'), href: $(el).attr('href') });
  });
  data.hreflang = hreflangTags;

  const checks = issues.map((i) => ({ passed: i.severity === 'pass', ...i }));

  return { category: 'technical', data, issues, checks };
}

module.exports = { analyzeTechnical };
