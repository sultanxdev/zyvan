'use client';

import React from 'react';

interface StepProps {
  title: string;
  number?: number;
  stepNumber?: number;
  badge?: string;
  children: React.ReactNode;
}

export function Step({ title, number, stepNumber, badge, children }: StepProps) {
  const resolvedStep = stepNumber ?? number ?? 1;

  return (
    <div className="relative pl-9 pb-8 last:pb-2 group">
      {/* Vertical timeline connector */}
      <div
        className="absolute left-[13px] top-7 bottom-0 w-[1px] bg-gradient-to-b from-[#22C55E]/40 via-[var(--t-border)] to-transparent"
        aria-hidden="true"
      />

      {/* Number Badge */}
      <div
        className="absolute left-0 top-0 flex h-7 w-7 items-center justify-center rounded-full border border-[#22C55E]/40 bg-[var(--t-surface)] text-xs font-bold text-[var(--t-green)] font-mono shadow-[0_0_12px_rgba(34,197,94,0.12)] group-hover:border-[var(--t-green)] group-hover:bg-[#22C55E]/10 transition-colors"
        aria-hidden="true"
      >
        {resolvedStep}
      </div>

      <div>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <h3 className="font-heading font-medium text-base text-[var(--t-heading)]">
            {title}
          </h3>
          {badge && (
            <span className="rounded-md bg-[#22C55E]/10 border border-[#22C55E]/30 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-[var(--t-green)] font-semibold">
              {badge}
            </span>
          )}
        </div>
        <div className="text-sm text-[var(--t-text)]/90 space-y-3 font-sans leading-relaxed">
          {children}
        </div>
      </div>
    </div>
  );
}

export function Steps({ children }: { children: React.ReactNode }) {
  const stepElements = React.Children.map(children, (child, idx) => {
    if (React.isValidElement<StepProps>(child)) {
      return React.cloneElement(child, {
        stepNumber: child.props.stepNumber ?? child.props.number ?? idx + 1,
      });
    }
    return child;
  });

  return <div className="my-7">{stepElements}</div>;
}
