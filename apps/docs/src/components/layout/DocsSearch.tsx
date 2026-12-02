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

type SearchFilter = 'all' | 'API Reference' | 'SDKs & Tools' | 'Guides' | 'Dev Tools';

export function DocsSearch({ isOpen, onClose, searchIndex }: DocsSearchProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const combinedIndex = useMemo<SearchDocItem[]>(() => {
    const toolEntries: SearchDocItem[] = TOOL_ITEMS.map((t) => ({
      slug: t.href.replace(/^\//, ''),
      title: t.title,
      description: t.description,
      category: 'Dev Tools',
    }));
    return [...toolEntries, ...searchIndex];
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
    const scoped =
      filter === 'all'
        ? combinedIndex
        : combinedIndex.filter((item) => item.category === filter);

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
    if (item.headingId) {
      router.push(`/${item.slug}#${item.headingId}`);
    } else {
      router.push(`/${item.slug}`);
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
          className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4 bg-black/80 backdrop-blur-md font-sans"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="relative w-full max-w-2xl rounded-xl border border-[#1B241F] bg-[#0B0D0C] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Input Bar */}
            <div className="relative flex items-center border-b border-[#1B241F] px-4 py-3 bg-[#080A09]">
              <Search className="w-4 h-4 text-[#22C55E] mr-3 shrink-0" aria-hidden="true" />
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
                className="w-full bg-transparent text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="flex h-6 w-6 items-center justify-center rounded text-zinc-500 hover:text-zinc-300 ml-2 cursor-pointer"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Category Filter Chips */}
            <div className="flex items-center gap-1.5 px-4 py-2 border-b border-[#141A17] bg-[#080A09]/70 overflow-x-auto">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'API Reference', label: 'API Reference' },
                  { key: 'SDKs & Tools', label: 'SDK & CLI' },
                  { key: 'Guides', label: 'Guides' },
                  { key: 'Dev Tools', label: 'Dev Tools' },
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
                      ? 'bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/30'
                      : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Results List */}
            <div
              id="search-results-list"
              role="listbox"
              className="max-h-96 overflow-y-auto p-2 space-y-1 scrollbar-thin"
            >
              {filteredResults.length === 0 ? (
                <div className="py-10 text-center text-xs text-zinc-500">
                  No results found for &ldquo;<span className="text-zinc-300">{query}</span>&rdquo;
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
                        'flex items-center justify-between rounded-lg p-2.5 cursor-pointer text-xs transition-colors',
                        isSelected
                          ? 'bg-[#111513] text-zinc-100 border border-[#22C55E]/40'
                          : 'text-zinc-400 hover:bg-[#080A09] border border-transparent'
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={clsx(
                            'flex h-7 w-7 items-center justify-center rounded-md shrink-0',
                            isSelected
                              ? 'bg-[#22C55E]/15 text-[#22C55E]'
                              : 'bg-zinc-900 text-zinc-500'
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
                            <span className="font-semibold text-zinc-100 truncate">
                              {item.heading ? `${item.title} -> ${item.heading}` : item.title}
                            </span>
                            {item.apiMethod && (
                              <span className="font-mono rounded bg-blue-950/40 border border-blue-500/30 px-1.5 py-0.5 text-[9px] text-blue-400 font-bold uppercase leading-none">
                                {item.apiMethod}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                            {item.description || item.category}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-3">
                        <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-mono">
                          {item.category}
                        </span>
                        {isSelected && (
                          <CornerDownLeft className="w-3.5 h-3.5 text-[#22C55E]" aria-hidden="true" />
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Shortcuts & llms.txt */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1B241F] bg-[#080A09] px-4 py-2.5 text-[11px] text-zinc-500">
              <div className="flex items-center gap-3">
                <span>
                  <kbd className="font-mono rounded border border-[#1B241F] bg-[#0B0D0C] px-1.5 py-0.5 text-[10px]">
                    ↑↓
                  </kbd>{' '}
                  navigate
                </span>
                <span>
                  <kbd className="font-mono rounded border border-[#1B241F] bg-[#0B0D0C] px-1.5 py-0.5 text-[10px]">
                    ↵
                  </kbd>{' '}
                  open
                </span>
                <span>
                  <kbd className="font-mono rounded border border-[#1B241F] bg-[#0B0D0C] px-1.5 py-0.5 text-[10px]">
                    esc
                  </kbd>{' '}
                  close
                </span>
              </div>

              <a
                href={`${DOCS_BASE_PATH}/llms-full.txt`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 font-mono text-[11px] text-zinc-400 hover:text-[#22C55E] transition-colors"
              >
                <FileText className="w-3 h-3 text-[#22C55E]" />
                <span>Open llms-full.txt</span>
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
