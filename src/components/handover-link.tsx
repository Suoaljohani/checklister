"use client";

import Link from "next/link";
import { ArrowLeftRight, ChevronLeft } from "lucide-react";
import type { HandoverView } from "@/lib/handover";
import { useLive } from "@/lib/use-live";
import { cx } from "@/lib/utils";
import { Bi } from "./bi";
import { FORWARD } from "./page-motion";

/** Way into the shift endorsement. Shown only to signed-in staff, once the service is available. */
export function HandoverLink({ slug, compact, className }: { slug: string; compact?: boolean; className?: string }) {
  const { data } = useLive<{ signed_in: boolean; handover: HandoverView | null }>("/api/handover");
  if (!data?.signed_in) return null;
  const href = `/d/${slug}/handover`;
  if (compact)
    return (
      <Link href={href} transitionTypes={FORWARD} className={cx("btn btn-ghost tap w-full", className)}>
        <ArrowLeftRight className="h-5 w-5" /> <Bi ar="تسليم الشفت" en="Endorse the shift" />
      </Link>
    );
  const waiting = !!data.handover && !data.handover.completed_at;
  return (
    <Link href={href} transitionTypes={FORWARD} className={cx("glass tap focus-ring flex items-center gap-3.5 p-4 [--r:28px]", className)}>
      <span className="petal-shape grid h-12 w-12 shrink-0 place-items-center bg-white/80 text-blue [--r:19px] [--tight:6px]">
        <ArrowLeftRight className="h-6 w-6" strokeWidth={1.7} />
      </span>
      <span className="min-w-0 flex-1 leading-snug">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-[16px] font-bold">تسليم الشفت</span>
          <span lang="en" className="en text-[13px] text-ink-2">
            Shift endorsement
          </span>
        </span>
        <span className="block text-[14px] text-ink-2">{waiting ? "قيد التنفيذ، اضغط للمتابعة" : "تبادل الرمز مع زميلك"}</span>
      </span>
      {waiting && <span className="pulse-dot shrink-0" aria-hidden />}
      <ChevronLeft className="h-5 w-5 shrink-0 text-ink-3" />
    </Link>
  );
}
