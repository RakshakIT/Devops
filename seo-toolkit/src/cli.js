#!/usr/bin/env node

const { Command } = require('commander');
const chalk = require('chalk');
const ora = require('ora');
const Table = require('cli-table3');
const fs = require('fs');
const path = require('path');

const { runAudit, fetchPage } = require('./index');
const { analyzeMeta } = require('./analyzers/meta-analyzer');
const { analyzeContent } = require('./analyzers/content-analyzer');
const { analyzeTechnical } = require('./analyzers/technical-analyzer');
const { analyzeKeywords } = require('./analyzers/keyword-analyzer');
const { analyzeLinks } = require('./analyzers/link-analyzer');
const { generateSitemap } = require('./generators/sitemap-generator');
const { generateRobots } = require('./generators/robots-generator');
const { generateMetaTags } = require('./generators/meta-tags-generator');
const { generateHtmlReport, generateJsonReport } = require('./generators/report-generator');
const { getScoreGrade } = require('./utils/scoring');
const {
  generateWebsiteSchema,
  generateOrganizationSchema,
  generateArticleSchema,
  generateFaqSchema,
  generateLocalBusinessSchema,
  wrapInScriptTag,
} = require('./generators/structured-data-generator');

const program = new Command();

program
  .name('seo-toolkit')
  .description('Powerful SEO automation toolkit for auditing, analyzing, and optimizing websites')
  .version('1.0.0');

// ──────────────────────────────────────────────────────────────
// AUDIT COMMAND - Full SEO audit
// ──────────────────────────────────────────────────────────────
program
  .command('audit <url>')
  .description('Run a full SEO audit on a URL')
  .option('-k, --keywords <keywords>', 'Comma-separated target keywords to check', '')
  .option('-o, --output <path>', 'Save report to file (html or json)')
  .option('--check-links', 'Check for broken links (slower)', false)
  .option('--json', 'Output results as JSON', false)
  .action(async (url, opts) => {
    const spinner = ora('Analyzing page...').start();

    try {
      url = normalizeInputUrl(url);
      const keywords = opts.keywords ? opts.keywords.split(',').map((k) => k.trim()) : [];
      const results = await runAudit(url, {
        targetKeywords: keywords,
        checkBrokenLinks: opts.checkLinks,
      });

      spinner.stop();

      if (opts.json) {
        console.log(JSON.stringify(results, null, 2));
      } else {
        printAuditReport(results);
      }

      // Save report if output specified
      if (opts.output) {
        const ext = path.extname(opts.output).toLowerCase();
        if (ext === '.html') {
          generateHtmlReport(results, opts.output);
          console.log(chalk.green(`\nHTML report saved to: ${opts.output}`));
        } else {
          generateJsonReport(results, opts.output);
          console.log(chalk.green(`\nJSON report saved to: ${opts.output}`));
        }
      }
    } catch (err) {
      spinner.fail(chalk.red(`Audit failed: ${err.message}`));
      process.exit(1);
    }
  });

// ──────────────────────────────────────────────────────────────
// KEYWORDS COMMAND - Keyword analysis
// ──────────────────────────────────────────────────────────────
program
  .command('keywords <url>')
  .description('Analyze keyword density and usage on a page')
  .option('-t, --target <keywords>', 'Comma-separated target keywords', '')
  .option('-n, --top <number>', 'Number of top keywords to show', '20')
  .action(async (url, opts) => {
    const spinner = ora('Analyzing keywords...').start();

    try {
      url = normalizeInputUrl(url);
      const pageData = await fetchPage(url);
      const keywords = opts.target ? opts.target.split(',').map((k) => k.trim()) : [];
      const result = analyzeKeywords(pageData.$, url, keywords);

      spinner.stop();

      console.log(chalk.bold.cyan('\n  KEYWORD ANALYSIS'));
      console.log(chalk.gray(`  ${url}\n`));

      // Top keywords table
      const table = new Table({
        head: ['Rank', 'Keyword', 'Count', 'Density'].map((h) => chalk.gray(h)),
        style: { head: [], border: ['gray'] },
      });

      const top = parseInt(opts.top, 10) || 20;
      result.data.topKeywords.slice(0, top).forEach((kw, i) => {
        table.push([i + 1, kw.word, kw.count, kw.density]);
      });

      console.log(table.toString());

      // Phrases
      if (result.data.topPhrases.twoWord.length > 0) {
        console.log(chalk.bold('\n  Top 2-Word Phrases:'));
        result.data.topPhrases.twoWord.slice(0, 10).forEach((p) => {
          console.log(`    "${p.phrase}" (${p.count}x)`);
        });
      }

      if (result.data.topPhrases.threeWord.length > 0) {
        console.log(chalk.bold('\n  Top 3-Word Phrases:'));
        result.data.topPhrases.threeWord.slice(0, 10).forEach((p) => {
          console.log(`    "${p.phrase}" (${p.count}x)`);
        });
      }

      // Target keyword analysis
      if (result.data.targetKeywordAnalysis) {
        console.log(chalk.bold.yellow('\n  TARGET KEYWORD PLACEMENT:'));
        for (const kw of result.data.targetKeywordAnalysis) {
          console.log(chalk.bold(`\n  "${kw.keyword}" - ${kw.occurrences} occurrences (${kw.density})`));
          const p = kw.placement;
          console.log(`    In title:         ${p.inTitle ? chalk.green('YES') : chalk.red('NO')}`);
          console.log(`    In H1:            ${p.inH1 ? chalk.green('YES') : chalk.red('NO')}`);
          console.log(`    In description:   ${p.inDescription ? chalk.green('YES') : chalk.red('NO')}`);
          console.log(`    In URL:           ${p.inUrl ? chalk.green('YES') : chalk.red('NO')}`);
          console.log(`    In first 100w:    ${p.inFirst100Words ? chalk.green('YES') : chalk.red('NO')}`);
          console.log(`    In H2:            ${p.inH2 ? chalk.green('YES') : chalk.red('NO')}`);
        }
      }

      console.log('');
    } catch (err) {
      spinner.fail(chalk.red(`Analysis failed: ${err.message}`));
      process.exit(1);
    }
  });

