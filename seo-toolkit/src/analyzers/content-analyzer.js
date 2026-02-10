const { formatIssue } = require('../utils/scoring');

/**
 * Analyzes page content: headings, images, links, text quality.
 */
function analyzeContent($, url) {
  const issues = [];
  const data = {};

  // --- Heading Structure ---
  const headings = { h1: [], h2: [], h3: [], h4: [], h5: [], h6: [] };
  for (let i = 1; i <= 6; i++) {
    $(`h${i}`).each((_, el) => {
      headings[`h${i}`].push($(el).text().trim());
    });
  }
  data.headings = headings;

  if (headings.h1.length === 0) {
    issues.push(formatIssue('critical', 'Missing H1 tag', 'Add exactly one H1 tag containing your primary keyword.'));
  } else if (headings.h1.length > 1) {
    issues.push(formatIssue('warning', `Multiple H1 tags found (${headings.h1.length})`, 'Use only one H1 per page for clear topic hierarchy.'));
  } else {
    issues.push(formatIssue('pass', `H1 tag present: "${headings.h1[0]}"`, ''));
  }

  if (headings.h2.length === 0) {
    issues.push(formatIssue('warning', 'No H2 tags found', 'Add H2 subheadings to structure your content and include secondary keywords.'));
  } else {
    issues.push(formatIssue('pass', `${headings.h2.length} H2 tag(s) found`, ''));
  }

  // Check heading hierarchy (no skipping levels)
  const usedLevels = [];
  for (let i = 1; i <= 6; i++) {
    if (headings[`h${i}`].length > 0) usedLevels.push(i);
  }
  for (let i = 1; i < usedLevels.length; i++) {
    if (usedLevels[i] - usedLevels[i - 1] > 1) {
      issues.push(formatIssue('warning',
        `Heading hierarchy skips from H${usedLevels[i - 1]} to H${usedLevels[i]}`,
        'Maintain sequential heading hierarchy (H1 > H2 > H3) for accessibility and SEO.'
      ));
    }
  }

  // --- Images ---
  const images = [];
  $('img').each((_, el) => {
    images.push({
      src: $(el).attr('src') || '',
      alt: $(el).attr('alt'),
      width: $(el).attr('width'),
      height: $(el).attr('height'),
      loading: $(el).attr('loading'),
    });
  });
  data.images = images;

  const imagesWithoutAlt = images.filter((img) => !img.alt && img.alt !== '');
  const imagesWithEmptyAlt = images.filter((img) => img.alt === '');
  const imagesWithoutDimensions = images.filter((img) => !img.width || !img.height);
  const imagesWithoutLazy = images.filter((img) => img.loading !== 'lazy');

  if (imagesWithoutAlt.length > 0) {
    issues.push(formatIssue('critical',
      `${imagesWithoutAlt.length} image(s) missing alt attribute`,
      'Add descriptive alt text to all images for accessibility and SEO.'
    ));
  } else if (images.length > 0) {
    issues.push(formatIssue('pass', 'All images have alt attributes', ''));
  }

  if (imagesWithoutDimensions.length > 0) {
    issues.push(formatIssue('info',
      `${imagesWithoutDimensions.length} image(s) missing width/height`,
      'Set explicit dimensions to prevent layout shifts (improves CLS score).'
    ));
  }

  if (imagesWithoutLazy.length > 2) {
    issues.push(formatIssue('info',
      `${imagesWithoutLazy.length} image(s) not using lazy loading`,
      'Add loading="lazy" to below-the-fold images for faster page loads.'
    ));
  }

  // --- Links ---
  const links = { internal: [], external: [], broken: [] };
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href') || '';
    const rel = $(el).attr('rel') || '';
    const text = $(el).text().trim();

    if (href.startsWith('http') && !href.includes(new URL(url).hostname)) {
      links.external.push({ href, text, rel, nofollow: rel.includes('nofollow') });
    } else if (href.startsWith('/') || href.startsWith('http')) {
      links.internal.push({ href, text });
    }
  });
  data.links = links;

  if (links.internal.length === 0) {
    issues.push(formatIssue('warning', 'No internal links found', 'Add internal links to help search engines discover and rank your pages.'));
  } else {
    issues.push(formatIssue('pass', `${links.internal.length} internal link(s) found`, ''));
  }

  // Check for empty anchor text
  const emptyAnchors = [...links.internal, ...links.external].filter((l) => !l.text);
  if (emptyAnchors.length > 0) {
    issues.push(formatIssue('warning',
      `${emptyAnchors.length} link(s) with empty anchor text`,
      'Use descriptive anchor text for better link context signals.'
    ));
  }

  // --- Word Count ---
  const bodyText = $('body').text().replace(/\s+/g, ' ').trim();
  const wordCount = bodyText.split(/\s+/).filter(Boolean).length;
  data.wordCount = wordCount;

  if (wordCount < 300) {
    issues.push(formatIssue('warning',
      `Low word count (${wordCount} words)`,
      'Aim for at least 300+ words of quality content for better rankings.'
    ));
  } else if (wordCount >= 300 && wordCount < 1000) {
    issues.push(formatIssue('info', `Word count: ${wordCount}`, 'Consider expanding to 1000+ words for competitive keywords.'));
  } else {
    issues.push(formatIssue('pass', `Good word count: ${wordCount} words`, ''));
  }

  // --- Paragraph Length ---
  const paragraphs = [];
  $('p').each((_, el) => {
    const text = $(el).text().trim();
    if (text) paragraphs.push(text);
  });
  const longParagraphs = paragraphs.filter((p) => p.split(/\s+/).length > 150);
  if (longParagraphs.length > 0) {
    issues.push(formatIssue('info',
      `${longParagraphs.length} paragraph(s) exceed 150 words`,
      'Break up long paragraphs for better readability and user engagement.'
    ));
  }

  const checks = issues.map((i) => ({ passed: i.severity === 'pass', ...i }));

  return { category: 'content', data, issues, checks };
}

module.exports = { analyzeContent };
