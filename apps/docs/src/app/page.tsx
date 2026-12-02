import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Terminal,
  ShieldCheck,
  Zap,
  RefreshCw,
  Layers,
  Database,
  Lock,
  Radio,
  FileCode,
  Compass,
  Sparkles,
  Server,
} from 'lucide-react';
import { LandingInteractive } from '@/components/landing/LandingInteractive';
import { DOCS_LINKS } from '@/lib/constants';

export default function DocsLandingPage() {
  return (
    <div className="relative min-w-0 max-w-5xl flex-1 px-4 sm:px-8 py-10 font-sans space-y-16">
      {/* Subtle Hero Emerald Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 hero-spotlight"
      />

      {/* 1. Hero Section */}
      <section className="relative">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#22C55E]/30 bg-[#22C55E]/10 px-3 py-1 text-xs text-[#22C55E] mb-6 font-mono">
          <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E] motion-safe:animate-pulse" />
          <span className="font-semibold">Zyvan Developer Documentation</span>
          <span className="text-zinc-500">|</span>
          <span className="text-zinc-300">OpenAPI 3.1 + @zyvan/sdk</span>
        </div>

        <h1 className="text-3xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-white leading-[1.08] mb-5">
          Reliable webhook infrastructure{' '}
          <span className="text-[#22C55E]">built for production scale.</span>
        </h1>

        <p className="text-sm sm:text-base text-zinc-400 max-w-3xl leading-relaxed mb-8">
          Ingest events with transactional PostgreSQL idempotency, route per-tenant concurrency caps,
          schedule jittered retries with RabbitMQ DLX, and verify HMAC-SHA256 payloads with zero
          external runtime dependencies.
        </p>

        {/* CTA Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/getting-started/quickstart"
            className="flex items-center gap-2 rounded-lg bg-[#22C55E] px-4 py-2.5 text-xs font-bold text-black hover:bg-[#16A34A] transition-all shadow-[0_0_20px_rgba(34,197,94,0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22C55E]"
          >
            <span>Get Started in 5 Min</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/sdks/typescript-node"
            className="flex items-center gap-2 rounded-lg border border-[#1B241F] bg-[#0B0D0C] px-4 py-2.5 text-xs font-semibold text-zinc-100 hover:border-[#22C55E]/40 hover:bg-[#111513] transition-colors"
          >
            <Terminal className="w-3.5 h-3.5 text-[#22C55E]" />
            <span>TypeScript SDK</span>
          </Link>
          <Link
            href="/tools/api-explorer"
            className="flex items-center gap-2 rounded-lg border border-[#1B241F] bg-[#0B0D0C] px-4 py-2.5 text-xs font-semibold text-zinc-100 hover:border-[#22C55E]/40 hover:bg-[#111513] transition-colors"
          >
            <FileCode className="w-3.5 h-3.5 text-[#22C55E]" />
            <span>OpenAPI Explorer</span>
          </Link>
          <a
            href={DOCS_LINKS.github}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-lg border border-[#1B241F] bg-[#0B0D0C] px-4 py-2.5 text-xs font-semibold text-zinc-400 hover:text-white hover:bg-[#111513] transition-colors"
          >
            <span>GitHub</span>
          </a>
        </div>
      </section>

      {/* 2. Key Architecture Metrics Invariants Bar */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[#1B241F] bg-[#080A09] p-4 text-center">
          <div className="font-mono text-xl sm:text-2xl font-extrabold text-[#22C55E]">99.99%</div>
          <div className="text-[11px] text-zinc-400 mt-1 uppercase tracking-wider font-semibold">
            Durable Outbox
          </div>
        </div>
        <div className="rounded-xl border border-[#1B241F] bg-[#080A09] p-4 text-center">
          <div className="font-mono text-xl sm:text-2xl font-extrabold text-white">&lt; 50ms</div>
          <div className="text-[11px] text-zinc-400 mt-1 uppercase tracking-wider font-semibold">
            P95 Ingestion Target
          </div>
        </div>
        <div className="rounded-xl border border-[#1B241F] bg-[#080A09] p-4 text-center">
          <div className="font-mono text-xl sm:text-2xl font-extrabold text-[#22C55E]">0 Deps</div>
          <div className="text-[11px] text-zinc-400 mt-1 uppercase tracking-wider font-semibold">
            SDK Verification
          </div>
        </div>
        <div className="rounded-xl border border-[#1B241F] bg-[#080A09] p-4 text-center">
          <div className="font-mono text-xl sm:text-2xl font-extrabold text-white">AES-256</div>
          <div className="text-[11px] text-zinc-400 mt-1 uppercase tracking-wider font-semibold">
            GCM Secret Storage
          </div>
        </div>
      </section>

      {/* 3. Interactive Code Showcase & Pipeline Execution */}
      <section>
        <LandingInteractive />
      </section>

      {/* 4. Core Technical Architecture Pillars */}
      <section className="space-y-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Layers className="w-4 h-4 text-[#22C55E]" />
            <h2 className="text-sm font-bold text-zinc-100 uppercase tracking-wider font-mono">
              Core Architectural Guarantees
            </h2>
          </div>
          <p className="text-sm text-zinc-400">
            Engineered from first principles for mission-critical webhook delivery.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="rounded-xl border border-[#1B241F] bg-[#0B0D0C] p-5 hover:border-[#22C55E]/40 transition-all hover:-translate-y-0.5">
            <div className="flex items-center justify-between mb-3">
              <Database className="w-5 h-5 text-[#22C55E]" />
              <span className="font-mono text-[10px] uppercase font-bold text-[#22C55E] bg-[#22C55E]/10 px-2 py-0.5 rounded">
                Durable
              </span>
            </div>
            <h3 className="text-sm font-bold text-white mb-2">Atomic Ingestion</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Every incoming event is committed to PostgreSQL with a 24-hour unique idempotency index. Zero dropped events during network blips or client retries.
            </p>
            <div className="mt-4 pt-3 border-t border-[#141A17]">
              <Link
                href="/core-concepts/idempotency-keys"
                className="text-xs text-[#22C55E] hover:underline inline-flex items-center gap-1 font-semibold"
              >
                <span>Read Idempotency Spec</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-[#1B241F] bg-[#0B0D0C] p-5 hover:border-[#22C55E]/40 transition-all hover:-translate-y-0.5">
            <div className="flex items-center justify-between mb-3">
              <Radio className="w-5 h-5 text-emerald-400" />
              <span className="font-mono text-[10px] uppercase font-bold text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded">
                Fair-Share
              </span>
            </div>
            <h3 className="text-sm font-bold text-white mb-2">Tenant Concurrency Caps</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Granular per-tenant concurrency semaphores and token bucket rate limits protect downstream customer servers and eliminate noisy-neighbor starvation.
            </p>
            <div className="mt-4 pt-3 border-t border-[#141A17]">
              <Link
                href="/core-concepts/projects-and-tenants"
                className="text-xs text-[#22C55E] hover:underline inline-flex items-center gap-1 font-semibold"
              >
                <span>Multi-Tenant Architecture</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-[#1B241F] bg-[#0B0D0C] p-5 hover:border-[#22C55E]/40 transition-all hover:-translate-y-0.5">
            <div className="flex items-center justify-between mb-3">
              <RefreshCw className="w-5 h-5 text-amber-400" />
              <span className="font-mono text-[10px] uppercase font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded">
                TTL + DLX
              </span>
            </div>
            <h3 className="text-sm font-bold text-white mb-2">RabbitMQ Delayed Retries</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Zero database polling overhead. Exponential backoff with full jitter scheduled dynamically via RabbitMQ message TTL and Dead-Letter Exchanges.
            </p>
            <div className="mt-4 pt-3 border-t border-[#141A17]">
              <Link
                href="/core-concepts/retries-and-backoff"
                className="text-xs text-[#22C55E] hover:underline inline-flex items-center gap-1 font-semibold"
              >
                <span>Retry Engine &amp; Jitter</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-[#1B241F] bg-[#0B0D0C] p-5 hover:border-[#22C55E]/40 transition-all hover:-translate-y-0.5">
            <div className="flex items-center justify-between mb-3">
              <Lock className="w-5 h-5 text-green-300" />
              <span className="font-mono text-[10px] uppercase font-bold text-green-300 bg-green-300/10 px-2 py-0.5 rounded">
                Security
              </span>
            </div>
            <h3 className="text-sm font-bold text-white mb-2">HMAC-SHA256 &amp; Key Rotation</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Signed headers with timestamp replay protection, AES-256-GCM encrypted secrets, and dual-signature grace periods during secret rotation.
            </p>
            <div className="mt-4 pt-3 border-t border-[#141A17]">
              <Link
                href="/guides/verify-webhook-signatures"
                className="text-xs text-[#22C55E] hover:underline inline-flex items-center gap-1 font-semibold"
              >
                <span>Verification Recipes</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-[#1B241F] bg-[#0B0D0C] p-5 hover:border-[#22C55E]/40 transition-all hover:-translate-y-0.5">
            <div className="flex items-center justify-between mb-3">
              <Zap className="w-5 h-5 text-red-400" />
              <span className="font-mono text-[10px] uppercase font-bold text-red-400 bg-red-400/10 px-2 py-0.5 rounded">
                Recovery
              </span>
            </div>
            <h3 className="text-sm font-bold text-white mb-2">Dead-Letter Queue &amp; Replay</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Exhausted deliveries preserve complete HTTP attempt histories. Inspect status codes, latency, and response bodies, then replay safely.
            </p>
            <div className="mt-4 pt-3 border-t border-[#141A17]">
              <Link
                href="/core-concepts/dead-letter-queue"
                className="text-xs text-[#22C55E] hover:underline inline-flex items-center gap-1 font-semibold"
              >
                <span>DLQ Mechanics</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-[#1B241F] bg-[#0B0D0C] p-5 hover:border-[#22C55E]/40 transition-all hover:-translate-y-0.5">
            <div className="flex items-center justify-between mb-3">
              <Terminal className="w-5 h-5 text-[#22C55E]" />
              <span className="font-mono text-[10px] uppercase font-bold text-[#22C55E] bg-[#22C55E]/10 px-2 py-0.5 rounded">
                Zero Drift
              </span>
            </div>
            <h3 className="text-sm font-bold text-white mb-2">Official TypeScript SDK &amp; CLI</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Strongly typed SDK with operation-safe retries and typed error classes, paired with <code className="font-mono text-[#22C55E]">zyvan listen</code> for local forwarding.
            </p>
            <div className="mt-4 pt-3 border-t border-[#141A17]">
              <Link
                href="/sdks/typescript-node"
                className="text-xs text-[#22C55E] hover:underline inline-flex items-center gap-1 font-semibold"
              >
                <span>Explore TypeScript SDK</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. In-House Webhooks vs Zyvan Comparison Table */}
      <section className="space-y-4">
        <div>
          <h2 className="text-sm font-bold text-zinc-100 uppercase tracking-wider font-mono">
            In-House Webhooks vs. Zyvan Engine
          </h2>
          <p className="text-sm text-zinc-400">
            Why engineering teams move from home-grown cron loops to managed infrastructure.
          </p>
        </div>

        <div className="rounded-xl border border-[#1B241F] bg-[#080A09] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-[13px]">
              <thead className="bg-[#0B0D0C] border-b border-[#1B241F] text-zinc-400 uppercase text-[11px] font-mono">
                <tr>
                  <th className="py-3 px-4 font-semibold">Capability</th>
                  <th className="py-3 px-4 font-semibold text-zinc-500">Naive In-House Implementation</th>
                  <th className="py-3 px-4 font-semibold text-[#22C55E]">Zyvan Platform</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141A17] text-zinc-300">
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-white">Retry Scheduling</td>
                  <td className="py-3.5 px-4 text-zinc-400">
                    Database polling cron (<code className="font-mono text-xs text-zinc-300">SELECT ... WHERE next_retry &lt; NOW()</code>), table lock contention
                  </td>
                  <td className="py-3.5 px-4 text-[#22C55E] font-medium">
                    RabbitMQ message TTL + DLX (constant-time scheduling, zero DB polling)
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-white">Idempotency</td>
                  <td className="py-3.5 px-4 text-zinc-400">
                    Application-level cache checks with race condition vulnerabilities
                  </td>
                  <td className="py-3.5 px-4 text-[#22C55E] font-medium">
                    PostgreSQL atomic unique index <code className="font-mono text-xs">(project_id, idempotency_key)</code>
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-white">Tenant Fair Share</td>
                  <td className="py-3.5 px-4 text-zinc-400">
                    Flat FIFO queue; one crashing customer starves all other deliveries
                  </td>
                  <td className="py-3.5 px-4 text-[#22C55E] font-medium">
                    Per-tenant Redis token bucket rate limits &amp; concurrency semaphores
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-white">Security &amp; SSRF</td>
                  <td className="py-3.5 px-4 text-zinc-400">
                    Unauthenticated HTTP <code className="font-mono text-xs text-zinc-300">fetch()</code>, vulnerable to internal network port scanning
                  </td>
                  <td className="py-3.5 px-4 text-[#22C55E] font-medium">
                    DNS pinning, private IP blocklist, AES-256-GCM secret encryption
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-white">SDK &amp; Verification</td>
                  <td className="py-3.5 px-4 text-zinc-400">
                    Custom cryptographic code copy-pasted across receiver services
                  </td>
                  <td className="py-3.5 px-4 text-[#22C55E] font-medium">
                    Timing-safe <code className="font-mono text-xs">webhooks.constructEvent</code> with rotation &amp; replay checks
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 6. Explore Documentation Sections */}
      <section className="space-y-6">
        <div>
          <h2 className="text-sm font-bold text-zinc-100 uppercase tracking-wider font-mono">
            Explore Documentation &amp; Tools
          </h2>
          <p className="text-sm text-zinc-400">
            Jump directly into guides, SDKs, interactive API tools, or AI-friendly specs.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Link
            href="/getting-started/quickstart"
            className="group rounded-xl border border-[#1B241F] bg-[#0B0D0C] p-5 hover:border-[#22C55E]/40 hover:bg-[#111513] transition-all hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-2 mb-2 text-[#22C55E]">
              <Zap className="w-4 h-4" />
              <h3 className="font-semibold text-sm text-zinc-100 group-hover:text-[#22C55E] transition-colors">
                Quickstart Guide
              </h3>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Create a project, register a destination, and deliver your first signed event in under 5 minutes.
            </p>
          </Link>

          <Link
            href="/core-concepts/events-and-deliveries"
            className="group rounded-xl border border-[#1B241F] bg-[#0B0D0C] p-5 hover:border-[#22C55E]/40 hover:bg-[#111513] transition-all hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-2 mb-2 text-[#22C55E]">
              <Compass className="w-4 h-4" />
              <h3 className="font-semibold text-sm text-zinc-100 group-hover:text-[#22C55E] transition-colors">
                Core Concepts
              </h3>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Understand the 1-to-N-to-M delivery model, idempotency keys, and tenant concurrency envelopes.
            </p>
          </Link>

          <Link
            href="/getting-started/ai-and-llms"
            className="group rounded-xl border border-[#1B241F] bg-[#0B0D0C] p-5 hover:border-[#22C55E]/40 hover:bg-[#111513] transition-all hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-2 mb-2 text-[#22C55E]">
              <Sparkles className="w-4 h-4" />
              <h3 className="font-semibold text-sm text-zinc-100 group-hover:text-[#22C55E] transition-colors">
                AI Tools &amp; llms.txt
              </h3>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Feed Zyvan&apos;s <code className="font-mono text-[#22C55E]">llms.txt</code> and OpenAPI spec straight into Cursor, Claude, or Windsurf.
            </p>
          </Link>

          <Link
            href="/sdks/typescript-node"
            className="group rounded-xl border border-[#1B241F] bg-[#0B0D0C] p-5 hover:border-[#22C55E]/40 hover:bg-[#111513] transition-all hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-2 mb-2 text-[#22C55E]">
              <Terminal className="w-4 h-4" />
              <h3 className="font-semibold text-sm text-zinc-100 group-hover:text-[#22C55E] transition-colors">
                TypeScript SDK
              </h3>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Install and configure <code className="font-mono text-[#22C55E]">@zyvan/sdk</code> with operation-safe retries and typed error classes.
            </p>
          </Link>

          <Link
            href="/sdks/cli"
            className="group rounded-xl border border-[#1B241F] bg-[#0B0D0C] p-5 hover:border-[#22C55E]/40 hover:bg-[#111513] transition-all hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-2 mb-2 text-[#22C55E]">
              <Terminal className="w-4 h-4" />
              <h3 className="font-semibold text-sm text-zinc-100 group-hover:text-[#22C55E] transition-colors">
                Zyvan CLI Reference
              </h3>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Trigger events, triage dead letters, and tunnel webhooks locally with <code className="font-mono text-[#22C55E]">zyvan listen</code>.
            </p>
          </Link>

          <Link
            href="/api-reference/events"
            className="group rounded-xl border border-[#1B241F] bg-[#0B0D0C] p-5 hover:border-[#22C55E]/40 hover:bg-[#111513] transition-all hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-2 mb-2 text-[#22C55E]">
              <FileCode className="w-4 h-4" />
              <h3 className="font-semibold text-sm text-zinc-100 group-hover:text-[#22C55E] transition-colors">
                REST API Reference
              </h3>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Endpoints for events, destinations, deliveries, tenants, usage analytics, and DLQ replays.
            </p>
          </Link>

          <Link
            href="/tools/api-explorer"
            className="group rounded-xl border border-[#1B241F] bg-[#0B0D0C] p-5 hover:border-[#22C55E]/40 hover:bg-[#111513] transition-all hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-2 mb-2 text-[#22C55E]">
              <FileCode className="w-4 h-4" />
              <h3 className="font-semibold text-sm text-zinc-100 group-hover:text-[#22C55E] transition-colors">
                OpenAPI 3.1 Explorer
              </h3>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Inspect live OpenAPI 3.1 route contracts and execute authenticated requests in the playground.
            </p>
          </Link>

          <Link
            href="/tools/signature-debugger"
            className="group rounded-xl border border-[#1B241F] bg-[#0B0D0C] p-5 hover:border-[#22C55E]/40 hover:bg-[#111513] transition-all hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-2 mb-2 text-[#22C55E]">
              <ShieldCheck className="w-4 h-4" />
              <h3 className="font-semibold text-sm text-zinc-100 group-hover:text-[#22C55E] transition-colors">
                HMAC Signature Debugger
              </h3>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Test <code className="font-mono text-[#22C55E]">X-Zyvan-Signature</code> headers, canonical payloads, and 300s replay windows client-side.
            </p>
          </Link>

          <Link
            href="/tools/webhook-inbox"
            className="group rounded-xl border border-[#1B241F] bg-[#0B0D0C] p-5 hover:border-[#22C55E]/40 hover:bg-[#111513] transition-all hover:-translate-y-0.5"
          >
            <div className="flex items-center gap-2 mb-2 text-[#22C55E]">
              <Server className="w-4 h-4" />
              <h3 className="font-semibold text-sm text-zinc-100 group-hover:text-[#22C55E] transition-colors">
                Webhook Sandbox Inbox
              </h3>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Provision an ephemeral HTTP test endpoint, simulate status codes, and inspect signed deliveries live.
            </p>
          </Link>
        </div>
      </section>
    </div>
  );
}
