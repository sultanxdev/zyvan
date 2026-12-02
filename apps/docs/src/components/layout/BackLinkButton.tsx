'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

interface BackLinkButtonProps {
  fallbackHref: string;
  label?: string;
}

export function BackLinkButton({ fallbackHref, label = 'Back' }: BackLinkButtonProps) {
  const router = useRouter();

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push(fallbackHref);
    }
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)] px-2.5 py-1 text-xs font-medium text-[var(--t-muted)] hover:text-[var(--t-heading)] hover:border-[var(--t-active-border)] hover:bg-[var(--t-elevated)] transition-colors cursor-pointer"
    >
      <ArrowLeft className="w-3.5 h-3.5" />
      <span>{label}</span>
    </button>
  );
}
