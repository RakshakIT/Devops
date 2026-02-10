/**
 * Generates optimized meta tags, Open Graph, and Twitter Card markup.
 */

function generateMetaTags(config) {
  const tags = [];

  // Basic meta tags
  tags.push(`<meta charset="${config.charset || 'UTF-8'}">`);
  tags.push('<meta name="viewport" content="width=device-width, initial-scale=1.0">');

  if (config.title) {
    tags.push(`<title>${escapeHtml(config.title)}</title>`);
  }

  if (config.description) {
    tags.push(`<meta name="description" content="${escapeAttr(config.description)}">`);
  }

  if (config.keywords) {
    tags.push(`<meta name="keywords" content="${escapeAttr(config.keywords)}">`);
  }

  if (config.author) {
    tags.push(`<meta name="author" content="${escapeAttr(config.author)}">`);
  }

  if (config.robots) {
    tags.push(`<meta name="robots" content="${escapeAttr(config.robots)}">`);
  } else {
    tags.push('<meta name="robots" content="index, follow">');
  }

  // Canonical URL
  if (config.canonical) {
    tags.push(`<link rel="canonical" href="${escapeAttr(config.canonical)}">`);
  }

  // Language alternates
  if (config.alternates) {
    for (const alt of config.alternates) {
      tags.push(`<link rel="alternate" hreflang="${alt.lang}" href="${escapeAttr(alt.url)}">`);
    }
  }

  // Open Graph
  tags.push('');
  tags.push('<!-- Open Graph / Facebook -->');
  tags.push(`<meta property="og:type" content="${config.ogType || 'website'}">`);
  if (config.title) tags.push(`<meta property="og:title" content="${escapeAttr(config.title)}">`);
  if (config.description) tags.push(`<meta property="og:description" content="${escapeAttr(config.description)}">`);
  if (config.url) tags.push(`<meta property="og:url" content="${escapeAttr(config.url)}">`);
  if (config.image) tags.push(`<meta property="og:image" content="${escapeAttr(config.image)}">`);
  if (config.siteName) tags.push(`<meta property="og:site_name" content="${escapeAttr(config.siteName)}">`);
  if (config.locale) tags.push(`<meta property="og:locale" content="${escapeAttr(config.locale)}">`);

  // Twitter Card
  tags.push('');
  tags.push('<!-- Twitter Card -->');
  tags.push(`<meta name="twitter:card" content="${config.twitterCard || 'summary_large_image'}">`);
  if (config.title) tags.push(`<meta name="twitter:title" content="${escapeAttr(config.title)}">`);
  if (config.description) tags.push(`<meta name="twitter:description" content="${escapeAttr(config.description)}">`);
  if (config.image) tags.push(`<meta name="twitter:image" content="${escapeAttr(config.image)}">`);
  if (config.twitterSite) tags.push(`<meta name="twitter:site" content="${escapeAttr(config.twitterSite)}">`);
  if (config.twitterCreator) tags.push(`<meta name="twitter:creator" content="${escapeAttr(config.twitterCreator)}">`);

  // Favicon
  if (config.favicon) {
    tags.push('');
    tags.push('<!-- Favicon -->');
    tags.push(`<link rel="icon" type="image/x-icon" href="${escapeAttr(config.favicon)}">`);
  }

  return tags.join('\n');
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeAttr(str) {
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

module.exports = { generateMetaTags };
