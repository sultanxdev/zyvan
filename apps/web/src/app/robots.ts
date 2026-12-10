import type { MetadataRoute } from 'next';
import { SITE_SEO } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  const disallowed = [
    '/dashboard/',
    '/api/',
    '/login',
    '/signup',
    '/forgot-password',
    '/reset-password',
    '/accept-invite',
  ];

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/privacy', '/terms', '/status', '/docs/', '/llms.txt', '/llms-full.txt'],
        disallow: disallowed,
      },
      {
        userAgent: [
          'GPTBot',
          'OAI-SearchBot',
          'ChatGPT-User',
          'ClaudeBot',
          'Claude-Web',
          'PerplexityBot',
          'Google-Extended',
          'Applebot-Extended',
        ],
        allow: ['/', '/privacy', '/terms', '/status', '/docs/', '/llms.txt', '/llms-full.txt'],
        disallow: disallowed,
      },
    ],
    sitemap: [`${SITE_SEO.url}/sitemap.xml`, `${SITE_SEO.docsUrl}/sitemap.xml`],
    host: SITE_SEO.url,
  };
}
