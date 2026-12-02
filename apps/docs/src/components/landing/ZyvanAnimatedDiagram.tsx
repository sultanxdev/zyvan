'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ShieldCheck, Layers, Zap, RotateCcw } from 'lucide-react';

type StageKey = 'ingest' | 'outbox' | 'router' | 'deliver';

const STAGE_DETAILS: Record<
  StageKey,
  {
    title: string;
    subtitle: string;
    helpTitle: string;
    helpText: string;
    metric: string;
  }
> = {
  ingest: {
    title: '1. Idempotent Ingestion',
    subtitle: 'POST /v1/events + Idempotency-Key',
    helpTitle: 'Prevents duplicate webhooks on network drops',
    helpText:
      'Every incoming event is schema-validated with Zod and deduplicated via a 24-hour PostgreSQL unique constraint before returning 202 Accepted.',
    metric: '< 25ms P95',
  },
  outbox: {
    title: '2. PostgreSQL Outbox',
    subtitle: 'Atomic event + outbox commit',
    helpTitle: 'Zero lost events if queues blip',
    helpText:
      'Events and OutboxMessages commit in one ACID transaction. Even if RabbitMQ restarts mid-request, the outbox publisher guarantees dispatch.',
    metric: 'At-least-once',
  },
  router: {
    title: '3. Tenant Router & DLX',
    subtitle: 'Fair-share semaphores + TTL tiers',
    helpTitle: 'Stops noisy-neighbor starvation',
    helpText:
      'Isolates each customer with dedicated concurrency caps and routes transient 429/5xx failures through RabbitMQ TTL+DLX delay tiers with zero DB polling.',
    metric: 'O(1) Retries',
  },
  deliver: {
    title: '4. Signed Delivery & DLQ',
    subtitle: 'HMAC-SHA256 + DNS Pinning',
    helpTitle: 'SSRF-safe delivery & 1-click recovery',
    helpText:
      'Pins resolved public IPs to block internal SSRF, signs raw payloads with AES-256-GCM decrypted secrets, and archives outages to DLQ for atomic replay.',
    metric: '300s Window',
  },
};

const BENEFITS = [
  {
    icon: Zap,
    title: 'Fast, Non-Blocking Ingestion',
    body: 'Commit events in <25ms without waiting on slow customer webhook receivers.',
  },
  {
    icon: Layers,
    title: 'Multi-Tenant Fair Queuing',
    body: 'Per-tenant concurrency limits prevent one bursting customer from stalling others.',
  },
  {
    icon: ShieldCheck,
    title: 'SSRF & Signature Defense',
    body: 'DNS socket pinning, HTTPS enforcement, and dual-secret HMAC rotation built in.',
  },
  {
    icon: RotateCcw,
    title: 'Zero-Polling Backoff & DLQ',
    body: 'Full-jitter RabbitMQ delay tiers plus forensic audit trails and bulk replay.',
  },
];

