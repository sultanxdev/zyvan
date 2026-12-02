'use client';

import React from 'react';
import { CheckCircle2, ArrowRight, RefreshCw, KeyRound, ExternalLink } from 'lucide-react';
import { useDocsAuth } from '@/lib/docs-auth-context';
import { DOCS_LINKS } from '@/lib/constants';

export function AccountConnectionBanner() {
  const {
    isLoading,
    isAuthenticated,
    isOffline,
    user,
    projects,
    activeProject,
    setActiveProject,
    refreshSession,
  } = useDocsAuth();

  if (isLoading) {
    return (
      <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4 text-xs text-[var(--t-muted)] flex items-center justify-between">
        <span>Checking main Zyvan account session...</span>
        <RefreshCw className="w-3.5 h-3.5 motion-safe:animate-spin text-[var(--t-muted)]" />
      </div>
    );
  }

  if (isAuthenticated && user) {
    return (
      <div className="rounded-xl border border-[var(--t-active-border)] bg-[var(--t-surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--t-green)]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Connected to Main Account ({user.email})</span>
          </div>

          <div className="flex items-center gap-2">
            {projects.length > 0 && activeProject && (
              <select
                aria-label="Select connected project"
                value={activeProject.id}
                onChange={(e) => setActiveProject(e.target.value)}
                className="rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] px-2.5 py-1 text-xs font-medium text-[var(--t-text)] focus:border-[var(--t-green)] focus:outline-none cursor-pointer"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.plan})
                  </option>
                ))}
              </select>
            )}

            <a
              href={DOCS_LINKS.dashboard}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] px-2.5 py-1 text-xs font-medium text-[var(--t-text)] hover:border-[var(--t-active-border)] hover:text-[var(--t-green)] transition-colors"
            >
              <span>Open Console</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <p className="text-xs text-[var(--t-muted)] leading-relaxed">
          Your HTTP-only Better Auth session cookie is active across both <code className="font-mono text-[var(--t-text)]">/dashboard</code> and <code className="font-mono text-[var(--t-text)]">/docs</code>.
          {activeProject && (
            <>
              {' '}Playground calls automatically attach{' '}
              <code className="font-mono text-[var(--t-green)]">X-Project-Id: {activeProject.id}</code>.
            </>
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4 flex flex-wrap items-center justify-between gap-4">
      <div className="space-y-1 min-w-0">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--t-heading)]">
          <KeyRound className="w-3.5 h-3.5 text-[var(--t-green)]" />
          <span>
            {isOffline
              ? 'Connect your main Zyvan account (start web + API locally to sync live session)'
              : 'Connect your main Zyvan account'}
          </span>
        </div>
        <p className="text-xs text-[var(--t-muted)] leading-relaxed">
          Sign in through the same-origin console proxy (<code className="font-mono text-[var(--t-text)]">/login?redirect=/docs</code>) to share your session cookie, select projects in the header, and run authenticated Playground requests without pasting keys.
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => refreshSession()}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] px-2.5 py-1.5 text-xs text-[var(--t-muted)] hover:text-[var(--t-text)] cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" />
          <span>Check session</span>
        </button>

        <a
          href={DOCS_LINKS.login}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#22C55E] px-3 py-1.5 text-xs font-semibold text-black hover:bg-[#16A34A] transition-colors"
        >
          <span>Sign in &amp; return to Docs</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
