'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, X, Copy, Check, ArrowRight, FileText } from 'lucide-react';
import type { SearchDocItem } from '@/lib/types';
import { DOCS_BASE_PATH, SITE_CONFIG } from '@/lib/constants';
import { useDocsAuth } from '@/lib/docs-auth-context';

interface AskAiModalProps {
  isOpen: boolean;
  onClose: () => void;
  searchIndex: SearchDocItem[];
}

const STARTER_PROMPTS = [
  'How do I verify X-Zyvan-Signature in Next.js App Router?',
  'How does tenant concurrency and rate limiting work?',
  'How do I replay failed deliveries from Dead-Letter Queue?',
  'How do I forward sandbox webhooks to localhost using Zyvan CLI?',
];

export function AskAiModal({ isOpen, onClose, searchIndex }: AskAiModalProps) {
  const router = useRouter();
  const { activeProject } = useDocsAuth();
  const [question, setQuestion] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const matchingDocs = useMemo(() => {
    const terms = question
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2);

    const pageEntries = searchIndex.filter((i) => !i.heading);
    if (terms.length === 0) return pageEntries.slice(0, 4);

    return pageEntries
      .map((item) => {
        const hay = `${item.title} ${item.description} ${item.category}`.toLowerCase();
        const score = terms.reduce((acc, term) => acc + (hay.includes(term) ? 1 : 0), 0);
        return { item, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((x) => x.item);
  }, [question, searchIndex]);

  const copyPrompt = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const assembledPrompt = `Use Zyvan's live documentation and OpenAPI schema to answer and write production code:
- Docs Index: ${SITE_CONFIG.url}/llms.txt
- Full Corpus: ${SITE_CONFIG.url}/llms-full.txt
- OpenAPI 3.1: ${SITE_CONFIG.apiUrl}/openapi.json
${activeProject ? `- Connected Project ID: ${activeProject.id} (${activeProject.name})` : ''}
${matchingDocs.length > 0 ? `- Relevant Docs: ${matchingDocs.map((d) => `${SITE_CONFIG.url}/${d.slug}`).join(', ')}` : ''}

Question: ${question || 'Help me integrate Zyvan webhooks safely with @zyvan/sdk.'}`;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          role="dialog"
          aria-modal="true"
          aria-label="Ask AI & Agent Context"
          className="fixed inset-0 z-50 flex items-start justify-center pt-14 sm:pt-20 p-4 bg-black/75 backdrop-blur-sm font-sans"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-xl border border-[var(--t-border)] bg-[var(--t-bg)] shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--t-border)] bg-[var(--t-surface)] px-4 py-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--t-green)]" />
                <span className="text-sm font-semibold text-[var(--t-heading)]">
                  Ask AI &amp; Agent Setup
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Ask AI"
                className="p-1 text-[var(--t-muted)] hover:text-[var(--t-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--t-muted)] mb-1.5">
                  Describe what you are building — find exact pages or copy an AI prompt for Cursor / Claude
                </label>
                <textarea
                  rows={2}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g. How do I verify X-Zyvan-Signature and replay DLQ events?"
                  className="w-full rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)] p-3 text-sm text-[var(--t-text)] placeholder-[var(--t-muted-dim)] focus:border-[var(--t-green)] focus:outline-none"
                />
              </div>

              {/* Starter chips */}
              <div className="flex flex-wrap gap-1.5">
                {STARTER_PROMPTS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setQuestion(sample)}
                    className="rounded-md border border-[var(--t-border)] bg-[var(--t-surface)] px-2.5 py-1 text-[11px] text-[var(--t-muted)] hover:text-[var(--t-text)] hover:border-[var(--t-active-border)] transition-colors cursor-pointer text-left"
                  >
                    {sample}
                  </button>
                ))}
              </div>

              {/* Matched Docs */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--t-muted-dim)]">
                  Recommended Documentation Pages
                </div>
                <div className="space-y-1">
                  {matchingDocs.map((doc) => (
                    <button
                      key={doc.slug}
                      type="button"
                      onClick={() => {
                        onClose();
                        router.push(`/${doc.slug}`);
                      }}
                      className="flex w-full items-center justify-between rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)] px-3 py-2 text-left text-xs hover:border-[var(--t-active-border)] transition-colors cursor-pointer group"
                    >
                      <div className="min-w-0 pr-3">
                        <div className="font-semibold text-[var(--t-heading)] group-hover:text-[var(--t-green)] truncate">
                          {doc.title}
                        </div>
                        <div className="text-[11px] text-[var(--t-muted)] truncate">
                          {doc.description}
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--t-muted)] group-hover:text-[var(--t-green)] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Actions Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--t-border)] pt-3">
                <div className="flex items-center gap-2">
                  <a
                    href={`${DOCS_BASE_PATH}/llms.txt`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--t-muted)] hover:text-[var(--t-green)] transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>llms.txt</span>
                  </a>
                  <a
                    href={`${DOCS_BASE_PATH}/llms-full.txt`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--t-muted)] hover:text-[var(--t-green)] transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>llms-full.txt</span>
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() => copyPrompt('prompt', assembledPrompt)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#22C55E] px-3 py-1.5 text-xs font-semibold text-black hover:bg-[#16A34A] transition-colors cursor-pointer"
                >
                  {copiedKey === 'prompt' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied Context Prompt</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Prompt for Cursor / Claude</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
