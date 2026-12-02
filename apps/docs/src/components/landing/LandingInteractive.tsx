'use client';

import React, { useId, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  Copy,
  Terminal,
  ShieldCheck,
  RotateCcw,
  Code2,
  Layers,
  Zap,
  Database,
  Radio,
  Lock,
  Play,
  Activity,
} from 'lucide-react';
import { renderHighlightedCode } from '@/lib/syntax-highlight';

type PackageManager = 'pnpm' | 'npm' | 'yarn' | 'bun';
type TraceScenario = 'happy' | 'retry' | 'dlq';

interface CodeSnippet {
  id: string;
  label: string;
  icon: React.ReactNode;
  language: string;
  filename: string;
  description: string;
  code: string;
}

const CODE_SNIPPETS: CodeSnippet[] = [
  {
    id: 'publish',
    label: 'Publish Event',
    icon: <Zap className="w-3.5 h-3.5" />,
    language: 'typescript',
    filename: 'publish-event.ts',
    description: 'Dispatch an event with PostgreSQL idempotency and multi-tenant scoping.',
    code: `import { ZyvanClient } from '@zyvan/sdk';

const zyvan = new ZyvanClient({
  apiKey: process.env.ZYVAN_API_KEY!,
  projectId: 'prj_live_01H8X92M4Q',
});

// Idempotent ingestion (< 25ms P95 commit to outbox)
const res = await zyvan.events.send({
  type: 'payment.succeeded',
  tenantId: 'cust_acme_corp',
  idempotencyKey: 'tx_ord_998124_stripe',
  payload: {
    orderId: 'ord_998124',
    amount: 14900,
    currency: 'USD',
  },
});

console.log(\`Event queued: \${res.event_id} (Status: \${res.status})\`);`,
  },
  {
    id: 'verify',
    label: 'Verify Webhook',
    icon: <ShieldCheck className="w-3.5 h-3.5" />,
    language: 'typescript',
    filename: 'verify-webhook.ts',
    description: 'Zero-dependency HMAC-SHA256 verification with replay window protection.',
    code: `import { webhooks, WebhookVerificationError } from '@zyvan/sdk';

export async function POST(request: Request) {
  const rawBody = await request.text();

  try {
    // Supports single secret or secret[] for zero-downtime key rotation
    const event = webhooks.constructEvent({
      payload: rawBody,
      headers: request.headers,
      secret: process.env.ZYVAN_WEBHOOK_SECRET!,
      toleranceSec: 300,
    });

    return Response.json({ received: true, type: event.type });
  } catch (err) {
    if (err instanceof WebhookVerificationError) {
      return new Response(err.message, { status: 401 });
    }
    return new Response('Internal error', { status: 500 });
  }
}`,
  },
  {
    id: 'replay',
    label: 'Replay DLQ',
    icon: <RotateCcw className="w-3.5 h-3.5" />,
    language: 'typescript',
    filename: 'replay-dlq.ts',
    description: 'Atomically replay exhausted deliveries after downstream recovery.',
    code: `import { ZyvanClient } from '@zyvan/sdk';

const zyvan = new ZyvanClient({
  apiKey: process.env.ZYVAN_API_KEY!,
});

// Rate-paced bulk replay guarded by Idempotency-Key
const result = await zyvan.deadLetters.replayBulk(
  {
    filter: {
      destinationId: 'dst_analytics_hook',
      from: new Date(Date.now() - 3600 * 1000).toISOString(),
    },
    limit: 250,
  },
  { idempotencyKey: 'bulk_replay_outage_recovery' }
);

console.log('Replayed open dead letters:', result);`,
  },
  {
    id: 'cli',
    label: 'Zyvan CLI',
    icon: <Terminal className="w-3.5 h-3.5" />,
    language: 'bash',
    filename: 'terminal.sh',
    description: 'Trigger events, triage DLQ items, and forward live webhooks to localhost.',
    code: `# Authenticate local CLI profile
zyvan login --api-key zyvan_live_99f2e718b... --base-url http://localhost:4000

# Dispatch a test event with automatic Idempotency-Key
zyvan trigger invoice.paid --data '{"amount":4900}' --tenant cust_acme

# Stream live webhooks directly to your local Next.js / Express handler
zyvan listen --forward-to http://localhost:3005/api/webhooks`,
  },
  {
    id: 'curl',
    label: 'REST (cURL)',
    icon: <Code2 className="w-3.5 h-3.5" />,
    language: 'bash',
    filename: 'request.sh',
    description: 'Standard HTTP REST API request with Idempotency-Key header.',
    code: `curl -X POST https://api.zyvan.dev/v1/events \\
  -H "Authorization: Bearer zyvan_live_99f2e718b..." \\
  -H "X-Project-Id: prj_live_01H8X92M4Q" \\
  -H "Idempotency-Key: evt_ord_998124_stripe" \\
  -H "Content-Type: application/json" \\
  -d '{
    "type": "invoice.generated",
    "tenant_id": "cust_acme_corp",
    "data": { "invoice_id": "inv_10284", "total": 4900 }
  }'`,
  },
];

