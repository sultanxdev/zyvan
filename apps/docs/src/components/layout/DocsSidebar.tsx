'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronRight,
  Filter,
  Sparkles,
  Layers,
  Terminal,
  BookOpen,
  Code2,
  Shield,
  FileCode,
  Webhook,
  Wrench,
  FileText,
} from 'lucide-react';
import clsx from 'clsx';
import type { NavGroup } from '@/lib/types';
import { DOCS_BASE_PATH } from '@/lib/constants';
import {
  DOC_SECTIONS,
  TOOL_ITEMS,
  detectSectionFromPathname,
  type DocSectionKey,
} from '@/lib/navigation';

interface DocsSidebarProps {
  groups: NavGroup[];
  onItemClick?: () => void;
}

const GROUP_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'Getting Started': Sparkles,
  'Core Concepts': Layers,
  'Webhooks & Reliability': Webhook,
  'SDKs & Tools': Code2,
  Guides: BookOpen,
  'API Reference': Terminal,
  Architecture: Shield,
  Resources: FileCode,
};

const METHOD_BADGES: Record<string, { bg: string; text: string }> = {
  GET: { bg: 'bg-emerald-950/50 border-emerald-500/30', text: 'text-emerald-400' },
  POST: { bg: 'bg-blue-950/50 border-blue-500/30', text: 'text-blue-400' },
  PUT: { bg: 'bg-amber-950/50 border-amber-500/30', text: 'text-amber-400' },
  PATCH: { bg: 'bg-orange-950/50 border-orange-500/30', text: 'text-orange-400' },
  DELETE: { bg: 'bg-red-950/50 border-red-500/30', text: 'text-red-400' },
};

