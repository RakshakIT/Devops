/**
 * Generates common Schema.org structured data (JSON-LD) templates.
 */

function generateWebsiteSchema(config) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: config.name,
    url: config.url,
    description: config.description || '',
    potentialAction: config.searchUrl ? {
      '@type': 'SearchAction',
      target: `${config.searchUrl}?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    } : undefined,
  };
}

function generateOrganizationSchema(config) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: config.name,
    url: config.url,
    logo: config.logo || '',
    description: config.description || '',
    sameAs: config.socialLinks || [],
    contactPoint: config.phone ? {
      '@type': 'ContactPoint',
      telephone: config.phone,
      contactType: config.contactType || 'customer service',
    } : undefined,
  };
}

function generateArticleSchema(config) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: config.title,
    description: config.description || '',
    image: config.image || '',
    author: {
      '@type': 'Person',
      name: config.author,
    },
    publisher: {
      '@type': 'Organization',
      name: config.publisherName,
      logo: { '@type': 'ImageObject', url: config.publisherLogo || '' },
    },
    datePublished: config.datePublished,
    dateModified: config.dateModified || config.datePublished,
  };
}

function generateBreadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

function generateFaqSchema(questions) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: questions.map((q) => ({
      '@type': 'Question',
      name: q.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: q.answer,
      },
    })),
  };
}

function generateLocalBusinessSchema(config) {
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: config.name,
    image: config.image || '',
    address: {
      '@type': 'PostalAddress',
      streetAddress: config.street,
      addressLocality: config.city,
      addressRegion: config.state,
      postalCode: config.zip,
      addressCountry: config.country || 'US',
    },
    telephone: config.phone || '',
    url: config.url || '',
    openingHoursSpecification: (config.hours || []).map((h) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: h.days,
      opens: h.opens,
      closes: h.closes,
    })),
    priceRange: config.priceRange || '',
  };
}

function generateProductSchema(config) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: config.name,
    description: config.description || '',
    image: config.image || '',
    brand: { '@type': 'Brand', name: config.brand || '' },
    offers: {
      '@type': 'Offer',
      price: config.price,
      priceCurrency: config.currency || 'USD',
      availability: config.inStock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      url: config.url || '',
    },
    aggregateRating: config.rating ? {
      '@type': 'AggregateRating',
      ratingValue: config.rating,
      reviewCount: config.reviewCount || 0,
    } : undefined,
  };
}

function wrapInScriptTag(schema) {
  const json = JSON.stringify(schema, null, 2);
  return `<script type="application/ld+json">\n${json}\n</script>`;
}

module.exports = {
  generateWebsiteSchema,
  generateOrganizationSchema,
  generateArticleSchema,
  generateBreadcrumbSchema,
  generateFaqSchema,
  generateLocalBusinessSchema,
  generateProductSchema,
  wrapInScriptTag,
};