// ──────────────────────────────────────────────────────────────
// SITEMAP COMMAND - Generate XML sitemap
// ──────────────────────────────────────────────────────────────
program
  .command('sitemap <url>')
  .description('Crawl a website and generate an XML sitemap')
  .option('-m, --max <pages>', 'Maximum pages to crawl', '50')
  .option('-o, --output <path>', 'Output file path', 'sitemap.xml')
  .action(async (url, opts) => {
    const spinner = ora('Crawling website...').start();

    try {
      url = normalizeInputUrl(url);
      const maxPages = parseInt(opts.max, 10) || 50;

      const result = await generateSitemap(url, {
        maxPages,
        onProgress: (visited, queued) => {
          spinner.text = `Crawling... ${visited} pages found, ${queued} in queue`;
        },
      });

      spinner.succeed(`Crawled ${result.pageCount} pages`);

      fs.writeFileSync(opts.output, result.xml, 'utf8');
      console.log(chalk.green(`Sitemap saved to: ${opts.output}`));
      console.log(chalk.gray(`Pages found: ${result.pageCount}`));
    } catch (err) {
      spinner.fail(chalk.red(`Sitemap generation failed: ${err.message}`));
      process.exit(1);
    }
  });

// ──────────────────────────────────────────────────────────────
// ROBOTS COMMAND - Generate robots.txt
// ──────────────────────────────────────────────────────────────
program
  .command('robots')
  .description('Generate a robots.txt file')
  .option('-s, --sitemap <url>', 'Sitemap URL to include')
  .option('-d, --disallow <paths>', 'Comma-separated paths to disallow', '')
  .option('-a, --allow <paths>', 'Comma-separated paths to allow', '')
  .option('--block-ai', 'Block AI training crawlers', false)
  .option('--delay <seconds>', 'Crawl delay in seconds')
  .option('-o, --output <path>', 'Output file path', 'robots.txt')
  .action((opts) => {
    const content = generateRobots({
      sitemapUrl: opts.sitemap || '',
      disallowPaths: opts.disallow ? opts.disallow.split(',').map((p) => p.trim()) : [],
      allowPaths: opts.allow ? opts.allow.split(',').map((p) => p.trim()) : [],
      crawlDelay: opts.delay ? parseInt(opts.delay, 10) : null,
      blockAiBots: opts.blockAi,
    });

    fs.writeFileSync(opts.output, content, 'utf8');
    console.log(chalk.green(`robots.txt saved to: ${opts.output}`));
    console.log(chalk.gray('\nPreview:'));
    console.log(content);
  });

