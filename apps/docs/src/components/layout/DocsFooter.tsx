import React from 'react';
import Link from 'next/link';
import { DOCS_BASE_PATH, DOCS_LINKS } from '@/lib/constants';

export function DocsFooter() {
  return (
    <footer className="w-full border-t border-[var(--t-border)] bg-[var(--t-bg)] py-8 px-5 sm:px-8 lg:px-10 mt-12 font-sans text-xs text-[var(--t-muted)]">
      <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[var(--t-heading)]">Zyvan</span>
          <span>— Multi-Tenant Webhook &amp; Event Delivery Infrastructure</span>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <Link href="/quickstart" className="hover:text-[var(--t-text)] transition-colors">
            Quickstart
          </Link>
          <Link href="/sdks/node" className="hover:text-[var(--t-text)] transition-colors">
            SDK
          </Link>
          <Link href="/sdks/cli" className="hover:text-[var(--t-text)] transition-colors">
            CLI
          </Link>
          <Link href="/api/events" className="hover:text-[var(--t-text)] transition-colors">
            API Reference
          </Link>
          <Link href="/guides/nextjs" className="hover:text-[var(--t-text)] transition-colors">
            Guides
          </Link>
          <Link href="/tools/api-explorer" className="hover:text-[var(--t-text)] transition-colors">
            OpenAPI Explorer
          </Link>
          <a
            href={`${DOCS_BASE_PATH}/llms.txt`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono hover:text-[var(--t-green)] transition-colors"
          >
            llms.txt
          </a>
          <a
            href={DOCS_LINKS.status}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 hover:text-[var(--t-text)] transition-colors"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--t-green)]" aria-hidden="true" />
            <span>API Status</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
