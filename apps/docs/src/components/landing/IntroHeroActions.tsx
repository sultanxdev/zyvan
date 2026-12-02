'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Copy, Check, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SITE_CONFIG } from '@/lib/constants';
import { useDocsAuth } from '@/lib/docs-auth-context';

const BASE_AI_PROMPT = `Help me integrate Zyvan (Multi-Tenant Webhook Delivery Infrastructure) into this repository.

Docs & Contracts:
- Docs Index: ${SITE_CONFIG.url}/llms.txt
- Full Corpus: ${SITE_CONFIG.url}/llms-full.txt
- OpenAPI 3.1: ${SITE_CONFIG.apiUrl}/openapi.json

Canonical Implementation Rules:
1. Server API keys use zyvan_live_... or zyvan_test_... via Authorization: Bearer <key>.
2. Send events via POST /v1/events (or zyvan.events.send() in @zyvan/sdk) with an Idempotency-Key.
3. Verify incoming webhooks over the raw request body using webhooks.constructEvent({ payload, headers, secret, toleranceSec: 300 }).
4. Use zyvan.deadLetters.replay() / POST /v1/dead-letters/:id/replay for exhausted deliveries.`;

export function IntroHeroActions() {
  const [copied, setCopied] = useState(false);
  const { activeProject } = useDocsAuth();

  const handleCopyPrompt = async () => {
    const projectLine = activeProject
      ? `\nTarget Project: ${activeProject.name} (X-Project-Id: ${activeProject.id})`
      : '';
    try {
      await navigator.clipboard.writeText(`${BASE_AI_PROMPT}${projectLine}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 pt-1">
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={handleCopyPrompt}
        className="inline-flex items-center gap-2 h-9 rounded-lg bg-[#22C55E] hover:bg-[#16A34A] px-4 text-[13px] font-medium text-black transition-colors shadow-[0_0_20px_rgba(34,197,94,0.22)] cursor-pointer"
      >
        <AnimatePresence mode="wait" initial={false}>
          {copied ? (
            <motion.span
              key="copied"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="inline-flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Copied prompt</span>
            </motion.span>
          ) : (
            <motion.span
              key="copy"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy prompt</span>
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      <Link
        href="/quickstart"
        className="group inline-flex items-center gap-1.5 h-9 rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)] hover:bg-[var(--t-elevated)] hover:border-[var(--t-active-border)] px-4 text-[13px] font-medium text-[var(--t-heading)] transition-colors"
      >
        <span>Read the quickstart</span>
        <ArrowRight className="w-3.5 h-3.5 text-[var(--t-muted)] group-hover:text-[var(--t-green)] group-hover:translate-x-0.5 transition-all" />
      </Link>
    </div>
  );
}
