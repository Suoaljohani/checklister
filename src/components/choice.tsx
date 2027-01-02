"use client";

import { useId, useRef } from "react";
import { motion } from "motion/react";
import { cx } from "@/lib/utils";
import { EASE } from "./motion";

/** One choice out of a few, with a marker that slides to the chosen one. Arrow keys move the choice. */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: { value: T; ar: string; en: string; mark?: React.ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  const id = useId();
  const list = useRef<HTMLDivElement>(null);

  function onKeyDown(e: React.KeyboardEvent) {
    // Right to left: the next option sits to the left.
    const step = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const at = options.findIndex((o) => o.value === value);
    const to = (at + step + options.length) % options.length;
    onChange(options[to].value);
    list.current?.querySelectorAll<HTMLElement>("[role=radio]")[to]?.focus();
  }

  return (
    <div ref={list} role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className={cx("flex rounded-[24px] rounded-ss-[8px] bg-surface shadow-[inset_0_0_0_1px_rgba(255,255,255,.55),inset_0_2px_6px_-2px_rgba(6,50,92,.28)] p-1", className)}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cx("tap focus-ring relative min-h-[46px] min-w-0 flex-1 rounded-[20px] rounded-ss-[6px] px-2 leading-tight", on ? "text-white" : "text-ink-2")}
          >
            {on && (
              <motion.span
                layoutId={id}
                className="absolute inset-0 rounded-[20px] rounded-ss-[6px] bg-blue shadow-[0_8px_16px_-9px_rgba(11,95,158,.9)]"
                transition={{ duration: 0.3, ease: EASE }}
              />
            )}
            <span className="relative flex items-center justify-center gap-1.5 text-[15px] font-bold">
              {o.ar}
              {o.mark}
            </span>
            <span lang="en" className="en relative block text-[12px]" style={{ textAlign: "center" }}>
              {o.en}
            </span>
          </button>
        );
      })}
    </div>
  );
}
