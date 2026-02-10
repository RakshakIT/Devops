/**
 * SEO scoring utilities.
 * Calculates weighted scores for different SEO categories.
 */

const WEIGHTS = {
  meta: 25,
  content: 20,
  technical: 20,
  performance: 15,
  mobile: 10,
  links: 10,
};

function calculateCategoryScore(checks) {
  if (!checks.length) return 0;
  const passed = checks.filter((c) => c.passed).length;
  return Math.round((passed / checks.length) * 100);
}

function calculateOverallScore(categories) {
  let totalWeight = 0;
  let weightedSum = 0;

  for (const [category, score] of Object.entries(categories)) {
    const weight = WEIGHTS[category] || 10;
    weightedSum += score * weight;
    totalWeight += weight;
  }

  return Math.round(weightedSum / totalWeight);
}

function getScoreGrade(score) {
  if (score >= 90) return { grade: 'A', color: 'green', label: 'Excellent' };
  if (score >= 80) return { grade: 'B', color: 'greenBright', label: 'Good' };
  if (score >= 70) return { grade: 'C', color: 'yellow', label: 'Needs Improvement' };
  if (score >= 50) return { grade: 'D', color: 'rgb(255,165,0)', label: 'Poor' };
  return { grade: 'F', color: 'red', label: 'Critical' };
}

function formatIssue(severity, message, recommendation) {
  const icons = { critical: '[CRITICAL]', warning: '[WARNING]', info: '[INFO]', pass: '[PASS]' };
  return {
    severity,
    icon: icons[severity] || icons.info,
    message,
    recommendation,
  };
}

module.exports = { calculateCategoryScore, calculateOverallScore, getScoreGrade, formatIssue, WEIGHTS };
