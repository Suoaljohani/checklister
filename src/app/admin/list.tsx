"use client";

import { AnimatePresence, motion } from "motion/react";
import { EASE } from "@/components/motion";
import { cx } from "@/lib/utils";

/** A list of glass rows that slide to their new place when one is added, moved or removed. */
export function List({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <ul className={cx("grid gap-3", className)}>
      <AnimatePresence initial={false}>{children}</AnimatePresence>
    </ul>
  );
}

export function Row({ off, className, children }: { /** Hidden from staff, or switched off. */ off?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.16 } }}
      transition={{ duration: 0.34, ease: EASE }}
      className={cx("glass", off && "[&_[data-dim]]:opacity-65", className)}
    >
      {children}
    </motion.li>
  );
}

/** The petal at the start of a row, with an icon or a letter on it. */
export function RowMark({ children }: { children: React.ReactNode }) {
  return (
    <span data-dim className="petal-shape grid h-12 w-12 shrink-0 place-items-center bg-white/90 text-[19px] font-bold text-blue shadow-[0_10px_18px_-12px_rgba(15,76,124,.7)] [--r:20px] [--tight:6px]">
      {children}
    </span>
  );
}
