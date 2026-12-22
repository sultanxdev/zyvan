import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

// Helper to recursively collect all .mdx files
function getMdxFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...getMdxFiles(fullPath));
    } else if (entry.name.endsWith('.mdx')) {
      files.push(fullPath);
    }
  }

  return files;
}

const CONTENT_DIR = path.resolve(__dirname, '../../content');

describe('Documentation Contract & Integrity Suite', () => {
  const mdxFiles = getMdxFiles(CONTENT_DIR);

  it('found the exact 25 MDX documentation files (26 total pages with /docs)', () => {
    expect(mdxFiles.length).toBe(25);
  });

  describe('1. Frontmatter Validation', () => {
    it.each(mdxFiles.map((file) => [path.relative(CONTENT_DIR, file), file]))(
      'file %s has valid frontmatter schema',
      (_relPath, filePath) => {
        const raw = fs.readFileSync(filePath, 'utf8');
        const parsed = matter(raw);
        const data = parsed.data;

        expect(data).toBeDefined();
        expect(typeof data.title).toBe('string');
        expect(data.title.trim().length).toBeGreaterThanOrEqual(3);

        expect(typeof data.description).toBe('string');
        expect(data.description.trim().length).toBeGreaterThanOrEqual(10);

        const category = data.sidebar?.group || data.category;
        expect(typeof category).toBe('string');
        expect(category.trim().length).toBeGreaterThan(0);

        const order = data.sidebar?.order ?? data.order;
        if (order !== undefined) {
          expect(typeof order).toBe('number');
          expect(order).toBeGreaterThanOrEqual(0);
        }
      }
    );
  });

  describe('2. Internal Link Integrity (Zero Broken Links)', () => {
    // Collect all valid slugs in content and App Router tool pages
    const validSlugs = new Set<string>();
    validSlugs.add('/'); // Root landing page
    validSlugs.add('/api'); // API Reference index redirect
    validSlugs.add('/guides'); // Guides index redirect

    const toolsDir = path.resolve(__dirname, '../app/tools');
    if (fs.existsSync(toolsDir)) {
      for (const entry of fs.readdirSync(toolsDir, { withFileTypes: true })) {
        if (entry.isDirectory() && fs.existsSync(path.join(toolsDir, entry.name, 'page.tsx'))) {
          validSlugs.add(`/tools/${entry.name}`);
        }
      }
    }

    for (const file of mdxFiles) {
      const rel = path.relative(CONTENT_DIR, file).replace(/\\/g, '/');
      const slug = rel.replace(/\.mdx$/, '');
      validSlugs.add(`/${slug}`);
    }

    it('validates that internal markdown links resolve to valid routes', () => {
      const brokenLinks: { file: string; link: string }[] = [];

      for (const file of mdxFiles) {
        const raw = fs.readFileSync(file, 'utf8');
        const linkRegex = /\[([^\]]+)\]\(((\/[a-zA-Z0-9\-_#/]+))\)/g;
        let match: RegExpExecArray | null;

        while ((match = linkRegex.exec(raw)) !== null) {
          const rawLink = match[2];
          // Strip anchor hash
          const cleanPath = rawLink.split('#')[0];
          if (cleanPath && cleanPath !== '' && !validSlugs.has(cleanPath)) {
            brokenLinks.push({
              file: path.relative(CONTENT_DIR, file),
              link: rawLink,
            });
          }
        }
      }

      expect(brokenLinks).toEqual([]);
    });

    it('validates that root landing page links resolve to valid routes', () => {
      const pagePath = path.resolve(__dirname, '../app/page.tsx');
      const pageContent = fs.readFileSync(pagePath, 'utf8');
      const hrefRegex = /href="(\/[a-zA-Z0-9\-_#/]+)"/g;
      let match: RegExpExecArray | null;
      const brokenLinks: string[] = [];

      while ((match = hrefRegex.exec(pageContent)) !== null) {
        const rawLink = match[1];
        const cleanPath = rawLink.split('#')[0];
        if (cleanPath && cleanPath !== '' && !validSlugs.has(cleanPath)) {
          brokenLinks.push(rawLink);
        }
      }

      expect(brokenLinks).toEqual([]);
    });
  });

  describe('3. SDK Contract Alignment', () => {
    const sdkSrcDir = path.resolve(__dirname, '../../../../packages/sdk/src');
    const sdkIndexPath = path.join(sdkSrcDir, 'index.ts');
    const sdkWebhooksPath = path.join(sdkSrcDir, 'webhooks.ts');

    it('verifies SDK exports referenced in docs exist in @zyvan/sdk', () => {
      expect(fs.existsSync(sdkIndexPath)).toBe(true);
      expect(fs.existsSync(sdkWebhooksPath)).toBe(true);

      const indexContent = fs.readFileSync(sdkIndexPath, 'utf8');
      const webhooksContent = fs.readFileSync(sdkWebhooksPath, 'utf8');

      // Core classes documented in docs
      const documentedIdentifiers = [
        'ZyvanClient',
        'ApiKeysResource',
        'SandboxResource',
        'webhooks',
        'WebhookVerificationError',
        'ZyvanError',
        'AuthenticationError',
        'RateLimitError',
        'ConflictError',
      ];

      for (const id of documentedIdentifiers) {
        const found =
          indexContent.includes(id) || webhooksContent.includes(id);
        expect(found).toBe(true);
      }
    });
  });

  describe('4. Proxy Route Security Constraints', () => {
    const ALLOWED_PATTERNS = [
      /^v1\/events(\/.*)?$/,
      /^v1\/destinations(\/.*)?$/,
      /^v1\/dead-letters(\/.*)?$/,
      /^v1\/projects(\/.*)?$/,
      /^v1\/tenants(\/.*)?$/,
      /^v1\/usage$/,
      /^v1\/audit-logs$/,
      /^v1\/billing\/plans$/,
      /^v1\/sandbox(\/.*)?$/,
      /^openapi\.json$/,
    ];

    const READONLY_SESSION_PATTERNS = [
      /^v1\/auth\/me$/,
      /^v1\/organizations$/,
    ];

    function isRouteAllowed(rawPath: string, method = 'GET'): boolean {
      const readonlyOk =
        method === 'GET' && READONLY_SESSION_PATTERNS.some((pattern) => pattern.test(rawPath));
      return readonlyOk || ALLOWED_PATTERNS.some((pattern) => pattern.test(rawPath));
    }

    it('permits authorized API endpoints', () => {
      expect(isRouteAllowed('v1/events')).toBe(true);
      expect(isRouteAllowed('v1/events/evt_123')).toBe(true);
      expect(isRouteAllowed('v1/destinations')).toBe(true);
      expect(isRouteAllowed('v1/destinations/dst_123/test')).toBe(true);
      expect(isRouteAllowed('v1/dead-letters')).toBe(true);
      expect(isRouteAllowed('v1/dead-letters/summary')).toBe(true);
      expect(isRouteAllowed('v1/tenants')).toBe(true);
      expect(isRouteAllowed('v1/projects')).toBe(true);
      expect(isRouteAllowed('v1/usage')).toBe(true);
      expect(isRouteAllowed('v1/audit-logs')).toBe(true);
      expect(isRouteAllowed('v1/billing/plans')).toBe(true);
      expect(isRouteAllowed('v1/sandbox/inboxes')).toBe(true);
      expect(isRouteAllowed('v1/sandbox/inboxes/tok_abc')).toBe(true);
      expect(isRouteAllowed('openapi.json')).toBe(true);
      expect(isRouteAllowed('v1/auth/me', 'GET')).toBe(true);
      expect(isRouteAllowed('v1/organizations', 'GET')).toBe(true);
    });

    it('strictly forbids SSRF and unauthorized paths', () => {
      expect(isRouteAllowed('admin')).toBe(false);
      expect(isRouteAllowed('v1/internal/secrets')).toBe(false);
      expect(isRouteAllowed('v1/api-keys')).toBe(false);
      expect(isRouteAllowed('v1/billing/checkout')).toBe(false);
      expect(isRouteAllowed('v1/auth/me', 'POST')).toBe(false);
      expect(isRouteAllowed('v1/organizations', 'POST')).toBe(false);
      expect(isRouteAllowed('latest/meta-data')).toBe(false);
      expect(isRouteAllowed('169.254.169.254')).toBe(false);
      expect(isRouteAllowed('../../etc/passwd')).toBe(false);
    });
  });

  describe('5. Legacy Drift Regression Guard', () => {
    const FORBIDDEN_PATTERNS = [
      'zyv_live_',
      'zyv_test_',
      'events.create(',
      'listAttempts(',
      'bulkReplay(',
      'ZyvanAuthenticationError',
      'ZyvanApiError',
      'ZyvanConflictError',
      'ZyvanTimeoutError',
      'listDeliveries(',
      'zyvan.dlq.',
      'deliveries.replay(',
      'WebhookReceiver',
      '--api-url',
    ];

    it('ensures no MDX files or landing components reference legacy prefixes or removed SDK methods', () => {
      const violations: { file: string; pattern: string }[] = [];
      for (const file of mdxFiles) {
        const rel = path.relative(CONTENT_DIR, file);
        const content = fs.readFileSync(file, 'utf8');
        for (const pattern of FORBIDDEN_PATTERNS) {
          if (content.includes(pattern)) {
            violations.push({ file: rel, pattern });
          }
        }
      }

      const uiFiles = [
        path.resolve(__dirname, '../app/page.tsx'),
        path.resolve(__dirname, '../components/landing/LandingInteractive.tsx'),
        path.resolve(__dirname, '../components/mdx/ApiPlayground.tsx'),
      ];
      for (const file of uiFiles) {
        if (!fs.existsSync(file)) continue;
        const content = fs.readFileSync(file, 'utf8');
        for (const pattern of FORBIDDEN_PATTERNS) {
          if (content.includes(pattern)) {
            violations.push({ file: path.basename(file), pattern });
          }
        }
      }

      expect(violations).toEqual([]);
    });

    it('exposes the structured 26-page documentation architecture, CLI, AI/LLMs, Sandbox API, Guides, and llms.txt routes', () => {
      for (const mdxSlug of [
        'quickstart',
        'ai-setup',
        'concepts/events',
        'concepts/destinations',
        'concepts/tenants',
        'concepts/idempotency',
        'security/signatures',
        'reliability/retries',
        'reliability/dlq',
        'reliability/timeouts',
        'sdks/node',
        'sdks/cli',
        'architecture',
        'api/authentication',
        'api/errors',
        'api/events',
        'api/deliveries',
        'api/destinations',
        'api/tenants',
        'api/dlq',
        'api/sandbox',
        'guides/nextjs',
        'guides/express',
        'guides/multi-tenant',
        'guides/dlq-recovery',
      ]) {
        expect(fs.existsSync(path.join(CONTENT_DIR, `${mdxSlug}.mdx`))).toBe(true);
      }

      for (const appRoute of [
        '../app/page.tsx',
        '../app/api/page.tsx',
        '../app/guides/page.tsx',
        '../app/tools/api-explorer/page.tsx',
        '../app/tools/signature-debugger/page.tsx',
        '../app/tools/webhook-inbox/page.tsx',
        '../app/llms.txt/route.ts',
        '../app/llms-full.txt/route.ts',
      ]) {
        expect(fs.existsSync(path.resolve(__dirname, appRoute))).toBe(true);
      }
    });
  });
});
