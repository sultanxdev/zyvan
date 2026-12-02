'use client';

import React, { useId, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import clsx from 'clsx';

interface TabProps {
  label: string;
  children: React.ReactNode;
}

export function Tab({ children }: TabProps) {
  return <div>{children}</div>;
}

interface TabsProps {
  children: React.ReactNode;
  defaultIndex?: number;
}

export function Tabs({ children, defaultIndex = 0 }: TabsProps) {
  const tabs = React.Children.toArray(children).filter(
    (child): child is React.ReactElement<TabProps> => React.isValidElement(child)
  );

  const [activeIndex, setActiveIndex] = useState(defaultIndex);
  const tabGroupId = useId();

  if (tabs.length === 0) return null;

  return (
    <div className="my-6 rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] overflow-hidden font-sans shadow-sm">
      <div
        className="flex items-center gap-1 border-b border-[var(--t-border)] bg-[var(--t-bg)] px-3 py-2 overflow-x-auto"
        role="tablist"
      >
        {tabs.map((tab, idx) => {
          const isActive = idx === activeIndex;
          const label = tab.props.label || `Tab ${idx + 1}`;

          return (
            <button
              key={`${label}-${idx}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveIndex(idx)}
              className={clsx(
                'relative px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--t-green)] cursor-pointer',
                isActive ? 'text-[var(--t-heading)] font-semibold' : 'text-[var(--t-muted)] hover:text-[var(--t-text)]'
              )}
            >
              {isActive && (
                <motion.div
                  layoutId={`activeTabBadge-${tabGroupId}`}
                  className="absolute inset-0 rounded-md bg-[var(--t-active-bg)] border border-[var(--t-active-border)]"
                  transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                />
              )}
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeIndex}
          initial={{ opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -3 }}
          transition={{ duration: 0.14 }}
          className="p-4"
          role="tabpanel"
        >
          {tabs[activeIndex]}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
