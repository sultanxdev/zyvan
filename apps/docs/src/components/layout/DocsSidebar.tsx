'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import clsx from 'clsx';
import type { NavGroup } from '@/lib/types';
import { DOC_SECTIONS, TOOL_ITEMS, detectSectionFromPathname } from '@/lib/navigation';

interface DocsSidebarProps {
  groups: NavGroup[];
  onItemClick?: () => void;
}

const METHOD_BADGES: Record<string, string> = {
  GET: 'text-emerald-400',
  POST: 'text-blue-400',
  PUT: 'text-amber-400',
  PATCH: 'text-orange-400',
  DELETE: 'text-red-400',
};

export function DocsSidebar({ groups, onItemClick }: DocsSidebarProps) {
  const pathname = usePathname() || '/';
  const activeSection = detectSectionFromPathname(pathname);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [showAllSections, setShowAllSections] = useState(false);

  const toggleGroup = (name: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

  const activeSectionMeta = DOC_SECTIONS.find((s) => s.key === activeSection);
  const visibleGroups = showAllSections
    ? groups
    : groups.filter((g) => activeSectionMeta?.groups.includes(g.name));

  return (
    <aside
      aria-label="Documentation sidebar navigation"
      className="h-full w-full flex flex-col font-sans text-[13px] select-none py-6 px-3.5"
    >
      <nav className="flex-1 overflow-y-auto space-y-5 scrollbar-thin">
        {/* Scoped Section Navigation Groups */}
        {visibleGroups.map((group) => {
          const isCollapsed = Boolean(collapsedGroups[group.name]);
          const isGettingStarted = group.name === 'Getting Started';

          return (
            <div key={group.name} className="space-y-1">
              <button
                type="button"
                onClick={() => toggleGroup(group.name)}
                aria-expanded={!isCollapsed}
                className="flex w-full items-center justify-between px-2.5 py-1 text-left text-xs font-semibold text-[var(--t-heading)] hover:text-[var(--t-green)] transition-colors cursor-pointer"
              >
                <span>{group.name}</span>
                {!isGettingStarted && (
                  <ChevronRight
                    className={clsx(
                      'w-3.5 h-3.5 text-[var(--t-muted-dim)] transition-transform duration-150',
                      !isCollapsed && 'rotate-90 text-[var(--t-muted)]'
                    )}
                    aria-hidden="true"
                  />
                )}
              </button>

              <AnimatePresence initial={false}>
                {!isCollapsed && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-0.5 pt-0.5">
                      {/* Pin Introduction (/) at top of Getting Started matching Trigger.dev screenshot */}
                      {isGettingStarted && (
                        <Link
                          href="/"
                          onClick={onItemClick}
                          className={clsx(
                            'flex items-center justify-between rounded-lg px-2.5 py-1.5 transition-colors',
                            pathname === '/'
                              ? 'bg-[var(--t-active-bg)] text-[var(--t-green)] font-medium'
                              : 'text-[var(--t-muted)] hover:text-[var(--t-text)] hover:bg-[var(--t-surface)]'
                          )}
                        >
                          <span>Introduction</span>
                        </Link>
                      )}

                      {group.items
                        .filter((item) => item.slug !== 'getting-started/introduction')
                        .map((item) => {
                          const itemHref = `/${item.slug}`;
                          const isActive = pathname === itemHref;
                          const methodColor = item.apiMethod ? METHOD_BADGES[item.apiMethod] : null;

                          return (
                            <Link
                              key={item.slug}
                              href={itemHref}
                              onClick={onItemClick}
                              className={clsx(
                                'flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 transition-colors',
                                isActive
                                  ? 'bg-[var(--t-active-bg)] text-[var(--t-green)] font-medium'
                                  : 'text-[var(--t-muted)] hover:text-[var(--t-text)] hover:bg-[var(--t-surface)]'
                              )}
                            >
                              <span className="truncate">{item.title}</span>
                              {methodColor && (
                                <span
                                  className={clsx(
                                    'font-mono text-[10px] font-semibold uppercase shrink-0',
                                    methodColor
                                  )}
                                >
                                  {item.apiMethod}
                                </span>
                              )}
                            </Link>
                          );
                        })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}

        {/* Developer Tools group in Documentation sidebar or Show All */}
        {(activeSection === 'documentation' || showAllSections) && (
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => toggleGroup('Developer Tools')}
              aria-expanded={!collapsedGroups['Developer Tools']}
              className="flex w-full items-center justify-between px-2.5 py-1 text-left text-xs font-semibold text-[var(--t-heading)] hover:text-[var(--t-green)] transition-colors cursor-pointer"
            >
              <span>Developer Tools</span>
              <ChevronRight
                className={clsx(
                  'w-3.5 h-3.5 text-[var(--t-muted-dim)] transition-transform duration-150',
                  !collapsedGroups['Developer Tools'] && 'rotate-90 text-[var(--t-muted)]'
                )}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence initial={false}>
              {!collapsedGroups['Developer Tools'] && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  className="overflow-hidden"
                >
                  <div className="space-y-0.5 pt-0.5">
                    {TOOL_ITEMS.map((tool) => {
                      const isActive = pathname === tool.href;
                      return (
                        <Link
                          key={tool.href}
                          href={tool.href}
                          onClick={onItemClick}
                          className={clsx(
                            'flex items-center justify-between rounded-lg px-2.5 py-1.5 transition-colors',
                            isActive
                              ? 'bg-[var(--t-active-bg)] text-[var(--t-green)] font-medium'
                              : 'text-[var(--t-muted)] hover:text-[var(--t-text)] hover:bg-[var(--t-surface)]'
                          )}
                        >
                          <span className="truncate">{tool.title}</span>
                        </Link>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Quiet toggle at bottom to show all sections vs scoped section */}
        <div className="pt-2 border-t border-[var(--t-border)]">
          <button
            type="button"
            onClick={() => setShowAllSections((prev) => !prev)}
            className="w-full text-left px-2.5 py-1 text-xs text-[var(--t-muted-dim)] hover:text-[var(--t-muted)] transition-colors cursor-pointer"
          >
            {showAllSections ? 'Show current section only' : 'Show all sections ->'}
          </button>
        </div>
      </nav>
    </aside>
  );
}
