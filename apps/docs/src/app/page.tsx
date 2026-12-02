import React from 'react';
import Link from 'next/link';
import {
  Rocket,
  Sparkles,
  BookOpen,
  ShieldCheck,
  Terminal,
  FileCode,
  Server,
  ArrowRight,
} from 'lucide-react';
import { PageActionsBar } from '@/components/layout/PageActionsBar';
import { TableOfContents } from '@/components/layout/TableOfContents';
import { AccountConnectionBanner } from '@/components/layout/AccountConnectionBanner';
import { ScrollReveal } from '@/components/layout/ScrollReveal';
import { LandingInteractive } from '@/components/landing/LandingInteractive';
import { IntroHeroActions } from '@/components/landing/IntroHeroActions';
import { ZyvanAnimatedDiagram } from '@/components/landing/ZyvanAnimatedDiagram';
import { DOCS_BASE_PATH, SITE_CONFIG } from '@/lib/constants';
import type { TableOfContentsItem } from '@/lib/types';

const HOME_TOC: TableOfContentsItem[] = [
  { id: 'how-zyvan-works', title: 'How Zyvan works & helps', level: 2 },
  { id: 'set-up-with-ai', title: 'Set up with AI', level: 2 },
  { id: 'connect-account', title: 'Connect main account', level: 2 },
  { id: 'quickstart-pipeline', title: 'Quickstart & pipeline', level: 2 },
  { id: 'developer-tools', title: 'API & developer tools', level: 2 },
];

const INTRO_MARKDOWN = `Build and deliver reliable multi-tenant webhooks with TypeScript and REST APIs. Zyvan guarantees at-least-once delivery with PostgreSQL idempotency, RabbitMQ DLX delayed retries, tenant concurrency caps, and zero-dependency HMAC-SHA256 verification.

## Set up with AI

- Docs Index: ${SITE_CONFIG.url}/llms.txt
- Full Corpus: ${SITE_CONFIG.url}/llms-full.txt
- OpenAPI 3.1 Spec: ${SITE_CONFIG.apiUrl}/openapi.json

## Quickstart

\`\`\`bash
pnpm add @zyvan/sdk
\`\`\`
`;

