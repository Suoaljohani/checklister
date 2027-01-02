"use client";

import { useEffect } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { EASE } from "./motion";

/** A total that counts up to its value, and on from there when the value changes. */
export function Counter({ value, suffix = "" }: { value: number; suffix?: string }) {
  const count = useMotionValue(0);
  const text = useTransform(count, (v) => `${Math.round(v).toLocaleString("en-US")}${suffix}`);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) {
      count.set(value);
      return;
    }
    const run = animate(count, value, { duration: 0.9, ease: EASE });
    return () => run.stop();
  }, [value, count, reduce]);
  return <motion.span>{text}</motion.span>;
}
