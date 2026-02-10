const { formatIssue } = require('../utils/scoring');

/**
 * Analyzes meta tags, Open Graph, Twitter Cards, and canonical URLs.
 */
function analyzeMeta($, url) {
  const issues = [];
  const data = {};

  // --- Title Tag ---
  const title = $('title').first().text().trim();
  data.title = title;
  if (!title) {
    issues.push(formatIssue('critical', 'Missing <title> tag', 'Add a unique, descriptive title tag (50-60 characters).'));
  } else if (title.length < 30) {
    issues.push(formatIssue('warning', `Title too short (${title.length} chars): "${title}"`, 'Aim for 50-60 characters for optimal display in SERPs.'));
  } else if (title.length > 60) {
    issues.push(formatIssue('warning', `Title too long (${title.length} chars): "${title}"`, 'Keep title under 60 characters to avoid truncation in SERPs.'));
  } else {
    issues.push(formatIssue('pass', `Title tag is good (${title.length} chars): "${title}"`, ''));
  }

  // --- Meta Description ---
  const description = $('meta[name="description"]').attr('content') || '';
  data.description = description;
  if (!description) {
    issues.push(formatIssue('critical', 'Missing meta description', 'Add a compelling meta description (120-160 characters) with target keywords.'));
  } else if (description.length < 70) {
    issues.push(formatIssue('warning', `Meta description too short (${description.length} chars)`, 'Aim for 120-160 characters for optimal SERP display.'));
  } else if (description.length > 160) {
    issues.push(formatIssue('warning', `Meta description too long (${description.length} chars)`, 'Keep under 160 characters to prevent truncation.'));
  } else {
    issues.push(formatIssue('pass', `Meta description length is good (${description.length} chars)`, ''));
  }

  // --- Meta Keywords ---
  const keywords = $('meta[name="keywords"]').attr('content') || '';
  data.keywords = keywords;
  if (keywords) {
    issues.push(formatIssue('info', `Meta keywords found: "${keywords.substring(0, 80)}..."`, 'Meta keywords have minimal SEO impact but do not hurt.'));
  }

  // --- Canonical URL ---
  const canonical = $('link[rel="canonical"]').attr('href') || '';
  data.canonical = canonical;
  if (!canonical) {
    issues.push(formatIssue('warning', 'Missing canonical URL', 'Add <link rel="canonical"> to prevent duplicate content issues.'));
  } else {
    issues.push(formatIssue('pass', `Canonical URL set: ${canonical}`, ''));
  }

  // --- Meta Robots ---
  const robots = $('meta[name="robots"]').attr('content') || '';
  data.robots = robots;
  if (robots.includes('noindex')) {
    issues.push(formatIssue('warning', 'Page is set to noindex', 'Ensure this is intentional. Noindexed pages will not appear in search results.'));
  }

  // --- Viewport ---
  const viewport = $('meta[name="viewport"]').attr('content') || '';
  data.viewport = viewport;
  if (!viewport) {
    issues.push(formatIssue('critical', 'Missing viewport meta tag', 'Add <meta name="viewport" content="width=device-width, initial-scale=1"> for mobile support.'));
  } else {
    issues.push(formatIssue('pass', 'Viewport meta tag present', ''));
  }

  // --- Charset ---
  const charset = $('meta[charset]').attr('charset') || $('meta[http-equiv="Content-Type"]').attr('content') || '';
  data.charset = charset;
  if (!charset) {
    issues.push(formatIssue('warning', 'Missing charset declaration', 'Add <meta charset="UTF-8"> for proper character encoding.'));
  }

  // --- Open Graph ---
  const ogTags = {};
  $('meta[property^="og:"]').each((_, el) => {
    ogTags[$(el).attr('property')] = $(el).attr('content');
  });
  data.openGraph = ogTags;
  if (!ogTags['og:title'] || !ogTags['og:description'] || !ogTags['og:image']) {
    const missing = ['og:title', 'og:description', 'og:image'].filter((t) => !ogTags[t]);
    issues.push(formatIssue('warning', `Missing Open Graph tags: ${missing.join(', ')}`, 'Add OG tags for better social media sharing previews.'));
  } else {
    issues.push(formatIssue('pass', 'Open Graph tags are configured', ''));
  }

  // --- Twitter Card ---
  const twitterTags = {};
  $('meta[name^="twitter:"]').each((_, el) => {
    twitterTags[$(el).attr('name')] = $(el).attr('content');
  });
  data.twitterCard = twitterTags;
  if (!twitterTags['twitter:card']) {
    issues.push(formatIssue('info', 'Missing Twitter Card tags', 'Add Twitter Card meta tags for better Twitter sharing.'));
  }

  // --- Language ---
  const lang = $('html').attr('lang') || '';
  data.lang = lang;
  if (!lang) {
    issues.push(formatIssue('warning', 'Missing lang attribute on <html>', 'Add lang="en" (or appropriate language) to the <html> tag.'));
  } else {
    issues.push(formatIssue('pass', `Language declared: ${lang}`, ''));
  }

  const checks = issues.map((i) => ({ passed: i.severity === 'pass', ...i }));

  return { category: 'meta', data, issues, checks };
}

module.exports = { analyzeMeta };
