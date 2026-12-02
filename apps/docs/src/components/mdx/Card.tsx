'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, BookOpen, Layers, Shield, Terminal, RefreshCw, Zap } from 'lucide-react';
import clsx from 'clsx';

interface CardProps {
  title: string;
  href?: string;
  badge?: string;
  icon?: React.ReactNode | string;
  children: React.ReactNode;
}

const ICON_MAP: Record<string, React.ReactNode> = {
  zap: <Zap className="w-4 h-4" />,
  shield: <Shield className="w-4 h-4" />,
  retry: <RefreshCw className="w-4 h-4" />,
  layers: <Layers className="w-4 h-4" />,
  terminal: <Terminal className="w-4 h-4" />,
  book: <BookOpen className="w-4 h-4" />,
};

export function Card({ title, href, badge, icon, children }: CardProps) {
  const renderedIcon =
    typeof icon === 'string' ? ICON_MAP[icon.toLowerCase()] || <BookOpen className="w-4 h-4" /> : icon;

  const content = (
    <div className="h-full rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--t-active-border)] hover:bg-[var(--t-elevated)] group flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {renderedIcon && (
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#22C55E]/10 border border-[#22C55E]/20 text-[var(--t-green)]">
                {renderedIcon}
              </div>
            )}
            <h3 className="font-heading font-medium text-sm text-[var(--t-heading)] group-hover:text-[var(--t-green)] transition-colors truncate">
              {title}
            </h3>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {badge && (
              <span className="rounded bg-[#22C55E]/10 border border-[#22C55E]/25 px-1.5 py-0.5 text-[10px] text-[#22C55E] uppercase font-mono font-semibold">
                {badge}
              </span>
            )}
            {href && (
              <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-[#22C55E] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            )}
          </div>
        </div>
        <div className="text-xs sm:text-[13px] text-[var(--t-muted)] leading-relaxed font-sans">
          {children}
        </div>
      </div>
    </div>
  );

  if (href) {
    const isExternal = href.startsWith('http');
    if (isExternal) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" className="block h-full">
          {content}
        </a>
      );
    }
    return (
      <Link href={href} className="block h-full">
        {content}
      </Link>
    );
  }

  return content;
}

export function Cards({
  columns,
  cols,
  children,
}: {
  columns?: 1 | 2 | 3;
  cols?: 1 | 2 | 3;
  children: React.ReactNode;
}) {
  const count = columns ?? cols ?? 2;
  return (
    <div
      className={clsx(
        'grid gap-4 my-6',
        count === 1 && 'grid-cols-1',
        count === 2 && 'grid-cols-1 sm:grid-cols-2',
        count === 3 && 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      )}
    >
      {children}
    </div>
  );
}

// Backward-compatible alias
export const CardGroup = Cards;
