const { formatIssue } = require('../utils/scoring');

/**
 * Analyzes keyword usage, density, and placement across the page.
 */
function analyzeKeywords($, url, targetKeywords = []) {
  const issues = [];
  const data = {};

  const bodyText = $('body').text().replace(/\s+/g, ' ').trim().toLowerCase();
  const words = bodyText.split(/\s+/).filter(Boolean);
  const totalWords = words.length;

  // --- Word Frequency (auto-detect top keywords) ---
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'from', 'is', 'it', 'this', 'that', 'are', 'was',
    'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'may', 'might', 'can', 'not', 'no', 'so', 'if', 'as', 'we',
    'they', 'he', 'she', 'you', 'i', 'my', 'your', 'our', 'their', 'its',
    'all', 'each', 'every', 'both', 'few', 'more', 'most', 'other', 'some',
    'such', 'than', 'too', 'very', 'just', 'about', 'above', 'after', 'again',
    'also', 'am', 'been', 'before', 'being', 'below', 'between', 'into', 'up',
    'out', 'over', 'under', 'here', 'there', 'when', 'where', 'which', 'while',
    'who', 'whom', 'what', 'how', 'why', 'then', 'once', 'only', 'own', 'same',
  ]);

  const frequency = {};
  for (const word of words) {
    const clean = word.replace(/[^a-z0-9]/g, '');
    if (clean.length > 2 && !stopWords.has(clean)) {
      frequency[clean] = (frequency[clean] || 0) + 1;
    }
  }

  // Sort by frequency
  const topKeywords = Object.entries(frequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([word, count]) => ({
      word,
      count,
      density: ((count / totalWords) * 100).toFixed(2) + '%',
    }));

  data.topKeywords = topKeywords;
  data.totalWords = totalWords;

  // --- N-gram analysis (2-word and 3-word phrases) ---
  const bigrams = {};
  const trigrams = {};
  for (let i = 0; i < words.length - 1; i++) {
    const w1 = words[i].replace(/[^a-z0-9]/g, '');
    const w2 = words[i + 1].replace(/[^a-z0-9]/g, '');
    if (w1.length > 2 && w2.length > 2 && !stopWords.has(w1) && !stopWords.has(w2)) {
      const bigram = `${w1} ${w2}`;
      bigrams[bigram] = (bigrams[bigram] || 0) + 1;
    }
    if (i < words.length - 2) {
      const w3 = words[i + 2].replace(/[^a-z0-9]/g, '');
      if (w1.length > 2 && w3.length > 2) {
        const trigram = `${w1} ${w2} ${w3}`;
        trigrams[trigram] = (trigrams[trigram] || 0) + 1;
      }
    }
  }

  data.topPhrases = {
    twoWord: Object.entries(bigrams).sort((a, b) => b[1] - a[1]).slice(0, 10)
      .map(([phrase, count]) => ({ phrase, count })),
    threeWord: Object.entries(trigrams).sort((a, b) => b[1] - a[1]).slice(0, 10)
      .map(([phrase, count]) => ({ phrase, count })),
  };

  // --- Target Keyword Analysis ---
  if (targetKeywords.length > 0) {
    data.targetKeywordAnalysis = [];

    for (const keyword of targetKeywords) {
      const kw = keyword.toLowerCase();
      const title = $('title').first().text().toLowerCase();
      const description = ($('meta[name="description"]').attr('content') || '').toLowerCase();
      const h1 = $('h1').first().text().toLowerCase();
      const h2Texts = [];
      $('h2').each((_, el) => h2Texts.push($(el).text().toLowerCase()));

      const inTitle = title.includes(kw);
      const inDescription = description.includes(kw);
      const inH1 = h1.includes(kw);
      const inH2 = h2Texts.some((t) => t.includes(kw));
      const inUrl = url.toLowerCase().includes(kw.replace(/\s+/g, '-'));
      const inFirst100Words = words.slice(0, 100).join(' ').includes(kw);

      const regex = new RegExp(kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      const occurrences = (bodyText.match(regex) || []).length;
      const density = totalWords > 0 ? ((occurrences / totalWords) * 100).toFixed(2) : '0.00';

      const analysis = {
        keyword: kw,
        occurrences,
        density: density + '%',
        placement: { inTitle, inDescription, inH1, inH2, inUrl, inFirst100Words },
      };
      data.targetKeywordAnalysis.push(analysis);

      // Generate issues for this keyword
      if (!inTitle) {
        issues.push(formatIssue('critical', `Target keyword "${kw}" not found in title`, 'Include your primary keyword naturally in the page title.'));
      } else {
        issues.push(formatIssue('pass', `Target keyword "${kw}" found in title`, ''));
      }

      if (!inH1) {
        issues.push(formatIssue('warning', `Target keyword "${kw}" not in H1`, 'Include the keyword in your H1 heading.'));
      }

      if (!inDescription) {
        issues.push(formatIssue('warning', `Target keyword "${kw}" not in meta description`, 'Use the keyword naturally in your meta description.'));
      }

      if (!inFirst100Words) {
        issues.push(formatIssue('info', `Target keyword "${kw}" not in first 100 words`, 'Place important keywords early in your content.'));
      }

      const densityNum = parseFloat(density);
      if (densityNum > 3) {
        issues.push(formatIssue('warning', `Keyword "${kw}" density too high (${density}%)`, 'Reduce keyword stuffing. Keep density between 1-3%.'));
      } else if (densityNum < 0.5 && occurrences > 0) {
        issues.push(formatIssue('info', `Keyword "${kw}" density low (${density}%)`, 'Consider using the keyword more naturally. Aim for 1-2%.'));
      } else if (occurrences > 0) {
        issues.push(formatIssue('pass', `Keyword "${kw}" density good (${density}%)`, ''));
      }
    }
  }

  // --- General keyword issues ---
  if (topKeywords.length > 0) {
    const topDensity = parseFloat(topKeywords[0].density);
    if (topDensity > 5) {
      issues.push(formatIssue('warning',
        `Potential keyword stuffing: "${topKeywords[0].word}" at ${topKeywords[0].density}`,
        'High keyword density may trigger spam filters. Diversify your content.'
      ));
    }
  }

  const checks = issues.map((i) => ({ passed: i.severity === 'pass', ...i }));

  return { category: 'keywords', data, issues, checks };
}

module.exports = { analyzeKeywords };
