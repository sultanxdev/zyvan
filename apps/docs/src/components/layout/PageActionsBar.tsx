'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Copy, Sparkles, ThumbsUp, ThumbsDown, FileText } from 'lucide-react';
import { DOCS_BASE_PATH, SITE_CONFIG } from '@/lib/constants';

interface PageActionsBarProps {
  title: string;
  description?: string;
  slug: string;
  rawMarkdown: string;
}

export function PageActionsBar({
  title,
  description,
  slug,
  rawMarkdown,
}: PageActionsBarProps) {
  const [copiedMode, setCopiedMode] = useState<'md' | 'ai' | null>(null);

  const markdownDocument = `# ${title}\n\n${description ? `> ${description}\n\n` : ''}${rawMarkdown.trim()}\n`;

  const aiPrompt = `You are helping me integrate Zyvan (Webhook-as-a-Service).
Reference documentation page: ${SITE_CONFIG.url}/${slug}
Full docs corpus for AI tools: ${SITE_CONFIG.url}/llms-full.txt
OpenAPI 3.1 schema: ${SITE_CONFIG.apiUrl}/openapi.json

Follow exact API & @zyvan/sdk contracts below (never use legacy prefixes or non-existent methods):
- API Keys start with \`zyvan_live_\` or \`zyvan_test_\`
- Ingestion endpoint: \`POST /v1/events\` (payload field: \`data\`, SDK \`payload\` maps automatically)
- Signature verification: \`webhooks.constructEvent({ payload, headers, secret, toleranceSec: 300 })\`

--- Page Content ---
${markdownDocument}`;

  const handleCopy = async (mode: 'md' | 'ai') => {
    try {
      await navigator.clipboard.writeText(mode === 'md' ? markdownDocument : aiPrompt);
      setCopiedMode(mode);
      setTimeout(() => setCopiedMode(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 pt-3">
      <button
        type="button"
        onClick={() => handleCopy('md')}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#1B241F] bg-[#0B0D0C] px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:border-[#22C55E]/40 hover:text-white transition-colors cursor-pointer"
      >
        <AnimatePresence mode="wait" initial={false}>
          {copiedMode === 'md' ? (
            <motion.span
              key="copied-md"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              className="inline-flex items-center gap-1.5 text-[#22C55E]"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Copied Markdown</span>
            </motion.span>
          ) : (
            <motion.span
              key="copy-md"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              className="inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5 text-zinc-400" />
              <span>Copy page</span>
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      <button
        type="button"
        onClick={() => handleCopy('ai')}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#22C55E]/30 bg-[#22C55E]/10 px-2.5 py-1.5 text-xs font-medium text-[#22C55E] hover:bg-[#22C55E]/20 transition-colors cursor-pointer"
      >
        <AnimatePresence mode="wait" initial={false}>
          {copiedMode === 'ai' ? (
            <motion.span
              key="copied-ai"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              className="inline-flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Prompt copied for Cursor / Claude</span>
            </motion.span>
          ) : (
            <motion.span
              key="copy-ai"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              className="inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Copy AI prompt</span>
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      <a
        href={`${DOCS_BASE_PATH}/llms-full.txt`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#1B241F] bg-[#0B0D0C] px-2.5 py-1.5 text-xs font-mono text-zinc-400 hover:border-[#22C55E]/40 hover:text-[#22C55E] transition-colors"
      >
        <FileText className="w-3.5 h-3.5" />
        <span>llms-full.txt</span>
      </a>
    </div>
  );
}

export function PageFeedback({ slug }: { slug: string }) {
  const [vote, setVote] = useState<'up' | 'down' | null>(null);
  const storageKey = `zyvan_docs_feedback_${slug}`;

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(storageKey);
      if (saved === 'up' || saved === 'down') {
        setVote(saved);
      }
    } catch {
      // Ignore storage access errors
    }
  }, [storageKey]);

  const submitVote = (choice: 'up' | 'down') => {
    setVote(choice);
    try {
      window.sessionStorage.setItem(storageKey, choice);
    } catch {
      // Ignore storage access errors
    }
  };

  return (
    <div className="mt-10 rounded-xl border border-[#1B241F] bg-[#080A09] px-4 py-3 flex flex-wrap items-center justify-between gap-3 font-sans">
      <span className="text-xs font-medium text-zinc-300">
        Was this page helpful for your integration?
      </span>

      <AnimatePresence mode="wait" initial={false}>
        {vote ? (
          <motion.div
            key="thanks"
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 text-xs text-[#22C55E] font-medium"
          >
            <Check className="w-3.5 h-3.5" />
            <span>
              {vote === 'up'
                ? 'Glad this helped — feedback recorded.'
                : 'Thanks! Open a GitHub issue or update this page anytime.'}
            </span>
          </motion.div>
        ) : (
          <motion.div
            key="buttons"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-2"
          >
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => submitVote('up')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1B241F] bg-[#0B0D0C] px-3 py-1.5 text-xs text-zinc-300 hover:border-[#22C55E]/40 hover:text-[#22C55E] transition-colors cursor-pointer"
            >
              <ThumbsUp className="w-3.5 h-3.5" />
              <span>Yes</span>
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => submitVote('down')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1B241F] bg-[#0B0D0C] px-3 py-1.5 text-xs text-zinc-300 hover:border-amber-500/40 hover:text-amber-400 transition-colors cursor-pointer"
            >
              <ThumbsDown className="w-3.5 h-3.5" />
              <span>Needs work</span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