const PIPELINE_STEPS = [
  {
    step: 1,
    title: 'Durable Ingestion',
    badge: 'PostgreSQL',
    icon: <Database className="w-4 h-4 text-[#22C55E]" />,
    detail:
      'Zod-validated payload committed transactionally alongside its OutboxMessage and 24-hour idempotency key.',
    metric: '< 25ms P95',
  },
  {
    step: 2,
    title: 'Tenant Router',
    badge: 'Fair Share',
    icon: <Layers className="w-4 h-4 text-emerald-400" />,
    detail:
      'Matches active destinations by tenant and wildcard eventTypes while enforcing per-tenant rate & concurrency caps.',
    metric: '10k+ req/s',
  },
  {
    step: 3,
    title: 'HMAC & SSRF Dispatch',
    badge: 'Signed HTTP',
    icon: <Lock className="w-4 h-4 text-green-300" />,
    detail:
      'Decrypts AES-256-GCM secret, verifies public DNS via SSRF guard, and sends timestamped X-Zyvan-Signature.',
    metric: '10s Timeout',
  },
  {
    step: 4,
    title: 'DLX Retry & DLQ',
    badge: 'Zero Polling',
    icon: <Radio className="w-4 h-4 text-amber-400" />,
    detail:
      'Routes 429/5xx failures into RabbitMQ TTL+DLX delay tiers with full jitter, archiving exhausted jobs for atomic replay.',
    metric: '1-Click Replay',
  },
];

const TRACE_SCENARIOS: Record<
  TraceScenario,
  {
    label: string;
    badge: string;
    badgeClass: string;
    logs: { ts: string; stage: number; text: string; status: 'ok' | 'warn' | 'err' }[];
  }
> = {
  happy: {
    label: 'Happy Path (200 OK)',
    badge: 'Delivered in 42ms',
    badgeClass: 'text-[#22C55E] bg-[#22C55E]/10 border-[#22C55E]/30',
    logs: [
      { ts: '00:00.004', stage: 1, text: 'POST /v1/events -> 202 Accepted (evt_01J9A4) + Outbox committed', status: 'ok' },
      { ts: '00:00.011', stage: 2, text: 'Tenant lease acquired (cust_acme 1/5 slots, destination dst_billing matched)', status: 'ok' },
      { ts: '00:00.016', stage: 3, text: 'DNS pinned -> HMAC-SHA256 signed (X-Zyvan-Signature: v1=88f1c...)', status: 'ok' },
      { ts: '00:00.042', stage: 4, text: 'Consumer responded HTTP 200 OK -> Delivery marked DELIVERED', status: 'ok' },
    ],
  },
  retry: {
    label: '503 -> DLX Retry -> 200',
    badge: 'Self-Healed',
    badgeClass: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    logs: [
      { ts: '00:00.005', stage: 1, text: 'POST /v1/events -> Outbox published to zyvan.delivery.direct', status: 'ok' },
      { ts: '00:00.019', stage: 3, text: 'Attempt #1 POST https://api.acme.com/hooks -> HTTP 503 Service Unavailable', status: 'warn' },
      { ts: '00:00.022', stage: 4, text: 'Published to RabbitMQ retry tier_10s (jitter=8.4s), semaphore released', status: 'warn' },
      { ts: '00:08.461', stage: 4, text: 'Attempt #2 completed HTTP 200 OK (39ms) -> Delivery DELIVERED', status: 'ok' },
    ],
  },
  dlq: {
    label: 'Outage -> DLQ -> Replay',
    badge: 'Recovered via Replay',
    badgeClass: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
    logs: [
      { ts: '00:00.018', stage: 3, text: 'Attempts 1..5 failed (ECONNREFUSED) -> Circuit breaker tripped', status: 'err' },
      { ts: '00:05.104', stage: 4, text: 'Moved to DeadLetter (reason=max_attempts_exceeded) + Alert email sent', status: 'err' },
      { ts: '00:12.000', stage: 4, text: 'Operator triggered POST /v1/dead-letters/del_91/replay (Idempotency-Key)', status: 'ok' },
      { ts: '00:12.049', stage: 4, text: 'Replay attempt #6 -> HTTP 200 OK -> DeadLetter resolved', status: 'ok' },
    ],
  },
};

