export type DocSectionKey = 'docs' | 'api' | 'guides';

export interface DocSectionTab {
  key: DocSectionKey;
  label: string;
  href: string;
  groups: string[];
}

export const DOC_SECTIONS: DocSectionTab[] = [
  {
    key: 'docs',
    label: 'Docs',
    href: '/',
    groups: [
      'GET STARTED',
      'CORE CONCEPTS',
      'SECURITY & RELIABILITY',
      'SDK & CLI',
      'UNDER THE HOOD',
    ],
  },
  {
    key: 'api',
    label: 'API Reference',
    href: '/api',
    groups: ['OVERVIEW', 'ENDPOINTS'],
  },
  {
    key: 'guides',
    label: 'Guides',
    href: '/guides',
    groups: ['INTEGRATIONS', 'PRODUCTION'],
  },
];

export const TOOL_ITEMS = [
  {
    title: 'API & OpenAPI Explorer',
    href: '/tools/api-explorer',
    badge: 'Live',
    description: 'Browse OpenAPI 3.1 schemas and run live authenticated requests.',
  },
  {
    title: 'HMAC Signature Debugger',
    href: '/tools/signature-debugger',
    badge: 'WebCrypto',
    description: 'Verify X-Zyvan-Signature headers and replay timestamps offline.',
  },
  {
    title: 'Webhook Sandbox Inbox',
    href: '/tools/webhook-inbox',
    badge: 'Inspector',
    description: 'Capture live webhook HTTP deliveries and simulate 200/500 responses.',
  },
];

export function detectSectionFromPathname(pathname: string): DocSectionKey {
  if (pathname === '/api' || pathname.startsWith('/api/')) return 'api';
  if (pathname === '/guides' || pathname.startsWith('/guides/')) return 'guides';
  return 'docs';
}
