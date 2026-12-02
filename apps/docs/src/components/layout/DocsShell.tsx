'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { DocsHeader } from './DocsHeader';
import { DocsSidebar } from './DocsSidebar';
import { DocsSearch } from './DocsSearch';
import { DocsFooter } from './DocsFooter';
import { AskAiModal } from './AskAiModal';
import { DocsAuthProvider } from '@/lib/docs-auth-context';
import { DOC_SECTIONS } from '@/lib/navigation';
import { DOCS_BASE_PATH } from '@/lib/constants';
import type { NavGroup, SearchDocItem } from '@/lib/types';

interface DocsShellProps {
  groups: NavGroup[];
  searchIndex: SearchDocItem[];
  children: React.ReactNode;
}

export function DocsShell({ groups, searchIndex, children }: DocsShellProps) {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAskAiOpen, setIsAskAiOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem('zyvan_docs_theme');
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setTheme(savedTheme);
        document.documentElement.classList.remove('light', 'dark');
        document.documentElement.classList.add(savedTheme);
      }
    } catch {
      // Ignore storage failures
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(next);
    try {
      window.localStorage.setItem('zyvan_docs_theme', next);
    } catch {
      // Ignore storage failures
    }
  };

  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsAskAiOpen(false);
        setIsSearchOpen((prev) => !prev);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        setIsSearchOpen(false);
        setIsAskAiOpen((prev) => !prev);
        return;
      }

      if (e.key === '/' && !isSearchOpen && !isAskAiOpen) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        const isEditable =
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          (e.target as HTMLElement | null)?.isContentEditable;
        if (!isEditable) {
          e.preventDefault();
          setIsSearchOpen(true);
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [isSearchOpen, isAskAiOpen]);

  return (
    <DocsAuthProvider>
      <div className="min-h-screen flex flex-col bg-[var(--t-bg)] text-[var(--t-text)] font-sans">
        <DocsHeader
          onOpenSearch={() => setIsSearchOpen(true)}
          onOpenAskAi={() => setIsAskAiOpen(true)}
          onToggleMobileNav={() => setIsMobileNavOpen((prev) => !prev)}
          isMobileNavOpen={isMobileNavOpen}
          onToggleSidebar={() => setIsSidebarCollapsed((prev) => !prev)}
          isSidebarCollapsed={isSidebarCollapsed}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        <div className="flex-1 w-full max-w-[1440px] mx-auto flex">
          {!isSidebarCollapsed && (
            <div className="hidden lg:block w-62 shrink-0 border-r border-[var(--t-border)] bg-[var(--t-bg)]">
              <div className="sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto">
                <DocsSidebar groups={groups} />
              </div>
            </div>
          )}

          <div className="flex-1 min-w-0 flex flex-col justify-between">
            <div className="flex-1">{children}</div>
            <DocsFooter />
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {isMobileNavOpen && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              className="fixed inset-0 z-50 lg:hidden flex"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="fixed inset-0 bg-black/75 backdrop-blur-sm"
                onClick={() => setIsMobileNavOpen(false)}
              />

              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', stiffness: 360, damping: 36 }}
                className="relative w-72 max-w-[85vw] h-full bg-[var(--t-surface)] border-r border-[var(--t-border)] shadow-2xl flex flex-col z-10"
              >
                <div className="p-4 border-b border-[var(--t-border)] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <img
                      src={`${DOCS_BASE_PATH}/logo.png`}
                      alt="Zyvan logo"
                      className="h-6 w-6 rounded-md object-cover border border-[var(--t-border)]"
                    />
                    <span className="font-bold text-sm text-[var(--t-heading)]">zyvan</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsMobileNavOpen(false)}
                    className="text-[var(--t-muted)] hover:text-[var(--t-text)] p-1 cursor-pointer"
                    aria-label="Close menu"
                  >
                    ✕
                  </button>
                </div>

                <div className="px-3 pt-3 pb-2 border-b border-[var(--t-border)] flex flex-wrap gap-1.5">
                  {DOC_SECTIONS.map((s) => (
                    <Link
                      key={s.key}
                      href={s.href}
                      onClick={() => setIsMobileNavOpen(false)}
                      className="rounded-md border border-[var(--t-border)] bg-[var(--t-bg)] px-2.5 py-1 text-xs font-medium text-[var(--t-text)]"
                    >
                      {s.label}
                    </Link>
                  ))}
                </div>

                <div className="flex-1 overflow-y-auto">
                  <DocsSidebar
                    groups={groups}
                    onItemClick={() => setIsMobileNavOpen(false)}
                  />
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <DocsSearch
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          searchIndex={searchIndex}
        />

        <AskAiModal
          isOpen={isAskAiOpen}
          onClose={() => setIsAskAiOpen(false)}
          searchIndex={searchIndex}
        />
      </div>
    </DocsAuthProvider>
  );
}
