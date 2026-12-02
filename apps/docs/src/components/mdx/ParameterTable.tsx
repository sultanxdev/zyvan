'use client';

import React from 'react';

export interface ParameterItem {
  name: string;
  type: string;
  required?: boolean;
  defaultValue?: string;
  description: React.ReactNode;
}

interface ParameterTableProps {
  parameters?: ParameterItem[];
  children?: React.ReactNode;
}

export function ParamField({
  name,
  type,
  required = false,
  defaultValue,
  location,
  children,
}: {
  name: string;
  type: string;
  required?: boolean;
  defaultValue?: string;
  location?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-b border-[var(--t-border)] py-3.5 last:border-b-0 font-sans">
      <div className="flex flex-wrap items-center gap-2 mb-1.5">
        <code className="font-mono text-[var(--t-green)] font-semibold text-sm">{name}</code>
        <span className="font-mono rounded bg-[var(--t-elevated)] border border-[var(--t-border)] px-1.5 py-0.5 text-[11px] text-[var(--t-text)]">
          {type}
        </span>
        {location && (
          <span className="font-mono rounded bg-[var(--t-bg)] border border-[var(--t-border)] px-1.5 py-0.5 text-[10px] text-[var(--t-muted)]">
            {location}
          </span>
        )}
        {required ? (
          <span className="font-mono rounded bg-red-950/40 border border-red-500/30 px-1.5 py-0.5 text-[10px] text-red-400 uppercase font-semibold">
            Required
          </span>
        ) : (
          <span className="font-mono rounded bg-[var(--t-bg)] border border-[var(--t-border)] px-1.5 py-0.5 text-[10px] text-[var(--t-muted-dim)] uppercase">
            Optional
          </span>
        )}
        {defaultValue && (
          <span className="text-[var(--t-muted)] text-[11px] font-mono">
            default: <code className="text-[var(--t-text)]">{defaultValue}</code>
          </span>
        )}
      </div>
      <div className="text-[var(--t-text)]/90 text-xs sm:text-[13px] leading-relaxed space-y-1 pl-0.5">
        {children}
      </div>
    </div>
  );
}

export function ParameterTable({ parameters = [], children }: ParameterTableProps) {
  return (
    <div className="my-6 rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] px-4 py-2 font-sans">
      {parameters.length > 0 ? (
        <div className="divide-y divide-[var(--t-border)]">
          {parameters.map((param, idx) => (
            <ParamField
              key={idx}
              name={param.name}
              type={param.type}
              required={param.required}
              defaultValue={param.defaultValue}
            >
              {param.description}
            </ParamField>
          ))}
        </div>
      ) : (
        <div className="divide-y divide-[#141A17]">{children}</div>
      )}
    </div>
  );
}

// Backward-compatible alias
export const ParamGroup = ParameterTable;
