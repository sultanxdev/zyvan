export type DocSectionKey = 'documentation' | 'api' | 'guides' | 'tools';

export interface DocSectionTab {
  key: DocSectionKey;
  label: string;
  href: string;
  groups: string[];
}

export const DOC_SECTIONS: DocSectionTab[] = [
  {
    key: 'documentation',
    label: 'Documentation',
    href: '/',
    groups: [
      'Getting Started',
      'Core Concepts',
      'Webhooks & Reliability',
      'SDKs & Tools',
      'Architecture',
    ],
  },
  {
    key: 'api',
    label: 'API reference',
    href: '/api-reference/events',
    groups: ['API Reference'],
  },
  {
    key: 'guides',
    label: 'Guides & examples',
    href: '/guides/verify-webhook-signatures',
    groups: ['Guides'],
  },
  {
    key: 'tools',
    label: 'Dev tools',
    href: '/tools/api-explorer',
    groups: [],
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
  if (pathname.startsWith('/api-reference')) return 'api';
  if (pathname.startsWith('/guides')) return 'guides';
  if (pathname.startsWith('/tools')) return 'tools';
  return 'documentation';
}