export default function DocsLandingPage() {
  return (
    <div className="flex w-full justify-center gap-6 xl:gap-10 font-sans">
      {/* Main Center Reading Column */}
      <div className="min-w-0 w-full max-w-[780px] mx-auto flex-1 px-5 sm:px-8 lg:px-10 py-8 sm:py-10 space-y-10">
        {/* Hero Header + Action Buttons */}
        <header className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="font-heading text-3xl sm:text-4xl font-medium tracking-tight text-[var(--t-heading)]">
              Zyvan docs
            </h1>
            <PageActionsBar
              title="Zyvan docs"
              description="Multi-tenant webhook delivery infrastructure with PostgreSQL idempotency, RabbitMQ retries, and HMAC-SHA256 verification."
              slug=""
              rawMarkdown={INTRO_MARKDOWN}
            />
          </div>

          <p className="text-[15px] sm:text-base text-[var(--t-muted)] leading-relaxed">
            Deliver production webhooks with PostgreSQL transactional idempotency, RabbitMQ delayed retries with full jitter, tenant concurrency caps, and zero-dependency HMAC-SHA256 verification.
          </p>

          <IntroHeroActions />
        </header>

        {/* 2x2 Primary Card Grid */}
        <section
          aria-label="Primary documentation entrypoints"
          className="grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <Link
            href="/quickstart"
            className="group rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-5 hover:border-[var(--t-active-border)] hover:bg-[var(--t-elevated)] transition-all"
          >
            <div className="mb-3 text-[var(--t-green)]">
              <Rocket className="w-5 h-5" />
            </div>
            <h2 className="font-heading text-[15px] font-medium text-[var(--t-heading)] group-hover:text-[var(--t-green)] transition-colors mb-1.5">
              Quick start
            </h2>
            <p className="text-[13px] text-[var(--t-muted)] leading-relaxed">
              Go from zero to your first signed webhook delivery in under 5 minutes.
            </p>
          </Link>

          <Link
            href="/sdks/node"
            className="group rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-5 hover:border-[var(--t-active-border)] hover:bg-[var(--t-elevated)] transition-all"
          >
            <div className="mb-3 text-[var(--t-green)]">
              <Terminal className="w-5 h-5" />
            </div>
            <h2 className="font-heading text-[15px] font-medium text-[var(--t-heading)] group-hover:text-[var(--t-green)] transition-colors mb-1.5">
              TypeScript SDK &amp; CLI
            </h2>
            <p className="text-[13px] text-[var(--t-muted)] leading-relaxed">
              Type-safe ingestion, DLQ replay, signature checking, and local{' '}
              <code className="font-mono text-xs text-[var(--t-green)]">zyvan listen</code> forwarding.
            </p>
          </Link>

          <Link
            href="/ai-setup"
            className="group rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-5 hover:border-[var(--t-active-border)] hover:bg-[var(--t-elevated)] transition-all"
          >
            <div className="mb-3 text-[var(--t-green)]">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="font-heading text-[15px] font-medium text-[var(--t-heading)] group-hover:text-[var(--t-green)] transition-colors mb-1.5">
              AI coding assistants
            </h2>
            <p className="text-[13px] text-[var(--t-muted)] leading-relaxed">
              Let Cursor, Claude Code, and Antigravity write accurate Zyvan code with{' '}
              <code className="font-mono text-xs text-[var(--t-green)]">llms.txt</code> and OpenAPI 3.1.
            </p>
          </Link>

          <Link
            href="/guides/nextjs"
            className="group rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-5 hover:border-[var(--t-active-border)] hover:bg-[var(--t-elevated)] transition-all"
          >
            <div className="mb-3 text-[var(--t-green)]">
              <BookOpen className="w-5 h-5" />
            </div>
            <h2 className="font-heading text-[15px] font-medium text-[var(--t-heading)] group-hover:text-[var(--t-green)] transition-colors mb-1.5">
              Guides &amp; examples
            </h2>
            <p className="text-[13px] text-[var(--t-muted)] leading-relaxed">
              Next.js App Router, Express verification handlers, multi-tenant quotas, and DLQ recovery.
            </p>
          </Link>
        </section>

        {/* Animated SVG Explanation: What Zyvan Does & How It Helps */}
        <ScrollReveal>
          <section id="how-zyvan-works" className="space-y-4 pt-8 border-t border-[var(--t-border)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-xl font-medium text-[var(--t-heading)]">
                How Zyvan works &amp; helps
              </h2>
              <Link
                href="/architecture"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--t-green)] hover:underline"
              >
                <span>Deep architecture</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <p className="text-sm text-[var(--t-muted)] leading-relaxed">
              Instead of firing synchronous HTTP requests inside your API threads, Zyvan commits events atomically to PostgreSQL, isolates each customer with tenant concurrency leases, and dispatches signed payloads through RabbitMQ delay tiers.
            </p>
            <ZyvanAnimatedDiagram />
          </section>
        </ScrollReveal>

        {/* Set up with AI */}
        <ScrollReveal>
          <section id="set-up-with-ai" className="space-y-4 pt-8 border-t border-[var(--t-border)]">
            <h2 className="font-heading text-xl font-medium text-[var(--t-heading)]">
              Set up with AI
            </h2>
            <p className="text-sm text-[var(--t-muted)] leading-relaxed">
              Use our machine-readable{' '}
              <code className="font-mono text-xs text-[var(--t-green)]">/docs/llms.txt</code> index, full Markdown corpus, or press{' '}
              <code className="font-mono text-xs text-[var(--t-text)]">Ctrl+I</code> to generate grounded integration prompts for your editor.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <a
                href={`${DOCS_BASE_PATH}/llms.txt`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)] px-3 py-1.5 font-mono text-[var(--t-text)] hover:border-[var(--t-active-border)] hover:text-[var(--t-green)] transition-colors"
              >
                /docs/llms.txt
              </a>
              <a
                href={`${DOCS_BASE_PATH}/llms-full.txt`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)] px-3 py-1.5 font-mono text-[var(--t-text)] hover:border-[var(--t-active-border)] hover:text-[var(--t-green)] transition-colors"
              >
                /docs/llms-full.txt
              </a>
              <Link
                href="/ai-setup"
                className="inline-flex items-center gap-1 font-medium text-[var(--t-green)] hover:underline px-2"
              >
                <span>AI setup guide</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </section>
        </ScrollReveal>

        {/* Connect Main Account */}
        <ScrollReveal>
          <section id="connect-account" className="space-y-4 pt-8 border-t border-[var(--t-border)]">
            <h2 className="font-heading text-xl font-medium text-[var(--t-heading)]">
              Connect main account
            </h2>
            <p className="text-sm text-[var(--t-muted)] leading-relaxed">
              When accessed through your main web console (<code className="font-mono text-xs text-[var(--t-green)]">/docs</code>), documentation shares your Better Auth session cookie automatically—allowing you to switch projects from the header and test live API requests.
            </p>
            <AccountConnectionBanner />
          </section>
        </ScrollReveal>

        {/* Interactive Quickstart & Pipeline */}
        <ScrollReveal>
          <section id="quickstart-pipeline" className="space-y-4 pt-8 border-t border-[var(--t-border)]">
            <h2 className="font-heading text-xl font-medium text-[var(--t-heading)]">
              Quickstart &amp; execution pipeline
            </h2>
            <p className="text-sm text-[var(--t-muted)] leading-relaxed">
              Install the SDK and trace how every event flows from PostgreSQL outbox commit through RabbitMQ delay tiers to verified HTTP delivery.
            </p>
            <LandingInteractive />
          </section>
        </ScrollReveal>

        {/* API & Developer Tools */}
        <ScrollReveal>
          <section id="developer-tools" className="space-y-4 pt-8 border-t border-[var(--t-border)]">
            <h2 className="font-heading text-xl font-medium text-[var(--t-heading)]">
              API &amp; developer tools
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Link
                href="/tools/api-explorer"
                className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4 hover:border-[var(--t-active-border)] hover:bg-[var(--t-elevated)] transition-colors space-y-1.5"
              >
                <FileCode className="w-4 h-4 text-[var(--t-green)]" />
                <div className="text-sm font-semibold text-[var(--t-heading)]">OpenAPI Explorer</div>
                <p className="text-xs text-[var(--t-muted)]">Inspect routes and send live session-authenticated calls.</p>
              </Link>

              <Link
                href="/tools/signature-debugger"
                className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4 hover:border-[var(--t-active-border)] hover:bg-[var(--t-elevated)] transition-colors space-y-1.5"
              >
                <ShieldCheck className="w-4 h-4 text-[var(--t-green)]" />
                <div className="text-sm font-semibold text-[var(--t-heading)]">Signature Debugger</div>
                <p className="text-xs text-[var(--t-muted)]">Verify HMAC-SHA256 headers and 300s timestamp windows.</p>
              </Link>

              <Link
                href="/tools/webhook-inbox"
                className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4 hover:border-[var(--t-active-border)] hover:bg-[var(--t-elevated)] transition-colors space-y-1.5"
              >
                <Server className="w-4 h-4 text-[var(--t-green)]" />
                <div className="text-sm font-semibold text-[var(--t-heading)]">Webhook Inbox</div>
                <p className="text-xs text-[var(--t-muted)]">Create an ephemeral test URL and inspect live deliveries.</p>
              </Link>
            </div>
          </section>
        </ScrollReveal>
      </div>

      {/* Right Rail: On this page */}
      <TableOfContents toc={HOME_TOC} />
    </div>
  );
}
