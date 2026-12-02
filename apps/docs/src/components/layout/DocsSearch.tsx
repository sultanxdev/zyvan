'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Hash, CornerDownLeft, X, Sparkles, Wrench, FileText } from 'lucide-react';
import clsx from 'clsx';
import type { SearchDocItem } from '@/lib/types';
import { TOOL_ITEMS } from '@/lib/navigation';
import { DOCS_BASE_PATH } from '@/lib/constants';

interface DocsSearchProps {
  isOpen: boolean;
  onClose: () => void;
  searchIndex: SearchDocItem[];
}

type SearchFilter = 'all' | 'docs' | 'api' | 'guides' | 'tools';

function matchesFilter(slug: string, filter: SearchFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'api') return slug.startsWith('api/');
  if (filter === 'guides') return slug.startsWith('guides/');
  if (filter === 'tools') return slug.startsWith('tools/');
  return !slug.startsWith('api/') && !slug.startsWith('guides/') && !slug.startsWith('tools/');
}

export function DocsSearch({ isOpen, onClose, searchIndex }: DocsSearchProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const combinedIndex = useMemo<SearchDocItem[]>(() => {
    const introEntry: SearchDocItem = {
      slug: '',
      title: 'Introduction',
      description:
        'Multi-tenant webhook delivery infrastructure with PostgreSQL idempotency, RabbitMQ retries, and HMAC verification.',
      category: 'GET STARTED',
    };
    const toolEntries: SearchDocItem[] = TOOL_ITEMS.map((t) => ({
      slug: t.href.replace(/^\//, ''),
      title: t.title,
      description: t.description,
      category: 'Dev Tools',
    }));
    return [introEntry, ...searchIndex, ...toolEntries];
  }, [searchIndex]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
      setQuery('');
      setFilter('all');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filteredResults = useMemo(() => {
    const q = query.toLowerCase().trim();
    const scoped = combinedIndex.filter((item) => matchesFilter(item.slug, filter));

    if (!q) {
      return scoped.filter((item) => !item.heading).slice(0, 10);
    }

    return scoped
      .filter((item) => {
        return (
          item.title.toLowerCase().includes(q) ||
          item.description?.toLowerCase().includes(q) ||
          item.heading?.toLowerCase().includes(q) ||
          item.category?.toLowerCase().includes(q)
        );
      })
      .slice(0, 14);
  }, [query, filter, combinedIndex]);

  const handleSelect = (item: SearchDocItem) => {
    onClose();
    const basePath = item.slug ? `/${item.slug}` : '/';
    if (item.headingId) {
      router.push(`${basePath}#${item.headingId}`);
    } else {
      router.push(basePath);
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filteredResults.length > 0 && prev < filteredResults.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filteredResults.length > 0 && prev > 0 ? prev - 1 : Math.max(0, filteredResults.length - 1)
      );
    } else if (e.key === 'Enter' && filteredResults[selectedIndex]) {
      e.preventDefault();
      handleSelect(filteredResults[selectedIndex]);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          role="dialog"
          aria-modal="true"
          aria-label="Search documentation"
          className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4 bg-black/75 backdrop-blur-sm font-sans"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="relative w-full max-w-2xl rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative flex items-center border-b border-[var(--t-border)] px-4 py-3 bg-[var(--t-bg)]">
              <Search className="w-4 h-4 text-[var(--t-green)] mr-3 shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-expanded="true"
                aria-controls="search-results-list"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Search docs, API endpoints, SDK methods, or tools..."
                className="w-full bg-transparent text-sm text-[var(--t-text)] placeholder-[var(--t-muted-dim)] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="flex h-6 w-6 items-center justify-center rounded text-[var(--t-muted)] hover:text-[var(--t-text)] ml-2 cursor-pointer"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 px-4 py-2 border-b border-[var(--t-border)] bg-[var(--t-bg)]/70 overflow-x-auto">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'docs', label: 'Docs' },
                  { key: 'api', label: 'API Reference' },
                  { key: 'guides', label: 'Guides' },
                  { key: 'tools', label: 'Dev Tools' },
                ] as { key: SearchFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setFilter(tab.key);
                    setSelectedIndex(0);
                  }}
                  className={clsx(
                    'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer',
                    filter === tab.key
                      ? 'bg-[var(--t-active-bg)] text-[var(--t-green)] border border-[var(--t-active-border)]'
                      : 'text-[var(--t-muted)] hover:text-[var(--t-text)] border border-transparent'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div
              id="search-results-list"
              role="listbox"
              className="max-h-96 overflow-y-auto p-2 space-y-1 scrollbar-thin"
            >
              {filteredResults.length === 0 ? (
                <div className="py-10 text-center text-xs text-[var(--t-muted)]">
                  No results found for &ldquo;<span className="text-[var(--t-text)]">{query}</span>&rdquo;
                </div>
              ) : (
                filteredResults.map((item, idx) => {
                  const isSelected = idx === selectedIndex;
                  const isTool = item.category === 'Dev Tools';
                  return (
                    <div
                      key={`${item.slug}-${item.headingId || idx}`}
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelect(item)}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={clsx(
                        'flex items-center justify-between rounded-lg p-2.5 cursor-pointer text-xs transition-colors border',
                        isSelected
                          ? 'bg-[var(--t-active-bg)] text-[var(--t-text)] border-[var(--t-active-border)]'
                          : 'text-[var(--t-muted)] hover:bg-[var(--t-elevated)] border-transparent'
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={clsx(
                            'flex h-7 w-7 items-center justify-center rounded-md shrink-0',
                            isSelected
                              ? 'bg-[var(--t-active-bg)] text-[var(--t-green)]'
                              : 'bg-[var(--t-elevated)] text-[var(--t-muted)]'
                          )}
                        >
                          {item.heading ? (
                            <Hash className="w-3.5 h-3.5" />
                          ) : isTool ? (
                            <Wrench className="w-3.5 h-3.5" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <div className="truncate">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[var(--t-heading)] truncate">
                              {item.heading ? `${item.title} -> ${item.heading}` : item.title}
                            </span>
                            {item.apiMethod && (
                              <span
                                className={clsx(
                                  'font-mono rounded px-1.5 py-0.5 text-[9px] font-bold uppercase leading-none border',
                                  item.apiMethod === 'GET'
                                    ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-400'
                                    : 'bg-blue-950/40 border-blue-500/30 text-blue-400'
                                )}
                              >
                                {item.apiMethod}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[var(--t-muted)] truncate mt-0.5">
                            {item.description || item.category}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-3">
                        <span className="text-[10px] text-[var(--t-muted-dim)] uppercase tracking-wider font-mono">
                          {item.category}
                        </span>
                        {isSelected && (
                          <CornerDownLeft className="w-3.5 h-3.5 text-[var(--t-green)]" aria-hidden="true" />
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--t-border)] bg-[var(--t-bg)] px-4 py-2.5 text-[11px] text-[var(--t-muted)]">
              <div className="flex items-center gap-3">
                <span>
                  <kbd className="font-mono rounded border border-[var(--t-border)] bg-[var(--t-surface)] px-1.5 py-0.5 text-[10px]">
                    ↑↓
                  </kbd>{' '}
                  navigate
                </span>
                <span>
                  <kbd className="font-mono rounded border border-[var(--t-border)] bg-[var(--t-surface)] px-1.5 py-0.5 text-[10px]">
                    ↵
                  </kbd>{' '}
                  open
                </span>
                <span>
                  <kbd className="font-mono rounded border border-[var(--t-border)] bg-[var(--t-surface)] px-1.5 py-0.5 text-[10px]">
                    esc
                  </kbd>{' '}
                  close
                </span>
              </div>

              <a
                href={`${DOCS_BASE_PATH}/llms-full.txt`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--t-muted)] hover:text-[var(--t-green)] transition-colors"
              >
                <FileText className="w-3 h-3 text-[var(--t-green)]" />
                <span>llms-full.txt</span>
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
