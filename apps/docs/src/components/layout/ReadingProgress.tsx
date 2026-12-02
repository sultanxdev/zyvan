'use client';

import React from 'react';
import { motion, useScroll, useSpring } from 'motion/react';

export function ReadingProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      className="fixed top-14 left-0 right-0 h-[2px] bg-[#22C55E] origin-left z-30 pointer-events-none shadow-[0_0_8px_rgba(34,197,94,0.6)]"
      style={{ scaleX }}
    />
  );
}