export function DocsSidebar({ groups, onItemClick }: DocsSidebarProps) {
  const pathname = usePathname() || '/';
  const [filterQuery, setFilterQuery] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [scope, setScope] = useState<'all' | DocSectionKey>('all');

  // Sync sidebar focus automatically when navigating between major doc hubs
  useEffect(() => {
    if (pathname === '/') {
      setScope('all');
      return;
    }
    const detected = detectSectionFromPathname(pathname);
    setScope(detected);
  }, [pathname]);

  const toggleGroup = (name: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

  const activeSectionMeta = DOC_SECTIONS.find((s) => s.key === scope);
  const visibleGroups =
    scope === 'all' || filterQuery.trim()
      ? groups
      : groups.filter((g) => activeSectionMeta?.groups.includes(g.name));

  return (
    <aside
      aria-label="Documentation sidebar navigation"
      className="h-full w-full flex flex-col font-sans text-xs select-none"
    >
      {/* Scope Switcher Pills (Trigger.dev / Mintlify pattern) */}
      <div className="px-3 pt-3.5 pb-2 space-y-2.5 border-b border-[#141A17]">
        <div className="grid grid-cols-5 gap-1 rounded-lg border border-[#1B241F] bg-[#0B0D0C] p-1 text-[11px]">
          {[
            { key: 'all', label: 'All' },
            { key: 'guides', label: 'Docs' },
            { key: 'sdk', label: 'SDK' },
            { key: 'api', label: 'API' },
            { key: 'tools', label: 'Tools' },
          ].map((tab) => {
            const selected = scope === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setScope(tab.key as 'all' | DocSectionKey)}
                className={clsx(
                  'relative rounded px-1.5 py-1 text-center font-medium transition-colors cursor-pointer',
                  selected ? 'text-white font-semibold' : 'text-zinc-500 hover:text-zinc-300'
                )}
              >
                {selected && (
                  <motion.span
                    layoutId="sidebarScopePill"
                    transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                    className="absolute inset-0 rounded bg-[#151B18] border border-[#22C55E]/30"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Section Filter Input */}
        <div className="relative flex items-center">
          <Filter className="absolute left-2.5 h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
          <input
            type="text"
            placeholder="Filter pages..."
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            className="w-full rounded-md border border-[#1B241F] bg-[#0B0D0C] pl-8 pr-7 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:border-[#22C55E]/50 focus:bg-[#111513] focus:outline-none transition-colors"
          />
          {filterQuery && (
            <button
              type="button"
              onClick={() => setFilterQuery('')}
              className="absolute right-2 text-xs text-zinc-500 hover:text-zinc-300 cursor-pointer"
              aria-label="Clear filter"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Navigation Groups + Interactive Tools */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5 scrollbar-thin">
        {(scope === 'tools' || scope === 'api' || scope === 'all') && !filterQuery && (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <Wrench className="w-3.5 h-3.5 text-[#22C55E]" />
              <span>Interactive Tools</span>
            </div>
            <div className="space-y-0.5 pl-2 border-l border-[#1B241F] ml-3">
              {TOOL_ITEMS.map((tool) => {
                const isActive = pathname === tool.href;
                return (
                  <Link
                    key={tool.href}
                    href={tool.href}
                    onClick={onItemClick}
                    className={clsx(
                      'relative flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                      isActive
                        ? 'bg-[#111513] text-[#22C55E] font-semibold'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-[#0B0D0C]'
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="sidebarActiveItem"
                        className="absolute left-0 top-1 bottom-1 w-0.5 rounded-full bg-[#22C55E]"
                        transition={{ type: 'spring', stiffness: 460, damping: 35 }}
                      />
                    )}
                    <span className="truncate">{tool.title}</span>
                    <span className="font-mono rounded bg-[#22C55E]/10 border border-[#22C55E]/30 px-1.5 py-0.5 text-[9px] text-[#22C55E] uppercase font-bold shrink-0 ml-1">
                      {tool.badge}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {visibleGroups.map((group) => {
          const IconComponent = GROUP_ICONS[group.name] || BookOpen;
          const isCollapsed = collapsedGroups[group.name] && !filterQuery;

          const items = filterQuery
            ? group.items.filter((item) =>
                item.title.toLowerCase().includes(filterQuery.toLowerCase())
              )
            : group.items;

          if (filterQuery && items.length === 0) return null;

          return (
            <div key={group.name} className="space-y-1">
              <button
                type="button"
                onClick={() => toggleGroup(group.name)}
                className="flex w-full items-center justify-between px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 hover:text-zinc-200 transition-colors group cursor-pointer"
                aria-expanded={!isCollapsed}
              >
                <div className="flex items-center gap-1.5">
                  <IconComponent className="w-3.5 h-3.5 text-zinc-500 group-hover:text-[#22C55E] transition-colors" />
                  <span>{group.name}</span>
                </div>
                <ChevronRight
                  className={clsx(
                    'w-3.5 h-3.5 text-zinc-600 transition-transform duration-150',
                    !isCollapsed && 'rotate-90 text-zinc-400'
                  )}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence initial={false}>
                {!isCollapsed && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.18, ease: 'easeOut' }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-0.5 pt-0.5 pl-2 border-l border-[#1B241F] ml-3">
                      {items.map((item) => {
                        const itemHref = `/${item.slug}`;
                        const isActive = pathname === itemHref;
                        const methodBadge = item.apiMethod
                          ? METHOD_BADGES[item.apiMethod]
                          : null;

                        return (
                          <Link
                            key={item.slug}
                            href={itemHref}
                            onClick={onItemClick}
                            className={clsx(
                              'relative flex items-center justify-between rounded-md px-2.5 py-1.5 transition-colors text-xs',
                              isActive
                                ? 'bg-[#111513] text-[#22C55E] font-semibold'
                                : 'text-zinc-400 hover:text-zinc-100 hover:bg-[#0B0D0C]'
                            )}
                          >
                            {isActive && (
                              <motion.span
                                layoutId="sidebarActiveItem"
                                className="absolute left-0 top-1 bottom-1 w-0.5 rounded-full bg-[#22C55E]"
                                transition={{ type: 'spring', stiffness: 460, damping: 35 }}
                              />
                            )}
                            <span className="truncate">{item.title}</span>
                            <div className="flex items-center gap-1 shrink-0 ml-1.5">
                              {methodBadge && (
                                <span
                                  className={clsx(
                                    'font-mono rounded px-1.5 py-0.5 text-[9px] font-bold border uppercase leading-none',
                                    methodBadge.bg,
                                    methodBadge.text
                                  )}
                                >
                                  {item.apiMethod}
                                </span>
                              )}
                            </div>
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
      </nav>

      {/* Bottom AI / OpenAPI Utility Strip */}
      <div className="border-t border-[#141A17] px-3 py-3 bg-[#070908] space-y-1.5">
        <a
          href={`${DOCS_BASE_PATH}/llms.txt`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between rounded-md border border-[#1B241F] bg-[#0B0D0C] px-2.5 py-1.5 text-[11px] text-zinc-400 hover:border-[#22C55E]/40 hover:text-[#22C55E] transition-colors"
        >
          <span className="flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-[#22C55E]" />
            <span>AI Context (llms.txt)</span>
          </span>
          <span className="font-mono text-[10px] text-zinc-500">TXT</span>
        </a>
      </div>
    </aside>
  );
}
