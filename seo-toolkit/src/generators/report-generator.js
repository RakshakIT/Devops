const fs = require('fs');
const path = require('path');
const { getScoreGrade } = require('../utils/scoring');

/**
 * Generates a full HTML report from analysis results.
 */
function generateHtmlReport(results, outputPath) {
  const { url, overall, categories, timestamp } = results;
  const grade = getScoreGrade(overall);

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SEO Audit Report - ${escapeHtml(url)}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f172a; color: #e2e8f0; line-height: 1.6; }
    .container { max-width: 1000px; margin: 0 auto; padding: 2rem; }
    .header { text-align: center; margin-bottom: 3rem; padding: 2rem; background: linear-gradient(135deg, #1e293b, #334155); border-radius: 16px; border: 1px solid #475569; }
    .header h1 { font-size: 1.8rem; margin-bottom: 0.5rem; color: #f1f5f9; }
    .header .url { color: #94a3b8; font-size: 0.95rem; word-break: break-all; }
    .header .date { color: #64748b; font-size: 0.85rem; margin-top: 0.5rem; }
    .score-circle { width: 140px; height: 140px; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; margin: 1.5rem auto; font-size: 2.5rem; font-weight: 800; border: 6px solid; }
    .score-a { border-color: #22c55e; color: #22c55e; background: rgba(34,197,94,0.1); }
    .score-b { border-color: #84cc16; color: #84cc16; background: rgba(132,204,22,0.1); }
    .score-c { border-color: #eab308; color: #eab308; background: rgba(234,179,8,0.1); }
    .score-d { border-color: #f97316; color: #f97316; background: rgba(249,115,22,0.1); }
    .score-f { border-color: #ef4444; color: #ef4444; background: rgba(239,68,68,0.1); }
    .score-label { font-size: 0.75rem; font-weight: 400; text-transform: uppercase; letter-spacing: 1px; }
    .categories { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 1rem; margin: 2rem 0; }
    .cat-card { background: #1e293b; border-radius: 12px; padding: 1.2rem; text-align: center; border: 1px solid #334155; }
    .cat-card .cat-score { font-size: 1.8rem; font-weight: 700; }
    .cat-card .cat-name { font-size: 0.8rem; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; margin-top: 0.3rem; }
    .section { background: #1e293b; border-radius: 12px; padding: 1.5rem; margin-bottom: 1.5rem; border: 1px solid #334155; }
    .section h2 { font-size: 1.2rem; margin-bottom: 1rem; color: #f1f5f9; border-bottom: 1px solid #334155; padding-bottom: 0.5rem; }
    .issue { padding: 0.8rem 1rem; margin-bottom: 0.5rem; border-radius: 8px; font-size: 0.9rem; }
    .issue-critical { background: rgba(239,68,68,0.1); border-left: 4px solid #ef4444; }
    .issue-warning { background: rgba(234,179,8,0.1); border-left: 4px solid #eab308; }
    .issue-info { background: rgba(59,130,246,0.1); border-left: 4px solid #3b82f6; }
    .issue-pass { background: rgba(34,197,94,0.1); border-left: 4px solid #22c55e; }
    .issue .severity { font-weight: 600; text-transform: uppercase; font-size: 0.7rem; letter-spacing: 1px; margin-bottom: 0.2rem; }
    .issue .message { color: #e2e8f0; }
    .issue .recommendation { color: #94a3b8; font-size: 0.85rem; margin-top: 0.3rem; font-style: italic; }
    .keywords-table { width: 100%; border-collapse: collapse; margin-top: 0.5rem; }
    .keywords-table th, .keywords-table td { padding: 0.5rem 0.8rem; text-align: left; border-bottom: 1px solid #334155; }
    .keywords-table th { color: #94a3b8; font-size: 0.75rem; text-transform: uppercase; }
    .keywords-table td { font-size: 0.9rem; }
    .bar { height: 6px; background: #334155; border-radius: 3px; overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 3px; }
    .footer { text-align: center; color: #475569; font-size: 0.8rem; margin-top: 2rem; padding: 1rem; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>SEO Audit Report</h1>
      <div class="url">${escapeHtml(url)}</div>
      <div class="date">Generated: ${timestamp}</div>
      <div class="score-circle score-${grade.grade.toLowerCase()}">
        ${overall}
        <span class="score-label">${grade.label}</span>
      </div>
    </div>

    <div class="categories">
      ${Object.entries(categories).map(([name, cat]) => `
        <div class="cat-card">
          <div class="cat-score" style="color: ${getScoreColor(cat.score)}">${cat.score}</div>
          <div class="cat-name">${name}</div>
        </div>
      `).join('')}
    </div>

    ${Object.entries(categories).map(([name, cat]) => `
      <div class="section">
        <h2>${capitalize(name)} (${cat.score}/100)</h2>
        ${cat.issues.map((issue) => `
          <div class="issue issue-${issue.severity}">
            <div class="severity">${issue.severity}</div>
            <div class="message">${escapeHtml(issue.message)}</div>
            ${issue.recommendation ? `<div class="recommendation">${escapeHtml(issue.recommendation)}</div>` : ''}
          </div>
        `).join('')}
      </div>
    `).join('')}

    ${results.keywords ? `
      <div class="section">
        <h2>Top Keywords</h2>
        <table class="keywords-table">
          <tr><th>Keyword</th><th>Count</th><th>Density</th><th></th></tr>
          ${results.keywords.slice(0, 15).map((kw) => `
            <tr>
              <td>${escapeHtml(kw.word)}</td>
              <td>${kw.count}</td>
              <td>${kw.density}</td>
              <td><div class="bar"><div class="bar-fill" style="width: ${Math.min(parseFloat(kw.density) * 20, 100)}%; background: ${getScoreColor(100 - parseFloat(kw.density) * 20)}"></div></div></td>
            </tr>
          `).join('')}
        </table>
      </div>
    ` : ''}

    <div class="footer">
      Generated by SEO Toolkit &mdash; ${timestamp}
    </div>
  </div>
</body>
</html>`;

  if (outputPath) {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, html, 'utf8');
  }

  return html;
}

/**
 * Generates a JSON report.
 */
function generateJsonReport(results, outputPath) {
  const json = JSON.stringify(results, null, 2);
  if (outputPath) {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, json, 'utf8');
  }
  return json;
}

function getScoreColor(score) {
  if (score >= 90) return '#22c55e';
  if (score >= 80) return '#84cc16';
  if (score >= 70) return '#eab308';
  if (score >= 50) return '#f97316';
  return '#ef4444';
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

module.exports = { generateHtmlReport, generateJsonReport };
