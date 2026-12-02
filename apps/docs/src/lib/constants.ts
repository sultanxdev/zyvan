const appUrl = (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
const apiUrl = (
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.DOCS_API_BASE_URL ||
  'http://localhost:4000'
).replace(/\/+$/, '');
const docsUrl = (process.env.NEXT_PUBLIC_DOCS_URL || 'http://localhost:3001/docs').replace(/\/+$/, '');

export const DOCS_BASE_PATH = process.env.NEXT_PUBLIC_DOCS_BASE_PATH ?? '/docs';
export const APP_BASE_URL = appUrl;

export const SITE_CONFIG = {
  name: 'Zyvan Docs',
  title: 'Zyvan Documentation — Reliable Webhook & Event Delivery Infrastructure',
  description:
    'Official developer documentation, TypeScript SDK reference, interactive OpenAPI explorer, signature debugger, and guides for Zyvan.',
  url: docsUrl,
  apiUrl,
};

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
