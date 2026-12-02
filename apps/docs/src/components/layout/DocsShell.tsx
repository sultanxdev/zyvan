'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { DocsHeader } from './DocsHeader';
import { DocsSidebar } from './DocsSidebar';
import { DocsSearch } from './DocsSearch';
import { DocsFooter } from './DocsFooter';
import type { NavGroup, SearchDocItem } from '@/lib/types';
import { DOCS_BASE_PATH } from '@/lib/constants';

interface DocsShellProps {
  groups: NavGroup[];
  searchIndex: SearchDocItem[];
  children: React.ReactNode;
}

export function DocsShell({ groups, searchIndex, children }: DocsShellProps) {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  // Global keyboard shortcuts: Cmd/Ctrl + K or '/' opens Command Palette
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
        return;
      }

      if (e.key === '/' && !isSearchOpen) {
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
  }, [isSearchOpen]);

  return (
    <div className="min-h-screen flex flex-col bg-[#050606] text-[#F4F4F5] font-sans">
      {/* Top Header */}
      <DocsHeader
        onOpenSearch={() => setIsSearchOpen(true)}
        onToggleMobileNav={() => setIsMobileNavOpen((prev) => !prev)}
        isMobileNavOpen={isMobileNavOpen}
      />

      {/* Main Container */}
      <div className="flex-1 w-full max-w-[1480px] mx-auto flex">
        {/* Left Desktop Sidebar */}
        <div className="hidden lg:block w-68 shrink-0 border-r border-[#1B241F] bg-[#050606]">
          <div className="sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto">
            <DocsSidebar groups={groups} />
          </div>
        </div>

        {/* Center Content Reading Column */}
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div className="flex-1">{children}</div>
          <DocsFooter />
        </div>
      </div>

      {/* Mobile Slide-Out Drawer with Motion */}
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
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
              onClick={() => setIsMobileNavOpen(false)}
            />

            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              className="relative w-76 max-w-[85vw] h-full bg-[#0B0D0C] border-r border-[#1B241F] shadow-2xl flex flex-col z-10"
            >
              <div className="p-4 border-b border-[#1B241F] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <img
                    src={`${DOCS_BASE_PATH}/logo.png`}
                    alt="Zyvan logo"
                    className="h-6 w-6 rounded-md object-cover border border-[#22C55E]/30"
                  />
                  <span className="font-bold text-sm text-zinc-100">zyvan docs</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileNavOpen(false)}
                  className="text-zinc-400 hover:text-white p-1"
                  aria-label="Close menu"
                >
                  ✕
                </button>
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

      {/* Global Command Palette Search Modal */}
      <DocsSearch
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        searchIndex={searchIndex}
      />
    </div>
  );
}
