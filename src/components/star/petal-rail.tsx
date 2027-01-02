"use client";

import Link from "next/link";
import { ViewTransition } from "react";
import { Drop } from "@/components/drop";
import { fullName, progress, type Dep } from "@/lib/departments";
import { cx } from "@/lib/utils";

/** The star's petals lined up along the edge of a phone: move between departments without going home. */
export function PetalRail({ departments, current }: { departments: Dep[]; current: string }) {
  return (
    <ViewTransition name="rail" share="still" enter="fade" exit="fade" default="none">
      <nav aria-label="الأقسام" className="sticky top-[calc(var(--safe-t)+70px)] flex flex-col items-center gap-1 self-start">
        {departments.map((d) => {
          const here = d.slug === current;
          const petal = (
            <span className={cx("grid h-[52px] w-[48px] place-items-center rounded-[24px] rounded-ss-[7px]", here && "bg-white shadow-[0_10px_20px_-10px_rgba(15,76,124,.55)]")}>
              <Drop value={progress(d)} size={23} />
            </span>
          );
          return (
            <Link
              key={d.id}
              href={`/d/${d.slug}`}
              replace
              aria-current={here ? "page" : undefined}
              aria-label={`${fullName(d)}، اكتمل ${d.done} من ${d.count}`}
              className="tap focus-ring rounded-[24px]"
            >
              {here ? (
                <ViewTransition name="rail-here" share="morph" default="none">
                  {petal}
                </ViewTransition>
              ) : (
                petal
              )}
            </Link>
          );
        })}
      </nav>
    </ViewTransition>
  );
}
