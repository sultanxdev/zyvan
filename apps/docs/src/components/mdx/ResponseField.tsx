'use client';

import React from 'react';

interface ResponseFieldProps {
  name: string;
  type: string;
  enum?: string[];
  children: React.ReactNode;
}

export function ResponseField({
  name,
  type,
  enum: enumValues,
  children,
}: ResponseFieldProps) {
  return (
    <div className="border-b border-[var(--t-border)] py-3.5 first:pt-2 last:border-none font-sans">
      <div className="flex flex-wrap items-center gap-2 mb-1.5">
        <code className="font-mono text-xs font-semibold text-[var(--t-green)] bg-[#22C55E]/10 px-1.5 py-0.5 rounded border border-[#22C55E]/20">
          {name}
        </code>
        <span className="font-mono text-xs text-[var(--t-muted)] font-medium">
          {type}
        </span>
        {enumValues && (
          <span className="text-[11px] text-[var(--t-muted)] font-mono">
            enum: [{enumValues.map((e) => `"${e}"`).join(', ')}]
          </span>
        )}
      </div>
      <div className="text-[var(--t-text)]/90 text-xs sm:text-[13px] leading-relaxed space-y-1">
        {children}
      </div>
    </div>
  );
}

export function ResponseGroup({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-6 rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] px-4 py-2 divide-y divide-[var(--t-border)] font-sans">
      {children}
    </div>
  );
}
