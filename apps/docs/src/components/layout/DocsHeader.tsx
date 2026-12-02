'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
import {
  Search,
  Sparkles,
  Sun,
  Moon,
  PanelLeft,
  Menu,
  X,
  ChevronDown,
} from 'lucide-react';
import { DOCS_BASE_PATH, DOCS_LINKS } from '@/lib/constants';
import { DOC_SECTIONS, detectSectionFromPathname } from '@/lib/navigation';
import { useDocsAuth } from '@/lib/docs-auth-context';

function GithubIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

interface DocsHeaderProps {
  onOpenSearch: () => void;
  onOpenAskAi: () => void;
  onToggleMobileNav: () => void;
  isMobileNavOpen: boolean;
  onToggleSidebar: () => void;
  isSidebarCollapsed: boolean;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export function DocsHeader({
  onOpenSearch,
  onOpenAskAi,
  onToggleMobileNav,
  isMobileNavOpen,
  onToggleSidebar,
  isSidebarCollapsed,
  theme,
  onToggleTheme,
}: DocsHeaderProps) {
  const pathname = usePathname() || '/';
  const activeSection = detectSectionFromPathname(pathname);
  const { isAuthenticated, user, projects, activeProject, setActiveProject } = useDocsAuth();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--t-border)] bg-[var(--t-bg)]/90 backdrop-blur-md font-sans">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Mobile toggle + Logo + Trigger.dev Underline Tabs */}
        <div className="flex items-center gap-5 min-w-0">
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleMobileNav}
              aria-label="Toggle navigation menu"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-muted)] hover:text-[var(--t-text)] lg:hidden cursor-pointer"
            >
              {isMobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <Link href="/" className="flex items-center gap-2.5 group shrink-0">
              <div className="h-6 w-6 overflow-hidden rounded-md border border-[var(--t-border)] bg-black shrink-0">
                <img
                  src={`${DOCS_BASE_PATH}/logo.png`}
                  alt="Zyvan logo"
                  className="h-full w-full object-cover"
                />
              </div>
              <span className="font-bold text-[15px] text-[var(--t-heading)] tracking-tight lowercase">
                zyvan
              </span>
            </Link>
          </div>

          <nav
            aria-label="Documentation sections"
            className="hidden lg:flex items-center gap-5 h-14"
          >
            {DOC_SECTIONS.map((section) => {
              const isActive = activeSection === section.key;
              return (
                <Link
                  key={section.key}
                  href={section.href}
                  className={`relative flex items-center h-full text-[13px] font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'text-[var(--t-green)]'
                      : 'text-[var(--t-muted)] hover:text-[var(--t-text)]'
                  }`}
                >
                  <span>{section.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="triggerHeaderTabLine"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--t-green)] rounded-full"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Center/Right: Search bar + Ask AI + Main Account Connection + Utility icons */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Trigger.dev Wide Search Pill */}
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search documentation (Ctrl+K)"
            className="flex items-center justify-between gap-2 w-9 sm:w-48 xl:w-64 h-8 rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)] px-2.5 text-xs text-[var(--t-muted)] hover:border-[var(--t-active-border)] hover:text-[var(--t-text)] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline truncate">Search</span>
            </span>
            <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded border border-[var(--t-border)] bg-[var(--t-bg)] px-1.5 py-0.5 text-[10px] font-mono text-[var(--t-muted)]">
              Ctrl K
            </kbd>
          </button>

          {/* Ask AI Button */}
          <button
            type="button"
            onClick={onOpenAskAi}
            className="hidden sm:inline-flex items-center gap-1.5 h-8 rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)] px-2.5 text-xs font-medium text-[var(--t-text)] hover:border-[var(--t-active-border)] hover:bg-[var(--t-elevated)] transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--t-green)]" />
            <span>Ask AI</span>
          </button>

          {/* Main Account Connection Slot */}
          {isAuthenticated && user ? (
            <div className="flex items-center gap-1.5">
              {projects.length > 0 && activeProject && (
                <div className="hidden xl:flex items-center gap-1 h-8 rounded-lg border border-[var(--t-border)] bg-[var(--t-surface)] px-2 text-xs">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--t-green)] shrink-0" />
                  <select
                    aria-label="Active Zyvan Project"
                    value={activeProject.id}
                    onChange={(e) => setActiveProject(e.target.value)}
                    className="bg-transparent text-xs font-medium text-[var(--t-text)] focus:outline-none cursor-pointer pr-1 max-w-[130px] truncate"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id} className="bg-[#14171A] text-white">
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3 h-3 text-[var(--t-muted)] pointer-events-none" />
                </div>
              )}

              <a
                href={DOCS_LINKS.dashboard}
                title={`Connected as ${user.email}`}
                className="inline-flex items-center gap-1.5 h-8 rounded-lg px-2.5 text-xs font-medium text-[var(--t-text)] hover:bg-[var(--t-surface)] transition-colors"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--t-active-bg)] border border-[var(--t-active-border)] text-[10px] font-bold text-[var(--t-green)]">
                  {(user.name || user.email || 'U').charAt(0).toUpperCase()}
                </span>
                <span className="hidden md:inline">Dashboard</span>
              </a>
            </div>
          ) : (
            <div className="flex items-center gap-1">
              <a
                href={DOCS_LINKS.login}
                className="hidden md:inline-flex items-center h-8 rounded-lg px-2.5 text-xs font-medium text-[var(--t-muted)] hover:text-[var(--t-text)] transition-colors"
              >
                Sign in
              </a>
              <a
                href={DOCS_LINKS.dashboard}
                className="hidden sm:inline-flex items-center h-8 rounded-lg px-2.5 text-xs font-medium text-[var(--t-text)] hover:text-[var(--t-green)] transition-colors"
              >
                Dashboard
              </a>
            </div>
          )}

          {/* GitHub */}
          <a
            href={DOCS_LINKS.github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Zyvan GitHub repository"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--t-muted)] hover:text-[var(--t-text)] hover:bg-[var(--t-surface)] transition-colors"
          >
            <GithubIcon className="w-4 h-4" />
          </a>

          {/* Theme Switcher */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--t-muted)] hover:text-[var(--t-text)] hover:bg-[var(--t-surface)] transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Desktop Sidebar Collapse Toggle (matches Trigger.dev rightmost icon) */}
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={isSidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
            title={isSidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
            className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg text-[var(--t-muted)] hover:text-[var(--t-text)] hover:bg-[var(--t-surface)] transition-colors cursor-pointer"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