// ──────────────────────────────────────────────────────────────
// META COMMAND - Generate meta tags
// ──────────────────────────────────────────────────────────────
program
  .command('meta')
  .description('Generate optimized meta tags, Open Graph, and Twitter Card markup')
  .requiredOption('--title <title>', 'Page title')
  .option('--description <desc>', 'Meta description')
  .option('--url <url>', 'Page URL')
  .option('--image <url>', 'OG/Twitter image URL')
  .option('--site-name <name>', 'Site name for OG')
  .option('--twitter <handle>', 'Twitter @handle')
  .option('--canonical <url>', 'Canonical URL')
  .option('--keywords <keywords>', 'Meta keywords')
  .option('-o, --output <path>', 'Save to file')
  .action((opts) => {
    const tags = generateMetaTags({
      title: opts.title,
      description: opts.description || '',
      url: opts.url || '',
      image: opts.image || '',
      siteName: opts.siteName || '',
      twitterSite: opts.twitter || '',
      canonical: opts.canonical || '',
      keywords: opts.keywords || '',
    });

    console.log(chalk.bold.cyan('\n  Generated Meta Tags:\n'));
    console.log(tags);

    if (opts.output) {
      fs.writeFileSync(opts.output, tags, 'utf8');
      console.log(chalk.green(`\nSaved to: ${opts.output}`));
    }
    console.log('');
  });

// ──────────────────────────────────────────────────────────────
// SCHEMA COMMAND - Generate structured data
// ──────────────────────────────────────────────────────────────
program
  .command('schema <type>')
  .description('Generate Schema.org structured data (types: website, organization, article, faq, local-business)')
  .option('--name <name>', 'Name/title')
  .option('--url <url>', 'URL')
  .option('--description <desc>', 'Description')
  .option('--image <url>', 'Image URL')
  .option('--author <name>', 'Author name')
  .option('--phone <number>', 'Phone number')
  .option('--address <address>', 'Address (street, city, state, zip)')
  .option('-o, --output <path>', 'Save to file')
  .action((type, opts) => {
    let schema;

    switch (type.toLowerCase()) {
      case 'website':
        schema = generateWebsiteSchema({
          name: opts.name || 'My Website',
          url: opts.url || 'https://example.com',
          description: opts.description || '',
        });
        break;
      case 'organization':
        schema = generateOrganizationSchema({
          name: opts.name || 'My Company',
          url: opts.url || 'https://example.com',
          description: opts.description || '',
          phone: opts.phone || '',
        });
        break;
      case 'article':
        schema = generateArticleSchema({
          title: opts.name || 'Article Title',
          description: opts.description || '',
          author: opts.author || 'Author',
          image: opts.image || '',
          publisherName: 'Publisher',
          datePublished: new Date().toISOString(),
        });
        break;
      case 'faq':
        schema = generateFaqSchema([
          { question: 'Sample Question 1?', answer: 'Sample answer 1.' },
          { question: 'Sample Question 2?', answer: 'Sample answer 2.' },
        ]);
        console.log(chalk.yellow('\n  Note: Edit the generated JSON to add your actual FAQ content.\n'));
        break;
      case 'local-business':
        schema = generateLocalBusinessSchema({
          name: opts.name || 'Business Name',
          url: opts.url || '',
          phone: opts.phone || '',
          image: opts.image || '',
          street: '',
          city: '',
          state: '',
          zip: '',
        });
        break;
      default:
        console.log(chalk.red(`Unknown schema type: ${type}`));
        console.log('Available types: website, organization, article, faq, local-business');
        process.exit(1);
    }

    const scriptTag = wrapInScriptTag(schema);
    console.log(chalk.bold.cyan(`\n  Generated ${type} Schema:\n`));
    console.log(scriptTag);

    if (opts.output) {
      fs.writeFileSync(opts.output, scriptTag, 'utf8');
      console.log(chalk.green(`\nSaved to: ${opts.output}`));
    }
    console.log('');
  });

// ──────────────────────────────────────────────────────────────
// COMPARE COMMAND - Compare two URLs
// ──────────────────────────────────────────────────────────────
program
  .command('compare <url1> <url2>')
  .description('Compare SEO metrics of two URLs side-by-side')
  .action(async (url1, url2) => {
    const spinner = ora('Analyzing both pages...').start();

    try {
      url1 = normalizeInputUrl(url1);
      url2 = normalizeInputUrl(url2);

      const [result1, result2] = await Promise.all([
        runAudit(url1),
        runAudit(url2),
      ]);

      spinner.stop();

      console.log(chalk.bold.cyan('\n  SEO COMPARISON\n'));

      const table = new Table({
        head: ['Metric', truncate(url1, 30), truncate(url2, 30)].map((h) => chalk.gray(h)),
        style: { head: [], border: ['gray'] },
        colWidths: [22, 32, 32],
      });

      table.push(
        ['Overall Score', colorScore(result1.overall), colorScore(result2.overall)],
        ['Grade', result1.grade.grade, result2.grade.grade],
        ['Meta Score', colorScore(result1.categories.meta.score), colorScore(result2.categories.meta.score)],
        ['Content Score', colorScore(result1.categories.content.score), colorScore(result2.categories.content.score)],
        ['Technical Score', colorScore(result1.categories.technical.score), colorScore(result2.categories.technical.score)],
        ['Links Score', colorScore(result1.categories.links.score), colorScore(result2.categories.links.score)],
        ['Load Time', `${result1.pageMetrics.loadTime}ms`, `${result2.pageMetrics.loadTime}ms`],
        ['Page Size', formatBytes(result1.pageMetrics.pageSize), formatBytes(result2.pageMetrics.pageSize)],
        ['Word Count', result1.pageMetrics.wordCount, result2.pageMetrics.wordCount],
      );

      console.log(table.toString());
      console.log('');
    } catch (err) {
      spinner.fail(chalk.red(`Comparison failed: ${err.message}`));
      process.exit(1);
    }
  });

