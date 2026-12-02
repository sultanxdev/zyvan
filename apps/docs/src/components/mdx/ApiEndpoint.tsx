'use client';

import React, { useState } from 'react';
import clsx from 'clsx';
import { Check, Copy, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SITE_CONFIG } from '@/lib/constants';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface ApiEndpointProps {
  method: HttpMethod | string;
  path: string;
  auth?: string;
  description?: string;
  baseUrl?: string;
}

const METHOD_STYLES: Record<string, { bg: string; border: string; text: string }> = {
  GET: {
    bg: 'bg-emerald-950/40',
    border: 'border-emerald-500/35',
    text: 'text-emerald-400',
  },
  POST: {
    bg: 'bg-blue-950/40',
    border: 'border-blue-500/35',
    text: 'text-blue-400',
  },
  PUT: {
    bg: 'bg-amber-950/40',
    border: 'border-amber-500/35',
    text: 'text-amber-400',
  },
  PATCH: {
    bg: 'bg-orange-950/40',
    border: 'border-orange-500/35',
    text: 'text-orange-400',
  },
  DELETE: {
    bg: 'bg-red-950/40',
    border: 'border-red-500/35',
    text: 'text-red-400',
  },
};

export function ApiEndpoint({
  method,
  path,
  auth,
  description,
  baseUrl = SITE_CONFIG.apiUrl || 'https://api.zyvan.dev',
}: ApiEndpointProps) {
  const [copied, setCopied] = useState(false);
  const normMethod = method.toUpperCase();
  const style = METHOD_STYLES[normMethod] || METHOD_STYLES.GET;
  const fullUrl = `${baseUrl.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="my-6 rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <span
            className={clsx(
              'font-mono rounded-md px-2.5 py-1 text-xs font-bold uppercase tracking-wider border shrink-0',
              style.bg,
              style.border,
              style.text
            )}
          >
            {normMethod}
          </span>
          <div className="flex items-center gap-0.5 font-mono text-sm text-[var(--t-heading)] font-semibold overflow-x-auto">
            <span className="text-[var(--t-muted)] select-all">{baseUrl.replace(/\/$/, '')}</span>
            <span className="text-[var(--t-green)] select-all">{path}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={copyUrl}
          aria-label="Copy endpoint URL"
          className="flex items-center gap-1.5 rounded-md border border-[var(--t-border)] bg-[var(--t-bg)] px-2.5 py-1 text-xs text-[var(--t-muted)] hover:text-[var(--t-text)] hover:border-[var(--t-active-border)] transition-colors cursor-pointer shrink-0"
        >
          <AnimatePresence mode="wait" initial={false}>
            {copied ? (
              <motion.span
                key="copied"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                className="flex items-center gap-1 text-[#22C55E]"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Copied</span>
              </motion.span>
            ) : (
              <motion.span
                key="copy"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                className="flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy URL</span>
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>

      {auth && (
        <div className="mt-3 pt-2.5 border-t border-[#141A17] flex items-center gap-1.5 text-xs text-zinc-400 font-sans">
          <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E]" />
          <span className="text-zinc-500">Auth:</span>
          <span className="font-mono text-zinc-300">{auth}</span>
        </div>
      )}

      {description && (
        <p className="mt-2 text-xs text-zinc-400 border-t border-[#141A17] pt-2 font-sans">
          {description}
        </p>
      )}
    </div>
  );
}

// Backward-compatible alias
export const EndpointBadge = ApiEndpoint;
