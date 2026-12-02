'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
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
  const navScrollRef = useRef<HTMLElement>(null);
  const [canScroll, setCanScroll] = useState(false);

  const { scrollYProgress } = useScroll({ container: navScrollRef });
  const scrollScaleY = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 32,
    restDelta: 0.001,
  });

  const activeSectionMeta = DOC_SECTIONS.find((s) => s.key === activeSection) ?? DOC_SECTIONS[0];
  const visibleGroups = groups.filter((g) => activeSectionMeta.groups.includes(g.name));

  useEffect(() => {
    const checkScroll = () => {
      const el = navScrollRef.current;
      if (!el) return;
      setCanScroll(el.scrollHeight > el.clientHeight + 4);
    };
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, [activeSection, visibleGroups.length]);

  return (
    <aside
      aria-label="Documentation sidebar navigation"
      className="relative h-full w-full flex flex-col font-sans text-[13px] select-none"
    >
      {/* Subtle Sidebar Scroll Progress Track (shown only when sidebar actually scrolls) */}
      {canScroll && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-3 bottom-3 w-[2px] rounded-full bg-transparent overflow-hidden"
        >
          <motion.div
            className="w-full h-full origin-top bg-gradient-to-b from-[var(--t-green)]/70 via-[var(--t-green)]/35 to-transparent"
            style={{ scaleY: scrollScaleY }}
          />
        </div>
      )}

      <nav
        ref={navScrollRef}
        className="flex-1 overflow-y-auto py-6 pb-16 px-3.5 scrollbar-thin"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeSection}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="space-y-6"
          >
            {visibleGroups.map((group, groupIndex) => {
              const isGetStarted = group.name === 'GET STARTED';

              return (
                <motion.div
                  key={group.name}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.2, delay: groupIndex * 0.03, ease: 'easeOut' }}
                  className="space-y-1.5"
                >
                  <div className="px-2.5 text-[11px] font-medium uppercase tracking-wider text-[var(--t-muted-dim)]">
                    {group.name}
                  </div>

                  <div className="space-y-0.5">
                    {isGetStarted && (
                      <Link
                        href="/"
                        onClick={onItemClick}
                        className={clsx(
                          'relative flex items-center justify-between rounded-lg px-2.5 py-1.5 transition-colors',
                          pathname === '/'
                            ? 'text-[var(--t-green)] font-medium'
                            : 'text-[var(--t-muted)] hover:text-[var(--t-text)] hover:bg-[var(--t-surface)]/70'
                        )}
                      >
                        {pathname === '/' && (
                          <motion.span
                            layoutId="sidebarActivePill"
                            transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                            className="absolute inset-0 rounded-lg bg-[var(--t-active-bg)] border border-[var(--t-active-border)]/50"
                          />
                        )}
                        <span className="relative z-10">Introduction</span>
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
                            'relative flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 transition-colors',
                            isActive
                              ? 'text-[var(--t-green)] font-medium'
                              : 'text-[var(--t-muted)] hover:text-[var(--t-text)] hover:bg-[var(--t-surface)]/70'
                          )}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="sidebarActivePill"
                              transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                              className="absolute inset-0 rounded-lg bg-[var(--t-active-bg)] border border-[var(--t-active-border)]/50"
                            />
                          )}
                          <span className="relative z-10 truncate">{item.title}</span>
                          {methodColor && (
                            <span
                              className={clsx(
                                'relative z-10 font-mono text-[10px] font-semibold uppercase shrink-0',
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
              );
            })}
          </motion.div>
        </AnimatePresence>
      </nav>
    </aside>
  );
}
