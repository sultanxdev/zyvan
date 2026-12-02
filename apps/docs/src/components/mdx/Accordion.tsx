'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import clsx from 'clsx';

interface AccordionProps {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export function Accordion({ title, defaultOpen = false, children }: AccordionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="my-3 rounded-xl border border-[#1B241F] bg-[#0B0D0C] overflow-hidden font-sans">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between p-4 text-left text-sm font-semibold text-zinc-200 hover:text-white hover:bg-[#111513] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22C55E] cursor-pointer"
      >
        <span>{title}</span>
        <ChevronDown
          className={clsx(
            'w-4 h-4 text-zinc-500 transition-transform duration-200',
            isOpen && 'rotate-180 text-[#22C55E]'
          )}
        />
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="border-t border-[#141A17] p-4 text-sm text-zinc-300 leading-relaxed space-y-2">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function AccordionGroup({ children }: { children: React.ReactNode }) {
  return <div className="my-6 space-y-2">{children}</div>;
}
