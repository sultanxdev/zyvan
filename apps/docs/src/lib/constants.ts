const appUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://zyvan.dev').replace(/\/+$/, '');
const apiUrl = (
  process.env.DOCS_API_BASE_URL ||
  process.env.BACKEND_API_URL ||
  (process.env.NEXT_PUBLIC_API_URL?.startsWith('http') ? process.env.NEXT_PUBLIC_API_URL : '') ||
  'https://api.zyvan.dev'
).replace(/\/+$/, '');
const docsUrl = (process.env.NEXT_PUBLIC_DOCS_URL || `${appUrl}/docs`).replace(/\/+$/, '');

export const DOCS_BASE_PATH = process.env.NEXT_PUBLIC_DOCS_BASE_PATH ?? '/docs';
export const APP_BASE_URL = appUrl;

export const SITE_CONFIG = {
  name: 'Zyvan Docs',
  title: 'Zyvan Documentation — Reliable Webhook & Event Delivery Infrastructure',
  description:
    'Official developer documentation, TypeScript SDK reference, interactive OpenAPI explorer, signature debugger, and guides for Zyvan.',
  url: docsUrl,
  appUrl,
  apiUrl,
  twitterHandle: process.env.NEXT_PUBLIC_TWITTER_HANDLE || '@zyvandev',
  ogImage: `${docsUrl}/og-image.png`,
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
};

export function getDocsGeoOtherMeta(): Record<string, string> {
  const other: Record<string, string> = {
    'geo.region': SITE_CONFIG.geo.region,
    'geo.placename': SITE_CONFIG.geo.placename,
    distribution: 'global',
    rating: 'general',
    'DC.title': SITE_CONFIG.title,
  };
  if (SITE_CONFIG.geo.position) other['geo.position'] = SITE_CONFIG.geo.position;
  if (SITE_CONFIG.geo.icbm) other['ICBM'] = SITE_CONFIG.geo.icbm;
  return other;
}

export const DOCS_LINKS = {
  github: process.env.NEXT_PUBLIC_GITHUB_URL || 'https://github.com/sultanxdev/zyvan',
  dashboard: `${appUrl}/dashboard`,
  login: `${appUrl}/login?redirect=${encodeURIComponent('/docs')}`,
  api: apiUrl,
  status: `${apiUrl}/ready`,
  discord: process.env.NEXT_PUBLIC_DISCORD_URL || 'https://discord.gg/zyvan',
  docs: docsUrl,
  npm: 'https://www.npmjs.com/package/@zyvan/sdk',
};
