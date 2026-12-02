'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  Copy,
  ChevronDown,
  Sparkles,
  FileText,
  ExternalLink,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';
import { DOCS_BASE_PATH, DOCS_LINKS, SITE_CONFIG } from '@/lib/constants';
import { useDocsAuth } from '@/lib/docs-auth-context';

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
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { activeProject } = useDocsAuth();

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  const markdownDocument = `# ${title}\n\n${description ? `> ${description}\n\n` : ''}${rawMarkdown.trim()}\n`;

  const aiPrompt = `Integrate Zyvan (Webhook-as-a-Service) using this reference page.
${activeProject ? `Active Project ID: ${activeProject.id} (${activeProject.name})` : ''}
Page URL: ${SITE_CONFIG.url}/${slug}
Docs Corpus: ${SITE_CONFIG.url}/llms-full.txt
OpenAPI 3.1 Schema: ${SITE_CONFIG.apiUrl}/openapi.json

Contracts:
- Machine API keys use \`zyvan_live_...\` or \`zyvan_test_...\`.
- Event ingestion endpoint: \`POST /v1/events\` with \`{ type, idempotency_key, tenant_id?, data, headers? }\`.
- Webhook signature check: \`webhooks.constructEvent({ payload, headers, secret, toleranceSec: 300 })\` from \`@zyvan/sdk\`.

---
${markdownDocument}`;

  const handleCopy = async (mode: 'md' | 'ai') => {
    try {
      await navigator.clipboard.writeText(mode === 'md' ? markdownDocument : aiPrompt);
      setCopiedMode(mode);
      setMenuOpen(false);
      setTimeout(() => setCopiedMode(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const githubUrl = slug
    ? `${DOCS_LINKS.github}/blob/main/apps/docs/content/${slug}.mdx`
    : `${DOCS_LINKS.github}/tree/main/apps/docs`;

  return (
    <div className="relative flex items-center gap-1.5 shrink-0 font-sans" ref={menuRef}>
      {/* Copy Markdown */}
      <button
        type="button"
        onClick={() => handleCopy('md')}
        className="inline-flex items-center gap-1.5 h-8 rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)] px-3 text-xs font-medium text-[var(--t-text)] hover:bg-[var(--t-elevated)] transition-colors cursor-pointer"
      >
        <AnimatePresence mode="wait" initial={false}>
          {copiedMode === 'md' ? (
            <motion.span
              key="copied-md"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="inline-flex items-center gap-1.5 text-[var(--t-green)]"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Copied</span>
            </motion.span>
          ) : copiedMode === 'ai' ? (
            <motion.span
              key="copied-ai"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="inline-flex items-center gap-1.5 text-[var(--t-green)]"
            >
              <Check className="w-3.5 h-3.5" />
              <span>AI Prompt Copied</span>
            </motion.span>
          ) : (
            <motion.span
              key="copy-md"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5 text-[var(--t-muted)]" />
              <span>Copy Markdown</span>
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      {/* Open v Dropdown */}
      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        className="inline-flex items-center gap-1.5 h-8 rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)] px-2.5 text-xs font-medium text-[var(--t-text)] hover:bg-[var(--t-elevated)] transition-colors cursor-pointer"
      >
        <span>Open</span>
        <ChevronDown className={`w-3.5 h-3.5 text-[var(--t-muted)] transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            role="menu"
            className="absolute right-0 top-10 z-50 w-56 rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-1.5 shadow-2xl text-xs"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => handleCopy('ai')}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[var(--t-text)] hover:bg-[var(--t-elevated)] transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[var(--t-green)]" />
              <span>Copy AI prompt</span>
            </button>

            <a
              href={`${DOCS_BASE_PATH}/llms.txt`}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[var(--t-text)] hover:bg-[var(--t-elevated)] transition-colors"
            >
              <span className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-[var(--t-muted)]" />
                <span>Open llms.txt</span>
              </span>
              <ExternalLink className="w-3 h-3 text-[var(--t-muted-dim)]" />
            </a>

            <a
              href={`${DOCS_BASE_PATH}/llms-full.txt`}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[var(--t-text)] hover:bg-[var(--t-elevated)] transition-colors"
            >
              <span className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-[var(--t-muted)]" />
                <span>Open llms-full.txt</span>
              </span>
              <ExternalLink className="w-3 h-3 text-[var(--t-muted-dim)]" />
            </a>

            <a
              href={`${SITE_CONFIG.apiUrl}/openapi.json`}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[var(--t-text)] hover:bg-[var(--t-elevated)] transition-colors"
            >
              <span className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-[var(--t-muted)]" />
                <span>OpenAPI 3.1 JSON</span>
              </span>
              <ExternalLink className="w-3 h-3 text-[var(--t-muted-dim)]" />
            </a>

            <div className="my-1 border-t border-[var(--t-border)]" />

            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[var(--t-muted)] hover:text-[var(--t-text)] hover:bg-[var(--t-elevated)] transition-colors"
            >
              <span>View on GitHub</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </motion.div>
        )}
      </AnimatePresence>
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
    <div className="mt-10 rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] px-4 py-3 flex flex-wrap items-center justify-between gap-3 font-sans">
      <span className="text-xs font-medium text-[var(--t-text)]">
        Was this page helpful?
      </span>

      <AnimatePresence mode="wait" initial={false}>
        {vote ? (
          <motion.div
            key="thanks"
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 text-xs text-[var(--t-green)] font-medium"
          >
            <Check className="w-3.5 h-3.5" />
            <span>
              {vote === 'up' ? 'Glad this helped!' : 'Thanks for the feedback.'}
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] px-3 py-1.5 text-xs text-[var(--t-muted)] hover:border-[var(--t-active-border)] hover:text-[var(--t-green)] transition-colors cursor-pointer"
            >
              <ThumbsUp className="w-3.5 h-3.5" />
              <span>Yes</span>
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => submitVote('down')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] px-3 py-1.5 text-xs text-[var(--t-muted)] hover:text-[var(--t-text)] transition-colors cursor-pointer"
            >
              <ThumbsDown className="w-3.5 h-3.5" />
              <span>No</span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