export function LandingInteractive() {
  const pmLayoutId = useId();
  const codeLayoutId = useId();
  const traceLayoutId = useId();

  const [selectedPm, setSelectedPm] = useState<PackageManager>('pnpm');
  const [activeSnippetId, setActiveSnippetId] = useState<string>('publish');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedInstall, setCopiedInstall] = useState(false);
  const [activeStep, setActiveStep] = useState<number>(1);
  const [scenario, setScenario] = useState<TraceScenario>('retry');

  const installCommands: Record<PackageManager, string> = {
    pnpm: 'pnpm add @zyvan/sdk',
    npm: 'npm install @zyvan/sdk',
    yarn: 'yarn add @zyvan/sdk',
    bun: 'bun add @zyvan/sdk',
  };

  const activeSnippet = CODE_SNIPPETS.find((s) => s.id === activeSnippetId) || CODE_SNIPPETS[0];
  const activeTrace = TRACE_SCENARIOS[scenario];

  const copyInstall = async () => {
    try {
      await navigator.clipboard.writeText(installCommands[selectedPm]);
      setCopiedInstall(true);
      setTimeout(() => setCopiedInstall(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const copySnippet = async () => {
    try {
      await navigator.clipboard.writeText(activeSnippet.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Quick Install Bar */}
      <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="text-xs uppercase font-bold text-[var(--t-heading)] tracking-wider flex items-center gap-2 font-mono">
              <Terminal className="w-3.5 h-3.5 text-[var(--t-green)]" />
              Install @zyvan/sdk
            </span>
            <span className="font-mono rounded-full bg-[#22C55E]/10 border border-[#22C55E]/25 px-2 py-0.5 text-[10px] text-[var(--t-green)] font-medium">
              Zero External Deps
            </span>
          </div>

          <div className="flex items-center bg-[var(--t-bg)] p-1 rounded-lg border border-[var(--t-border)]">
            {(['pnpm', 'npm', 'yarn', 'bun'] as PackageManager[]).map((pm) => {
              const selected = selectedPm === pm;
              return (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setSelectedPm(pm)}
                  className={`relative px-2.5 py-1 text-xs rounded-md font-mono font-medium transition-colors cursor-pointer ${
                    selected ? 'text-black font-semibold' : 'text-[var(--t-muted)] hover:text-[var(--t-text)]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId={`pmPill-${pmLayoutId}`}
                      transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                      className="absolute inset-0 rounded-md bg-[#22C55E]"
                    />
                  )}
                  <span className="relative z-10">{pm}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3 bg-[var(--t-bg)] rounded-lg border border-[var(--t-border)] px-4 py-2.5">
          <div className="flex items-center gap-3 overflow-x-auto text-xs font-mono text-[var(--t-heading)]">
            <span className="text-[var(--t-green)] font-bold select-none">$</span>
            <code>{installCommands[selectedPm]}</code>
          </div>
          <button
            type="button"
            onClick={copyInstall}
            className="flex items-center gap-1.5 shrink-0 text-xs text-[var(--t-text)] hover:text-[var(--t-heading)] bg-[var(--t-elevated)] hover:bg-[var(--t-border)] border border-[var(--t-border)] rounded-md px-2.5 py-1 transition-colors cursor-pointer"
            aria-label="Copy install command"
          >
            {copiedInstall ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                <span className="text-[#22C55E] text-[11px] font-medium">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span className="text-[11px]">Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Interactive Code Playground Showcase */}
      <div className="rounded-xl border border-[#1F1F1F] bg-[#0F0F0F] overflow-hidden shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F1F1F] bg-[#121212] px-3 py-2">
          <div className="flex items-center gap-1 overflow-x-auto py-0.5">
            {CODE_SNIPPETS.map((snippet) => {
              const isActive = snippet.id === activeSnippetId;
              return (
                <button
                  key={snippet.id}
                  type="button"
                  onClick={() => setActiveSnippetId(snippet.id)}
                  className={`relative flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive ? 'text-[#4ADE80]' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId={`codeShowcasePill-${codeLayoutId}`}
                      transition={{ type: 'spring', stiffness: 460, damping: 35 }}
                      className="absolute inset-0 rounded-lg bg-[#152419] border border-[#4ADE80]/30"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    {snippet.icon}
                    <span>{snippet.label}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-[11px] text-zinc-500 font-mono">
              {activeSnippet.filename}
            </span>
            <button
              type="button"
              onClick={copySnippet}
              className="flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white bg-[#171717] hover:bg-[#1F1F1F] border border-[#1F1F1F] rounded-lg px-2.5 py-1 transition-colors cursor-pointer"
              aria-label="Copy code snippet"
            >
              {copiedCode ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                  <span className="text-[#22C55E] text-[11px] font-medium">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span className="text-[11px]">Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="bg-[#121212] border-b border-[#1F1F1F] px-4 py-2 text-xs text-zinc-400 flex items-center justify-between">
          <span>{activeSnippet.description}</span>
          <span className="font-mono text-[11px] text-[#4ADE80] hidden md:inline">
            ● Production Verified API
          </span>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeSnippet.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="p-4 sm:p-5 overflow-x-auto font-mono text-[13px] leading-relaxed text-zinc-200 bg-[#0F0F0F]"
          >
            <pre className="selection:bg-[#22C55E]/25">
              <code>{renderHighlightedCode(activeSnippet.code, activeSnippet.language)}</code>
            </pre>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Interactive 4-Stage Execution Pipeline + Live Simulation Trace */}
      <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--t-border)] pb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Activity className="w-4 h-4 text-[var(--t-green)]" />
              <h3 className="font-heading text-base font-medium text-[var(--t-heading)] tracking-tight">
                Event Execution Pipeline
              </h3>
            </div>
            <p className="text-xs text-[var(--t-muted)]">
              Click any stage or simulate failure modes to inspect how Zyvan delivers webhooks cleanly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] p-1">
            {(Object.keys(TRACE_SCENARIOS) as TraceScenario[]).map((key) => {
              const selected = scenario === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setScenario(key)}
                  className={`relative rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    selected ? 'text-[var(--t-heading)] font-semibold' : 'text-[var(--t-muted)] hover:text-[var(--t-text)]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId={`tracePill-${traceLayoutId}`}
                      transition={{ type: 'spring', stiffness: 460, damping: 35 }}
                      className="absolute inset-0 rounded-md bg-[var(--t-active-bg)] border border-[var(--t-active-border)]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1">
                    <Play className="w-2.5 h-2.5 text-[var(--t-green)]" />
                    {TRACE_SCENARIOS[key].label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4 Interactive Stage Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PIPELINE_STEPS.map((s) => {
            const isSelected = activeStep === s.step;
            return (
              <motion.button
                type="button"
                key={s.step}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => setActiveStep(s.step)}
                className={`text-left cursor-pointer rounded-xl border p-4 transition-colors ${
                  isSelected
                    ? 'border-[var(--t-green)] bg-[var(--t-elevated)] shadow-[0_0_20px_rgba(34,197,94,0.1)]'
                    : 'border-[var(--t-border)] bg-[var(--t-bg)] hover:border-[var(--t-active-border)] hover:bg-[var(--t-elevated)]'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono flex h-5 w-5 items-center justify-center rounded-full bg-[var(--t-surface)] border border-[var(--t-border)] text-[10px] font-bold text-[var(--t-text)]">
                      {s.step}
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-[var(--t-green)] uppercase tracking-wider">
                      {s.badge}
                    </span>
                  </div>
                  {s.icon}
                </div>
                <h4 className="font-heading text-xs font-medium text-[var(--t-heading)] mb-1.5">{s.title}</h4>
                <p className="text-xs text-[var(--t-muted)] leading-relaxed mb-3">{s.detail}</p>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--t-border)] text-[11px] font-mono">
                  <span className="text-[var(--t-muted-dim)]">Guarantee</span>
                  <span className="text-[var(--t-green)] font-semibold whitespace-nowrap">{s.metric}</span>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Simulated Execution Trace Log */}
        <div className="rounded-lg border border-[#1F1F1F] bg-[#0F0F0F] p-4 font-mono text-xs">
          <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[#1F1F1F]">
            <span className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">
              Live Execution Trace Preview
            </span>
            <span className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${activeTrace.badgeClass}`}>
              {activeTrace.badge}
            </span>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={scenario}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="space-y-2"
            >
              {activeTrace.logs.map((entry, idx) => (
                <motion.div
                  key={`${scenario}-${idx}`}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.05 }}
                  onClick={() => setActiveStep(entry.stage)}
                  className={`flex items-start gap-3 rounded px-2 py-1 cursor-pointer transition-colors ${
                    activeStep === entry.stage ? 'bg-[#171717]' : 'hover:bg-[#121212]'
                  }`}
                >
                  <span className="text-zinc-500 shrink-0">{entry.ts}</span>
                  <span
                    className={`shrink-0 ${
                      entry.status === 'ok'
                        ? 'text-[#22C55E]'
                        : entry.status === 'warn'
                        ? 'text-amber-400'
                        : 'text-red-400'
                    }`}
                  >
                    ●
                  </span>
                  <span className="text-zinc-300">{entry.text}</span>
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
