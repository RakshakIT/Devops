const { fetchPage } = require('./utils/fetcher');
const { calculateCategoryScore, calculateOverallScore, getScoreGrade } = require('./utils/scoring');
const { analyzeMeta } = require('./analyzers/meta-analyzer');
const { analyzeContent } = require('./analyzers/content-analyzer');
const { analyzeTechnical } = require('./analyzers/technical-analyzer');
const { analyzeKeywords } = require('./analyzers/keyword-analyzer');
const { analyzeLinks } = require('./analyzers/link-analyzer');
const { generateSitemap } = require('./generators/sitemap-generator');
const { generateRobots, analyzeRobots } = require('./generators/robots-generator');
const { generateHtmlReport, generateJsonReport } = require('./generators/report-generator');
const { generateMetaTags } = require('./generators/meta-tags-generator');
const {
  generateWebsiteSchema,
  generateOrganizationSchema,
  generateArticleSchema,
  generateBreadcrumbSchema,
  generateFaqSchema,
  generateLocalBusinessSchema,
  generateProductSchema,
  wrapInScriptTag,
} = require('./generators/structured-data-generator');

/**
 * Run a full SEO audit on a URL.
 */
async function runAudit(url, options = {}) {
  const {
    targetKeywords = [],
    checkBrokenLinks = false,
  } = options;

  // Fetch the page
  const pageData = await fetchPage(url);

  // Run all analyzers
  const metaResult = analyzeMeta(pageData.$, url);
  const contentResult = analyzeContent(pageData.$, url);
  const technicalResult = analyzeTechnical(pageData.$, pageData);
  const keywordResult = analyzeKeywords(pageData.$, url, targetKeywords);
  const linkResult = await analyzeLinks(pageData.$, url, { checkBroken: checkBrokenLinks });

  // Calculate scores
  const categoryScores = {
    meta: calculateCategoryScore(metaResult.checks),
    content: calculateCategoryScore(contentResult.checks),
    technical: calculateCategoryScore(technicalResult.checks),
    links: calculateCategoryScore(linkResult.checks),
  };

  const overallScore = calculateOverallScore(categoryScores);
  const grade = getScoreGrade(overallScore);

  // Compile results
  const results = {
    url,
    timestamp: new Date().toISOString(),
    overall: overallScore,
    grade,
    categories: {
      meta: {
        score: categoryScores.meta,
        issues: metaResult.issues,
        data: metaResult.data,
      },
      content: {
        score: categoryScores.content,
        issues: contentResult.issues,
        data: contentResult.data,
      },
      technical: {
        score: categoryScores.technical,
        issues: technicalResult.issues,
        data: technicalResult.data,
      },
      links: {
        score: categoryScores.links,
        issues: linkResult.issues,
        data: linkResult.data,
      },
    },
    keywords: keywordResult.data.topKeywords || [],
    keywordPhrases: keywordResult.data.topPhrases || {},
    targetKeywordAnalysis: keywordResult.data.targetKeywordAnalysis || [],
    pageMetrics: {
      loadTime: pageData.loadTime,
      pageSize: pageData.contentLength,
      statusCode: pageData.statusCode,
      wordCount: contentResult.data.wordCount,
    },
  };

  return results;
}

module.exports = {
  // Core audit
  runAudit,

  // Individual analyzers
  analyzeMeta,
  analyzeContent,
  analyzeTechnical,
  analyzeKeywords,
  analyzeLinks,

  // Generators
  generateSitemap,
  generateRobots,
  analyzeRobots,
  generateMetaTags,
  generateHtmlReport,
  generateJsonReport,

  // Structured data
  generateWebsiteSchema,
  generateOrganizationSchema,
  generateArticleSchema,
  generateBreadcrumbSchema,
  generateFaqSchema,
  generateLocalBusinessSchema,
  generateProductSchema,
  wrapInScriptTag,

  // Utilities
  fetchPage,
};