export function ZyvanAnimatedDiagram() {
  const [selectedStage, setSelectedStage] = useState<StageKey>('outbox');
  const active = STAGE_DETAILS[selectedStage];

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4 sm:p-5 space-y-4 overflow-hidden">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--t-border)]">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--t-heading)]">
            <span className="h-2 w-2 rounded-full bg-[#4ADE80] motion-safe:animate-pulse" />
            <span>How Zyvan Delivers Webhooks</span>
          </div>
          <span className="font-mono text-[11px] text-[var(--t-muted)]">
            Click any stage below to inspect guarantees
          </span>
        </div>

        {/* Interactive Animated SVG Pipeline */}
        <div className="w-full overflow-x-auto">
          <svg
            viewBox="0 0 760 220"
            className="w-full min-w-[640px] h-auto select-none"
            role="img"
            aria-label="Animated architecture diagram showing Your App -> PostgreSQL Outbox -> Tenant Router and RabbitMQ DLX -> Signed Consumer Endpoints and Dead-Letter Queue"
          >
            <defs>
              <linearGradient id="zyvanLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#22C55E" stopOpacity="0.25" />
                <stop offset="50%" stopColor="#4ADE80" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#22C55E" stopOpacity="0.25" />
              </linearGradient>
              <filter id="zyvanGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Subtle background grid dots */}
            <pattern id="zyvanGrid" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="12" cy="12" r="0.8" fill="#27272A" opacity="0.55" />
            </pattern>
            <rect width="760" height="220" rx="10" fill="#0B0B0B" />
            <rect width="760" height="220" rx="10" fill="url(#zyvanGrid)" />

            {/* Connector Paths: Stage 1 -> Stage 2 -> Stage 3 -> Stage 4 */}
            <path
              d="M 164 88 L 210 88"
              stroke="#262626"
              strokeWidth="2"
              fill="none"
            />
            <motion.path
              d="M 164 88 L 210 88"
              stroke="#4ADE80"
              strokeWidth="2"
              strokeDasharray="6 6"
              fill="none"
              animate={{ strokeDashoffset: [24, 0] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
            />

            <path
              d="M 358 88 L 404 88"
              stroke="#262626"
              strokeWidth="2"
              fill="none"
            />
            <motion.path
              d="M 358 88 L 404 88"
              stroke="#4ADE80"
              strokeWidth="2"
              strokeDasharray="6 6"
              fill="none"
              animate={{ strokeDashoffset: [24, 0] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'linear', delay: 0.25 }}
            />

            {/* Top Fan-out Bezier to Signed Consumer (200 OK) */}
            <path
              d="M 554 78 C 578 78, 576 52, 600 52"
              stroke="#262626"
              strokeWidth="2"
              fill="none"
            />
            <motion.path
              d="M 554 78 C 578 78, 576 52, 600 52"
              stroke="#4ADE80"
              strokeWidth="2"
              strokeDasharray="6 6"
              fill="none"
              animate={{ strokeDashoffset: [24, 0] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'linear', delay: 0.5 }}
            />

            {/* Bottom Retry / DLQ loop path */}
            <path
              d="M 554 102 C 578 102, 576 134, 600 134"
              stroke="#262626"
              strokeWidth="2"
              fill="none"
            />
            <motion.path
              d="M 554 102 C 578 102, 576 134, 600 134"
              stroke="#F59E0B"
              strokeWidth="1.75"
              strokeDasharray="5 5"
              fill="none"
              animate={{ strokeDashoffset: [20, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
            />

            {/* Feedback arrow from Retrying -> Tenant Router */}
            <path
              d="M 600 172 C 520 198, 479 198, 479 138"
              stroke="#27272A"
              strokeWidth="1.5"
              strokeDasharray="4 4"
              fill="none"
            />
            <text x="538" y="198" textAnchor="middle" fill="#71717A" fontSize="9.5" fontFamily="monospace">
              Full-Jitter DLX Retry Loop
            </text>

            {/* Travelling Glowing Packet Dot across main pipeline */}
            <motion.circle
              cx={164}
              cy={88}
              r={4}
              fill="#4ADE80"
              filter="url(#zyvanGlow)"
              initial={{ cx: 164, cy: 88, opacity: 0 }}
              animate={{
                cx: [164, 210, 358, 404, 554, 600],
                cy: [88, 88, 88, 88, 78, 52],
                opacity: [0, 1, 1, 1, 1, 0],
              }}
              transition={{
                duration: 3.2,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />

            {/* Node 1: Your Application */}
            <g
              className="cursor-pointer"
              onClick={() => setSelectedStage('ingest')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && setSelectedStage('ingest')}
            >
              <rect
                x="16"
                y="42"
                width="148"
                height="92"
                rx="10"
                fill={selectedStage === 'ingest' ? '#152419' : '#121212'}
                stroke={selectedStage === 'ingest' ? '#4ADE80' : '#262626'}
                strokeWidth="1.5"
              />
              <text x="30" y="64" fill="#4ADE80" fontSize="9.5" fontFamily="monospace" fontWeight="600">
                01 · APP
              </text>
              <text x="30" y="84" fill="#FFFFFF" fontSize="13" fontWeight="600">
                Your Backend
              </text>
              <text x="30" y="102" fill="#A1A1AA" fontSize="10.5" fontFamily="monospace">
                POST /v1/events
              </text>
              <text x="30" y="120" fill="#71717A" fontSize="10">
                Idempotency-Key
              </text>
            </g>

            {/* Node 2: PostgreSQL Outbox */}
            <g
              className="cursor-pointer"
              onClick={() => setSelectedStage('outbox')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && setSelectedStage('outbox')}
            >
              <rect
                x="210"
                y="42"
                width="148"
                height="92"
                rx="10"
                fill={selectedStage === 'outbox' ? '#152419' : '#121212'}
                stroke={selectedStage === 'outbox' ? '#4ADE80' : '#262626'}
                strokeWidth="1.5"
              />
              <text x="224" y="64" fill="#4ADE80" fontSize="9.5" fontFamily="monospace" fontWeight="600">
                02 · POSTGRESQL
              </text>
              <text x="224" y="84" fill="#FFFFFF" fontSize="13" fontWeight="600">
                Atomic Outbox
              </text>
              <text x="224" y="102" fill="#A1A1AA" fontSize="10.5" fontFamily="monospace">
                24h Unique Index
              </text>
              <text x="224" y="120" fill="#71717A" fontSize="10">
                202 Accepted &lt; 25ms
              </text>
            </g>

            {/* Node 3: Tenant Router + RabbitMQ */}
            <g
              className="cursor-pointer"
              onClick={() => setSelectedStage('router')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && setSelectedStage('router')}
            >
              <rect
                x="404"
                y="42"
                width="150"
                height="92"
                rx="10"
                fill={selectedStage === 'router' ? '#152419' : '#121212'}
                stroke={selectedStage === 'router' ? '#4ADE80' : '#262626'}
                strokeWidth="1.5"
              />
              <text x="418" y="64" fill="#4ADE80" fontSize="9.5" fontFamily="monospace" fontWeight="600">
                03 · RABBITMQ
              </text>
              <text x="418" y="84" fill="#FFFFFF" fontSize="13" fontWeight="600">
                Tenant Router
              </text>
              <text x="418" y="102" fill="#A1A1AA" fontSize="10.5" fontFamily="monospace">
                Fair Semaphores
              </text>
              <text x="418" y="120" fill="#71717A" fontSize="10">
                TTL + DLX Delay Tiers
              </text>
            </g>

            {/* Node 4A: Signed Delivery */}
            <g
              className="cursor-pointer"
              onClick={() => setSelectedStage('deliver')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && setSelectedStage('deliver')}
            >
              <rect
                x="600"
                y="20"
                width="144"
                height="68"
                rx="10"
                fill={selectedStage === 'deliver' ? '#152419' : '#121212'}
                stroke={selectedStage === 'deliver' ? '#4ADE80' : '#262626'}
                strokeWidth="1.5"
              />
              <text x="614" y="40" fill="#4ADE80" fontSize="9.5" fontFamily="monospace" fontWeight="600">
                04 · DELIVERED
              </text>
              <text x="614" y="58" fill="#FFFFFF" fontSize="12.5" fontWeight="600">
                Customer Hook
              </text>
              <text x="614" y="75" fill="#A1A1AA" fontSize="10" fontFamily="monospace">
                HMAC + DNS Pinning
              </text>
            </g>

            {/* Node 4B: Backoff & DLQ */}
            <g
              className="cursor-pointer"
              onClick={() => setSelectedStage('deliver')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && setSelectedStage('deliver')}
            >
              <rect
                x="600"
                y="102"
                width="144"
                height="70"
                rx="10"
                fill={selectedStage === 'deliver' ? '#1C160C' : '#121212'}
                stroke={selectedStage === 'deliver' ? '#F59E0B' : '#262626'}
                strokeWidth="1.5"
              />
              <text x="614" y="122" fill="#FBBF24" fontSize="9.5" fontFamily="monospace" fontWeight="600">
                RETRY / DLQ
              </text>
              <text x="614" y="140" fill="#FFFFFF" fontSize="12.5" fontWeight="600">
                Forensic Quarantine
              </text>
              <text x="614" y="157" fill="#A1A1AA" fontSize="10" fontFamily="monospace">
                1-Click Atomic Replay
              </text>
            </g>
          </svg>
        </div>

        {/* Active Stage Inspector Box */}
        <div className="rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-heading font-medium text-[var(--t-heading)]">{active.title}</span>
              <span className="font-mono text-[11px] text-[var(--t-green)]">{active.subtitle}</span>
            </div>
            <p className="text-xs text-[var(--t-muted)] leading-relaxed">
              <strong className="text-[var(--t-text)] font-medium">{active.helpTitle}:</strong>{' '}
              {active.helpText}
            </p>
          </div>
          <span className="self-start sm:self-center shrink-0 rounded-md border border-[var(--t-active-border)] bg-[var(--t-active-bg)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--t-green)]">
            {active.metric}
          </span>
        </div>
      </div>

      {/* 4-Card "How Zyvan Helps" Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {BENEFITS.map((b) => {
          const Icon = b.icon;
          return (
            <div
              key={b.title}
              className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4 flex items-start gap-3"
            >
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--t-active-bg)] border border-[var(--t-active-border)] text-[var(--t-green)]">
                <Icon className="w-3.5 h-3.5" />
              </div>
              <div>
                <h3 className="font-heading text-[13px] font-medium text-[var(--t-heading)] mb-1">
                  {b.title}
                </h3>
                <p className="text-xs text-[var(--t-muted)] leading-relaxed">{b.body}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
