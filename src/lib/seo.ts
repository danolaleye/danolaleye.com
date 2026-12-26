// Structured data (schema.org JSON-LD) so search engines know who wrote what, and when.
const SITE = 'https://danolaleye.com';

export const person = {
  '@type': 'Person',
  '@id': `${SITE}/#daniel`,
  name: 'Daniel Olaleye',
  url: `${SITE}/`,
  image: `${SITE}/daniel.jpg`,
  jobTitle: 'Senior Software Engineer',
  worksFor: { '@type': 'Organization', name: 'Proof Digital', url: 'https://proofdigital.app' },
  address: { '@type': 'PostalAddress', addressLocality: 'Ottawa', addressRegion: 'ON', addressCountry: 'CA' },
  sameAs: ['https://www.linkedin.com/in/dan-olaleye', 'https://github.com/danolaleye'],
  knowsAbout: ['AI agents', 'Model Context Protocol', 'Application security', 'TypeScript', 'Cloudflare Workers'],
};

const author = { '@id': `${SITE}/#daniel` };
const day = (d: Date) => d.toISOString().slice(0, 10);

export function homeGraph() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      person,
      { '@type': 'WebSite', '@id': `${SITE}/#site`, url: `${SITE}/`, name: 'Daniel Olaleye', author, inLanguage: 'en-CA' },
    ],
  };
}

export function aboutGraph() {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: `${SITE}/about`,
    mainEntity: person,
  };
}

export function postGraph(p: {
  slug: string;
  title: string;
  summary: string;
  published: Date;
  updated?: Date;
  tags: string[];
}) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      person,
      {
        '@type': 'BlogPosting',
        headline: p.title,
        description: p.summary,
        url: `${SITE}/writing/${p.slug}`,
        mainEntityOfPage: `${SITE}/writing/${p.slug}`,
        image: `${SITE}/og/${p.slug}.png`,
        datePublished: day(p.published),
        dateModified: day(p.updated ?? p.published),
        keywords: p.tags.join(', '),
        author,
        publisher: author,
        inLanguage: 'en-CA',
      },
    ],
  };
}

export function caseStudyGraph(c: { slug: string; title: string; summary: string; year: number }) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      person,
      {
        '@type': 'Article',
        headline: c.title,
        description: c.summary,
        url: `${SITE}/work/${c.slug}`,
        image: `${SITE}/og/${c.slug}.png`,
        datePublished: `${c.year}`,
        author,
        inLanguage: 'en-CA',
      },
    ],
  };
}
