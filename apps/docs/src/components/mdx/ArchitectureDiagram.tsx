'use client';

import React from 'react';
import { motion } from 'motion/react';

function FlowPulse({ delay = 0 }: { delay?: number }) {
  return (
    <div className="relative w-full flex items-center">
      <div className="flex-1 h-[1px] bg-[var(--t-border)] relative overflow-hidden">
        <motion.div
          className="absolute top-0 bottom-0 w-6 bg-gradient-to-r from-transparent via-[#4ADE80] to-transparent"
          animate={{ x: ['-100%', '400%'] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'linear', delay }}
        />
      </div>
      <span className="text-[var(--t-green)] text-xs ml-0.5">▶</span>
    </div>
  );
}

export function ArchitectureDiagram() {
  return (
    <div className="my-8 rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-6 font-sans overflow-x-auto shadow-sm">
      <div className="flex items-center justify-between mb-5 border-b border-[var(--t-border)] pb-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[var(--t-green)] motion-safe:animate-pulse" />
          <span className="text-xs font-semibold text-[var(--t-heading)] uppercase tracking-wider font-mono">
            Zyvan Reliable Ingestion &amp; Delivery Pipeline
          </span>
        </div>
        <span className="text-[11px] text-[var(--t-muted-dim)] font-mono">
          At-Least-Once Delivery Architecture
        </span>
      </div>

      <div className="min-w-[560px] py-2">
        <div className="grid grid-cols-5 gap-3 items-center text-center text-xs">
          <motion.div
            whileHover={{ y: -2 }}
            className="rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] p-3 flex flex-col items-center"
          >
            <span className="font-mono text-[var(--t-green)] text-[10px] font-bold uppercase mb-1">
              Source
            </span>
            <span className="font-mono font-semibold text-[var(--t-heading)]">POST /v1/events</span>
            <span className="text-[11px] text-[var(--t-muted)] mt-1">Idempotency-Key</span>
          </motion.div>

          <div className="flex flex-col items-center">
            <span className="font-mono text-[10px] text-[var(--t-muted)] mb-1">Atomic Commit</span>
            <FlowPulse delay={0} />
          </div>

          <motion.div
            whileHover={{ y: -2 }}
            className="rounded-lg border border-[var(--t-active-border)] bg-[var(--t-bg)] p-3 flex flex-col items-center shadow-[0_0_16px_rgba(34,197,94,0.1)]"
          >
            <span className="font-mono text-[var(--t-green)] text-[10px] font-bold uppercase mb-1">
              PostgreSQL
            </span>
            <span className="font-semibold text-[var(--t-heading)]">Transactional Outbox</span>
            <span className="text-[11px] text-[var(--t-green)] mt-1 font-mono">
              Confirmed Publisher
            </span>
          </motion.div>

          <div className="flex flex-col items-center">
            <span className="font-mono text-[10px] text-[var(--t-muted)] mb-1">AMQP Confirms</span>
            <FlowPulse delay={0.6} />
          </div>

          <motion.div
            whileHover={{ y: -2 }}
            className="rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] p-3 flex flex-col items-center"
          >
            <span className="font-mono text-blue-400 text-[10px] font-bold uppercase mb-1">
              RabbitMQ
            </span>
            <span className="font-semibold text-[var(--t-heading)]">Tiered Queues</span>
            <span className="font-mono text-[11px] text-[var(--t-muted)] mt-1">DLX Delay Tiers</span>
          </motion.div>
        </div>

        <div className="flex justify-center my-3">
          <div className="relative h-7 w-[1px] bg-[var(--t-border)] overflow-hidden">
            <motion.div
              className="absolute left-0 right-0 h-3 bg-gradient-to-b from-transparent via-[#4ADE80] to-transparent"
              animate={{ y: ['-100%', '300%'] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 text-center text-xs">
          <motion.div
            whileHover={{ y: -2 }}
            className="rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] p-3.5 flex flex-col items-center"
          >
            <span className="font-mono text-[var(--t-green)] text-[10px] font-bold uppercase mb-1">
              Worker Fleet
            </span>
            <span className="font-semibold text-[var(--t-heading)]">SSRF-Safe Dispatch</span>
            <span className="text-[11px] text-[var(--t-muted)] mt-1">
              DNS Pinning &amp; HMAC-SHA256
            </span>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            className="rounded-lg border border-amber-500/35 bg-[var(--t-bg)] p-3.5 flex flex-col items-center"
          >
            <span className="font-mono text-amber-400 text-[10px] font-bold uppercase mb-1">
              Backoff
            </span>
            <span className="font-semibold text-[var(--t-heading)]">Full Jitter Retries</span>
            <span className="text-[11px] text-[var(--t-muted)] mt-1">
              Tenant Rate &amp; Concurrency Caps
            </span>
          </motion.div>

          <motion.div
            whileHover={{ y: -2 }}
            className="rounded-lg border border-red-500/35 bg-[var(--t-bg)] p-3.5 flex flex-col items-center"
          >
            <span className="font-mono text-red-400 text-[10px] font-bold uppercase mb-1">
              Recovery
            </span>
            <span className="font-semibold text-[var(--t-heading)]">Dead-Letter Queue</span>
            <span className="text-[11px] text-[var(--t-muted)] mt-1">
              Atomic Replay &amp; Audit Trace
            </span>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
