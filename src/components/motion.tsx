"use client";

import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react";

/** Same curves as --ease-out and --ease-drawer in globals.css. */
export const EASE = [0.16, 1, 0.3, 1] as const;
export const EASE_DRAWER = [0.32, 0.72, 0, 1] as const;

/** First appearance of a block: a short rise, later blocks follow closely behind. */
export function Rise({ i = 0, children, className, ...rest }: HTMLMotionProps<"div"> & { i?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: reduce ? 0 : 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: EASE, delay: Math.min(i, 7) * 0.04 }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
