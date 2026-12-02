'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
import { Search, ExternalLink, Menu, X, Sparkles, Check } from 'lucide-react';
import { DOCS_BASE_PATH, DOCS_LINKS } from '@/lib/constants';
import { DOC_SECTIONS, detectSectionFromPathname } from '@/lib/navigation';

function GithubIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

interface DocsHeaderProps {
  onOpenSearch: () => void;
  onToggleMobileNav: () => void;
  isMobileNavOpen: boolean;
}

export function DocsHeader({
  onOpenSearch,
  onToggleMobileNav,
  isMobileNavOpen,
}: DocsHeaderProps) {
  const pathname = usePathname() || '/';
  const activeSection = detectSectionFromPathname(pathname);
  const [copiedLlms, setCopiedLlms] = useState(false);

  const copyLlmsUrl = async () => {
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      await navigator.clipboard.writeText(`${origin}${DOCS_BASE_PATH}/llms-full.txt`);
      setCopiedLlms(true);
      setTimeout(() => setCopiedLlms(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted browsers
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#1B241F] bg-[#050606]/85 backdrop-blur-xl font-sans">
      <div className="mx-auto flex h-14 max-w-[1480px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile drawer button + Brand */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleMobileNav}
            aria-label="Toggle navigation menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1B241F] bg-[#0B0D0C] text-zinc-400 hover:text-white lg:hidden focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E]"
          >
            {isMobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="relative flex h-7 w-7 items-center justify-center rounded-md border border-[#22C55E]/40 bg-[#0B0D0C] text-[#22C55E] font-mono font-bold text-sm shadow-[0_0_12px_rgba(34,197,94,0.18)] group-hover:border-[#22C55E] transition-colors">
              Z
              <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-[#22C55E] motion-safe:animate-pulse" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-bold text-sm text-white tracking-tight lowercase">
                zyvan
              </span>
              <span className="font-mono text-[#22C55E] text-xs font-semibold">
                docs
              </span>
              <span className="hidden sm:inline-flex font-mono rounded bg-[#101412] border border-[#1B241F] px-1.5 py-0.5 text-[10px] text-zinc-400 ml-1">
                v1.0
              </span>
            </div>
          </Link>
        </div>

        {/* Center: Trigger.dev-style Section Switcher Tabs */}
        <nav
          aria-label="Documentation sections"
          className="hidden md:flex items-center gap-1 rounded-lg border border-[#1B241F]/80 bg-[#0B0D0C]/70 p-1"
        >
          {DOC_SECTIONS.map((section) => {
            const isActive = pathname !== '/' && activeSection === section.key;
            return (
              <Link
                key={section.key}
                href={section.href}
                className={`relative px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  isActive
                    ? 'text-white font-semibold'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="headerSectionPill"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-0 rounded-md bg-[#111513] border border-[#22C55E]/35 shadow-[0_0_12px_rgba(34,197,94,0.1)]"
                  />
                )}
                <span className="relative z-10">{section.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right: Search (⌘K), llms.txt Quick Copy, GitHub, Console */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search documentation (Press Cmd+K)"
            className="flex items-center gap-2.5 rounded-lg border border-[#1B241F] bg-[#0B0D0C] px-2.5 py-1.5 text-xs text-zinc-400 hover:border-[#22C55E]/40 hover:text-zinc-200 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E] cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-zinc-500" />
            <span className="hidden lg:inline">Search docs...</span>
            <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded border border-[#1B241F] bg-[#111513] px-1.5 py-0.5 text-[10px] font-mono text-zinc-400">
              <span>⌘</span>K
            </kbd>
          </button>

          <button
            type="button"
            onClick={copyLlmsUrl}
            title="Copy llms-full.txt URL for Cursor / Claude / AI tools"
            className="hidden xl:inline-flex items-center gap-1.5 rounded-lg border border-[#1B241F] bg-[#0B0D0C] px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:border-[#22C55E]/40 hover:text-[#22C55E] transition-colors cursor-pointer"
          >
            {copiedLlms ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                <span className="text-[#22C55E] font-mono text-[11px]">llms-full.txt copied</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-[#22C55E]" />
                <span className="font-mono text-[11px]">llms.txt</span>
              </>
            )}
          </button>

          <a
            href={DOCS_LINKS.github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Zyvan GitHub repository"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1B241F] bg-[#0B0D0C] text-zinc-400 hover:text-zinc-100 hover:border-[#22C55E]/30 transition-colors"
          >
            <GithubIcon className="w-4 h-4" />
          </a>

          <a
            href={DOCS_LINKS.dashboard}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#22C55E]/30 bg-[#22C55E]/10 px-3 py-1.5 text-xs font-semibold text-[#22C55E] hover:bg-[#22C55E] hover:text-black transition-all"
          >
            <span>Console</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </header>
  );
}
