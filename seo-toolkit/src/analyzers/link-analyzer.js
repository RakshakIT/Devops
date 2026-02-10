const { formatIssue } = require('../utils/scoring');
const { fetchPage } = require('../utils/fetcher');

/**
 * Deep link analysis: checks for broken links, redirect chains, nofollow usage.
 */
async function analyzeLinks($, url, options = {}) {
  const issues = [];
  const data = {};
  const checkBroken = options.checkBroken || false;
  const baseUrl = new URL(url);

  // Collect all links
  const allLinks = [];
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href') || '';
    const text = $(el).text().trim();
    const rel = $(el).attr('rel') || '';
    const title = $(el).attr('title') || '';

    let absoluteUrl = href;
    try {
      absoluteUrl = new URL(href, url).href;
    } catch (e) {
      // Invalid URL
    }

    allLinks.push({ href, absoluteUrl, text, rel, title });
  });

  // Categorize
  const internal = allLinks.filter((l) => {
    try { return new URL(l.absoluteUrl).hostname === baseUrl.hostname; }
    catch { return false; }
  });
  const external = allLinks.filter((l) => {
    try { return new URL(l.absoluteUrl).hostname !== baseUrl.hostname && l.href.startsWith('http'); }
    catch { return false; }
  });

  data.total = allLinks.length;
  data.internal = internal.length;
  data.external = external.length;
  data.internalLinks = internal;
  data.externalLinks = external;

  // --- Check for empty/generic anchor text ---
  const genericAnchors = ['click here', 'read more', 'here', 'link', 'learn more', 'more'];
  const badAnchors = allLinks.filter((l) => genericAnchors.includes(l.text.toLowerCase()));
  if (badAnchors.length > 0) {
    issues.push(formatIssue('warning',
      `${badAnchors.length} link(s) use generic anchor text ("click here", "read more")`,
      'Use descriptive, keyword-rich anchor text for better link signals.'
    ));
  }

  // --- Nofollow analysis ---
  const nofollowInternal = internal.filter((l) => l.rel.includes('nofollow'));
  if (nofollowInternal.length > 0) {
    issues.push(formatIssue('info',
      `${nofollowInternal.length} internal link(s) have nofollow`,
      'Avoid nofollowing internal links to allow PageRank to flow through your site.'
    ));
  }

  // --- External links without nofollow ---
  const followExternal = external.filter((l) => !l.rel.includes('nofollow') && !l.rel.includes('sponsored') && !l.rel.includes('ugc'));
  data.followExternal = followExternal.length;

  // --- Check for broken links (optional, slower) ---
  if (checkBroken) {
    const brokenLinks = [];
    const linksToCheck = [...internal.slice(0, 20), ...external.slice(0, 10)];

    for (const link of linksToCheck) {
      try {
        const response = await fetchPage(link.absoluteUrl);
        if (response.statusCode >= 400) {
          brokenLinks.push({ ...link, statusCode: response.statusCode });
        }
      } catch (e) {
        brokenLinks.push({ ...link, error: e.message });
      }
    }

    data.brokenLinks = brokenLinks;
    if (brokenLinks.length > 0) {
      issues.push(formatIssue('critical',
        `${brokenLinks.length} broken link(s) detected`,
        'Fix or remove broken links to improve user experience and crawlability.'
      ));
    } else {
      issues.push(formatIssue('pass', 'No broken links detected (sampled)', ''));
    }
  }

  // --- Link ratio ---
  if (external.length > internal.length * 2 && external.length > 5) {
    issues.push(formatIssue('info',
      `High external-to-internal link ratio (${external.length} ext / ${internal.length} int)`,
      'Balance your link profile with more internal links to retain link equity.'
    ));
  }

  if (internal.length > 0) {
    issues.push(formatIssue('pass', `${internal.length} internal links found`, ''));
  }
  if (external.length > 0) {
    issues.push(formatIssue('pass', `${external.length} external links found`, ''));
  }

  const checks = issues.map((i) => ({ passed: i.severity === 'pass', ...i }));

  return { category: 'links', data, issues, checks };
}

module.exports = { analyzeLinks };