// ──────────────────────────────────────────────────────────────
// HELPERS
// ──────────────────────────────────────────────────────────────
function normalizeInputUrl(url) {
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = 'https://' + url;
  }
  return url;
}

function printAuditReport(results) {
  const grade = results.grade;

  console.log(chalk.bold.cyan('\n  ╔══════════════════════════════════════╗'));
  console.log(chalk.bold.cyan('  ║         SEO AUDIT REPORT             ║'));
  console.log(chalk.bold.cyan('  ╚══════════════════════════════════════╝\n'));

  console.log(chalk.gray(`  URL: ${results.url}`));
  console.log(chalk.gray(`  Date: ${results.timestamp}\n`));

  // Overall score
  const scoreColor = grade.grade === 'A' ? chalk.green : grade.grade === 'B' ? chalk.greenBright : grade.grade === 'C' ? chalk.yellow : grade.grade === 'D' ? chalk.hex('#FFA500') : chalk.red;

  console.log(`  Overall Score: ${scoreColor.bold(results.overall + '/100')} (${grade.grade} - ${grade.label})\n`);

  // Category scores
  const scoreTable = new Table({
    head: ['Category', 'Score', 'Rating'].map((h) => chalk.gray(h)),
    style: { head: [], border: ['gray'] },
  });

  for (const [name, cat] of Object.entries(results.categories)) {
    const g = getScoreGrade(cat.score);
    scoreTable.push([
      name.charAt(0).toUpperCase() + name.slice(1),
      colorScore(cat.score),
      `${g.grade} - ${g.label}`,
    ]);
  }

  console.log(scoreTable.toString());

  // Issues by category
  for (const [name, cat] of Object.entries(results.categories)) {
    const criticalCount = cat.issues.filter((i) => i.severity === 'critical').length;
    const warningCount = cat.issues.filter((i) => i.severity === 'warning').length;

    console.log(chalk.bold(`\n  ${name.toUpperCase()} ISSUES`));
    if (criticalCount > 0) console.log(chalk.red(`  ${criticalCount} critical`));
    if (warningCount > 0) console.log(chalk.yellow(`  ${warningCount} warnings`));

    for (const issue of cat.issues) {
      const icon = issue.severity === 'critical' ? chalk.red('  ✗')
        : issue.severity === 'warning' ? chalk.yellow('  !')
        : issue.severity === 'pass' ? chalk.green('  ✓')
        : chalk.blue('  ℹ');

      console.log(`${icon} ${issue.message}`);
      if (issue.recommendation && issue.severity !== 'pass') {
        console.log(chalk.gray(`      → ${issue.recommendation}`));
      }
    }
  }

  // Quick metrics
  console.log(chalk.bold('\n  PAGE METRICS'));
  console.log(`  Load Time:  ${results.pageMetrics.loadTime}ms`);
  console.log(`  Page Size:  ${formatBytes(results.pageMetrics.pageSize)}`);
  console.log(`  Word Count: ${results.pageMetrics.wordCount}`);
  console.log(`  Status:     ${results.pageMetrics.statusCode}`);

  // Top keywords
  if (results.keywords.length > 0) {
    console.log(chalk.bold('\n  TOP KEYWORDS'));
    results.keywords.slice(0, 10).forEach((kw, i) => {
      console.log(`  ${i + 1}. "${kw.word}" - ${kw.count}x (${kw.density})`);
    });
  }

  console.log('');
}

function colorScore(score) {
  if (score >= 90) return chalk.green(score.toString());
  if (score >= 80) return chalk.greenBright(score.toString());
  if (score >= 70) return chalk.yellow(score.toString());
  if (score >= 50) return chalk.hex('#FFA500')(score.toString());
  return chalk.red(score.toString());
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}

function truncate(str, len) {
  return str.length > len ? str.substring(0, len - 3) + '...' : str;
}

program.parse(process.argv);

if (!process.argv.slice(2).length) {
  program.outputHelp();
}
