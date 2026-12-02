'use client';

import React, { useId, useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import clsx from 'clsx';
import { renderHighlightedCode } from '@/lib/syntax-highlight';

export interface CodeTabItem {
  label: string;
  language?: string;
  filename?: string;
  code: string;
}

export interface CodeGroupProps {
  tabs?: CodeTabItem[];
  children?: React.ReactNode;
}

function CopySnippetButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label="Copy code to clipboard"
      className="flex h-7 items-center gap-1 rounded-md border border-[#1F1F1F] bg-[#121212] px-2 text-xs text-zinc-400 hover:text-zinc-100 hover:border-[#4ADE80]/40 transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E] cursor-pointer"
    >
      <AnimatePresence mode="wait" initial={false}>
        {copied ? (
          <motion.span
            key="copied"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.14 }}
            className="flex items-center gap-1 text-[#22C55E]"
          >
            <Check className="w-3.5 h-3.5" />
            <span className="text-[11px] font-sans font-medium">Copied</span>
          </motion.span>
        ) : (
          <motion.span
            key="copy"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.14 }}
            className="flex items-center gap-1"
          >
            <Copy className="w-3.5 h-3.5" />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

export function CodeBlock({
  code,
  language = 'bash',
  filename,
}: {
  code: string;
  language?: string;
  filename?: string;
}) {
  const cleanCode = code.trim();
  const displayLang = language.replace(/^language-/, '');

  return (
    <div className="relative my-5 rounded-xl border border-[var(--t-code-border)] bg-[var(--t-code-bg)] font-mono text-[13px] overflow-hidden shadow-sm group">
      <div className="flex items-center justify-between border-b border-[#1F1F1F] bg-[#121212] px-4 py-2 text-xs text-zinc-400">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal className="w-3.5 h-3.5 text-[#22C55E]/80 shrink-0" />
          <span className="text-zinc-300 font-medium truncate">
            {filename || displayLang}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {filename && (
            <span className="text-[10px] text-zinc-500 uppercase tracking-wider">
              {displayLang}
            </span>
          )}
          <CopySnippetButton text={cleanCode} />
        </div>
      </div>

      <pre className="overflow-x-auto p-4 text-zinc-300 leading-relaxed scrollbar-thin selection:bg-[#22C55E]/25">
        <code>{renderHighlightedCode(cleanCode, displayLang)}</code>
      </pre>
    </div>
  );
}

export function CodeGroup({ tabs = [] }: CodeGroupProps) {
  const [activeTab, setActiveTab] = useState(0);
  const tabGroupId = useId();

  if (!tabs || tabs.length === 0) return null;

  const currentTab = tabs[activeTab] || tabs[0];
  const cleanCode = currentTab.code.trim();
  const displayLang = (currentTab.language || 'bash').replace(/^language-/, '');

  return (
    <div className="relative my-6 rounded-xl border border-[var(--t-code-border)] bg-[var(--t-code-bg)] font-mono text-[13px] overflow-hidden shadow-sm group">
      {/* Tab Header Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-[#1F1F1F] bg-[#121212] px-2.5 py-1.5 overflow-x-auto">
        <div className="flex items-center gap-1">
          {tabs.map((tab, idx) => {
            const isActive = idx === activeTab;
            return (
              <button
                key={`${tab.label}-${idx}`}
                type="button"
                onClick={() => setActiveTab(idx)}
                className={clsx(
                  'relative rounded-md px-3 py-1 text-xs font-sans font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E] cursor-pointer',
                  isActive ? 'text-white font-semibold' : 'text-zinc-500 hover:text-zinc-300'
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId={`activeCodeTab-${tabGroupId}`}
                    className="absolute inset-0 rounded-md bg-[#152419] border border-[#4ADE80]/30"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {currentTab.filename && (
            <span className="hidden sm:inline text-[11px] text-zinc-500">
              {currentTab.filename}
            </span>
          )}
          <CopySnippetButton text={cleanCode} />
        </div>
      </div>

      {/* Syntax Highlighted Code Area */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.pre
          key={`${activeTab}-${currentTab.label}`}
          initial={{ opacity: 0, y: 2 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -2 }}
          transition={{ duration: 0.14 }}
          className="overflow-x-auto p-4 text-zinc-300 leading-relaxed scrollbar-thin selection:bg-[#22C55E]/25"
        >
          <code>{renderHighlightedCode(cleanCode, displayLang)}</code>
        </motion.pre>
      </AnimatePresence>
    </div>
  );
}

// Backward-compatible alias
export const CodeTabs = CodeGroup;
