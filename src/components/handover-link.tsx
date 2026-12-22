"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeftRight, ChevronRight } from "lucide-react";
import type { HandoverView } from "@/lib/handover";
import { cx } from "@/lib/utils";

/** Way into the shift endorsement. Shown only to signed-in staff, once the service is available. */
export function HandoverLink({ slug, compact, className }: { slug: string; compact?: boolean; className?: string }) {
  const [state, setState] = useState<{ h: HandoverView | null } | null>(null);
  useEffect(() => {
    fetch("/api/handover", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setState(j.signed_in ? { h: j.handover } : null))
      .catch(() => {});
  }, []);
  if (!state) return null;
  const waiting = state.h && !state.h.completed_at;
  if (compact)
    return (
      <Link href={`/d/${slug}/handover`} className={cx("btn btn-ghost w-full", className)}>
        <ArrowLeftRight className="h-4 w-4" /> Endorse the shift · تسليم الشفت
      </Link>
    );
  return (
    <Link href={`/d/${slug}/handover`} className={cx("glass glass-hover focus-ring flex items-center gap-4 p-4", className)}>
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-teal to-blue text-white">
        <ArrowLeftRight className="h-6 w-6" strokeWidth={1.7} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-semibold">Shift endorsement · تسليم الشفت</span>
        <span className="block text-[13px] text-ink-3">
          {waiting ? "In progress, tap to continue · قيد التنفيذ" : "Swap codes with the other nurse · تبادل الرمز مع الزميل"}
        </span>
      </span>
      {waiting && <span className="pulse-dot shrink-0" aria-hidden />}
      <ChevronRight className="h-5 w-5 shrink-0 text-ink-3" />
    </Link>
  );
}
