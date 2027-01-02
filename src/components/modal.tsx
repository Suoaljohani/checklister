"use client";

import { useEffect, useId, useRef } from "react";
import { AnimatePresence, motion, useDragControls, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { cx } from "@/lib/utils";
import { EASE_DRAWER } from "./motion";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** A sheet from the bottom on phones, a centred dialog on larger screens. */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  wide,
  required,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
  /** Can only be left through its own buttons: no close button, no swipe. */
  required?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  const drag = useDragControls();
  const reduce = useReducedMotion();
  const titleId = useId();

  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    // Keep a field that focused itself; otherwise start at the dialog, so its title is read first.
    if (!panel.current?.contains(before)) panel.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close.current();
      if (e.key !== "Tab" || !panel.current) return;
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null);
      const first = items[0];
      const last = items.at(-1);
      const at = document.activeElement;
      if (!first || !last) return e.preventDefault();
      if (e.shiftKey ? at === first || at === panel.current : at === last) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      before?.focus?.({ preventScroll: true });
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            className="absolute inset-0 bg-[#0a3a66]/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.18 } }}
            transition={{ duration: 0.28 }}
            onClick={onClose}
            aria-hidden
          />
          <motion.div
            ref={panel}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className={cx(
              "glass-strong flex max-h-[92dvh] w-full flex-col outline-none [--r:34px] max-sm:rounded-b-none",
              wide ? "max-w-3xl" : "max-w-lg",
            )}
            initial={reduce ? { opacity: 0 } : { y: 72, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: reduce ? 0 : 56, opacity: 0, transition: { duration: 0.2, ease: EASE_DRAWER } }}
            transition={{ duration: 0.42, ease: EASE_DRAWER }}
            drag={required ? false : "y"}
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.9 }}
            onDragEnd={(_, info) => (info.offset.y > 120 || info.velocity.y > 500) && onClose()}
          >
            <div
              className={cx("relative flex items-center justify-between gap-4 px-5 pb-3 pt-5", !required && "max-sm:touch-none")}
              onPointerDown={(e) => !required && e.pointerType === "touch" && drag.start(e)}
            >
              {!required && <span className="absolute inset-x-0 top-2 mx-auto h-1 w-10 rounded-full bg-ink/20 sm:hidden" aria-hidden />}
              <h2 id={titleId} className="min-w-0 text-[19px] font-bold leading-snug">
                {title}
              </h2>
              {!required && (
                <button type="button" className="btn btn-ghost btn-sm btn-icon tap shrink-0" onPointerDown={(e) => e.stopPropagation()} onClick={onClose} aria-label="إغلاق">
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>
            <div className="scroll-thin overflow-y-auto overscroll-contain px-5 pb-5 pt-2 last:pb-(--safe-b)">{children}</div>
            {footer && <div className="flex justify-end gap-2 border-t border-line px-5 pb-(--safe-b) pt-4">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
