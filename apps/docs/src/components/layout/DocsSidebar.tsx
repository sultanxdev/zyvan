'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import type { NavGroup } from '@/lib/types';
import { DOC_SECTIONS, detectSectionFromPathname } from '@/lib/navigation';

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

  const activeSectionMeta = DOC_SECTIONS.find((s) => s.key === activeSection) ?? DOC_SECTIONS[0];
  const visibleGroups = groups.filter((g) => activeSectionMeta.groups.includes(g.name));

  return (
    <aside
      aria-label="Documentation sidebar navigation"
      className="h-full w-full flex flex-col font-sans text-[13px] select-none py-6 pb-16 px-3.5"
    >
      <nav className="flex-1 overflow-y-auto space-y-6 scrollbar-thin">
        {visibleGroups.map((group) => {
          const isGetStarted = group.name === 'GET STARTED';

          return (
            <div key={group.name} className="space-y-1.5">
              <div className="px-2.5 text-[11px] font-medium uppercase tracking-wider text-[var(--t-muted-dim)]">
                {group.name}
              </div>

              <div className="space-y-0.5">
                {isGetStarted && (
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

                {group.items.map((item) => {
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
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
