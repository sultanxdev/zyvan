import type { Metadata } from 'next';

const rawAppUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://zyvan.dev').replace(/\/+$/, '');
const rawDocsUrl = (process.env.NEXT_PUBLIC_DOCS_URL || `${rawAppUrl}/docs`).replace(/\/+$/, '');
const twitterHandle = process.env.NEXT_PUBLIC_TWITTER_HANDLE || '@zyvandev';

export const SITE_SEO = {
  name: process.env.NEXT_PUBLIC_SITE_NAME || 'Zyvan',
  title: 'Zyvan — Reliable Webhook & Event Delivery Infrastructure',
  description:
    'Multi-tenant webhook reliability infrastructure that durably persists events in PostgreSQL, delivers asynchronously with RabbitMQ, retries transient failures with exponential backoff and full jitter, and supports zero-overwrite DLQ replay.',
  url: rawAppUrl,
  docsUrl: rawDocsUrl,
  twitterHandle,
  githubUrl: process.env.NEXT_PUBLIC_GITHUB_URL || 'https://github.com/sultanxdev/zyvan',
  discordUrl: process.env.NEXT_PUBLIC_DISCORD_URL || 'https://discord.gg/zyvan',
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'hello@zyvan.dev',
  ogImage: `${rawAppUrl}/og-image.png`,
  geo: {
    region: process.env.NEXT_PUBLIC_GEO_REGION || 'US',
    placename: process.env.NEXT_PUBLIC_GEO_PLACENAME || 'Global',
    position: process.env.NEXT_PUBLIC_GEO_POSITION || '',
    icbm: process.env.NEXT_PUBLIC_ICBM || '',
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    bing: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION || undefined,
  },
  keywords: [
    'webhooks',
    'webhook infrastructure',
    'event delivery',
    'webhook reliability',
    'idempotency',
    'dead letter queue',
    'DLQ replay',
    'RabbitMQ webhook delivery',
    'exponential backoff jitter',
    'HMAC-SHA256 webhook signing',
    'SSRF protection',
    'multi-tenant webhooks',
    'Zyvan',
  ],
};

export function getGeoOtherMeta(): Record<string, string> {
  const other: Record<string, string> = {
    'geo.region': SITE_SEO.geo.region,
    'geo.placename': SITE_SEO.geo.placename,
    distribution: 'global',
    rating: 'general',
    'DC.title': SITE_SEO.title,
  };

  if (SITE_SEO.geo.position) {
    other['geo.position'] = SITE_SEO.geo.position;
  }
  if (SITE_SEO.geo.icbm) {
    other['ICBM'] = SITE_SEO.geo.icbm;
  }

  return other;
}

export function buildPageMetadata({
  title,
  description,
  path = '/',
  noIndex = false,
}: {
  title: string;
  description: string;
  path?: string;
  noIndex?: boolean;
}): Metadata {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const canonicalUrl = normalizedPath === '/' ? SITE_SEO.url : `${SITE_SEO.url}${normalizedPath}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'website',
      locale: 'en_US',
      url: canonicalUrl,
      siteName: SITE_SEO.name,
      title: `${title} | ${SITE_SEO.name}`,
      description,
      images: [
        {
          url: SITE_SEO.ogImage,
          width: 1200,
          height: 630,
          alt: `${SITE_SEO.name} — Reliable Webhook & Event Delivery Infrastructure`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      site: SITE_SEO.twitterHandle,
      creator: SITE_SEO.twitterHandle,
      title: `${title} | ${SITE_SEO.name}`,
      description,
      images: [SITE_SEO.ogImage],
    },
    robots: noIndex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
          },
        },
  };
}

export function getHomeJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_SEO.url}/#organization`,
        name: SITE_SEO.name,
        url: SITE_SEO.url,
        logo: `${SITE_SEO.url}/logo.png`,
        email: SITE_SEO.contactEmail,
        sameAs: [SITE_SEO.githubUrl],
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_SEO.url}/#website`,
        url: SITE_SEO.url,
        name: SITE_SEO.name,
        description: SITE_SEO.description,
        publisher: { '@id': `${SITE_SEO.url}/#organization` },
        inLanguage: 'en-US',
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${SITE_SEO.url}/#software`,
        name: SITE_SEO.name,
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Cloud, Linux, macOS, Windows',
        url: SITE_SEO.url,
        description: SITE_SEO.description,
        publisher: { '@id': `${SITE_SEO.url}/#organization` },
        featureList: [
          'Durable PostgreSQL transactional outbox event persistence',
          'Database-level composite idempotency keys',
          'RabbitMQ delayed retries with exponential backoff and full jitter',
          'Zero-overwrite Dead-Letter Queue (DLQ) replay',
          'HMAC-SHA256 webhook signing with zero-downtime secret rotation',
          'SSRF protection and real-time DNS pinning',
          'Multi-tenant rate limiting and concurrency caps',
        ],
        offers: [
          {
            '@type': 'Offer',
            name: 'Developer',
            price: '0',
            priceCurrency: 'USD',
            description: '100,000 webhook deliveries/month, up to 10 active destinations, 7-day retention.',
          },
          {
            '@type': 'Offer',
            name: 'Scale',
            price: '49',
            priceCurrency: 'USD',
            description: '2.5M webhook deliveries/month, unlimited destinations, configurable retries & DLQ replay.',
          },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_SEO.url}/#faq`,
        mainEntity: [
          {
            '@type': 'Question',
            name: 'How does Zyvan protect against event loss?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Zyvan stores the event and its delivery records in PostgreSQL before delivery begins. This keeps the accepted request in durable storage even if the queue or worker is temporarily unavailable.',
            },
          },
          {
            '@type': 'Question',
            name: 'How does Zyvan handle duplicate webhooks?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Zyvan uses database-level idempotency keys to prevent the same request from creating duplicate delivery work.',
            },
          },
          {
            '@type': 'Question',
            name: 'How does Zyvan handle retries?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Temporary failures such as timeouts and 5xx responses are retried using configurable backoff. Failed deliveries can be inspected and replayed from their delivery history.',
            },
          },
          {
            '@type': 'Question',
            name: 'How does Zyvan protect webhook destinations?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Zyvan validates destination URLs and applies real-time DNS pinning and anti-SSRF protections before allowing outbound delivery.',
            },
          },
          {
            '@type': 'Question',
            name: 'Can I replay a failed webhook?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes. Replay creates a new delivery attempt while preserving the original delivery and attempt history with full immutable audit trails.',
            },
          },
        ],
      },
    ],
  };
}
