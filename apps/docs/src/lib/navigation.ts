export type DocSectionKey = 'guides' | 'sdk' | 'api' | 'tools';

export interface DocSectionTab {
  key: DocSectionKey;
  label: string;
  href: string;
  groups: string[];
}

export const DOC_SECTIONS: DocSectionTab[] = [
  {
    key: 'guides',
    label: 'Guides & Docs',
    href: '/getting-started/quickstart',
    groups: [
      'Getting Started',
      'Core Concepts',
      'Webhooks & Reliability',
      'Guides',
      'Architecture',
    ],
  },
  {
    key: 'sdk',
    label: 'SDK & CLI',
    href: '/sdks/typescript-node',
    groups: ['SDKs & Tools'],
  },
  {
    key: 'api',
    label: 'API Reference',
    href: '/api-reference/events',
    groups: ['API Reference'],
  },
  {
    key: 'tools',
    label: 'Dev Tools',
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
  if (pathname.startsWith('/sdks')) return 'sdk';
  if (pathname.startsWith('/tools')) return 'tools';
  return 'guides';
}
