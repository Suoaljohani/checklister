"use client";

import { useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { ChartColumn, Table2 } from "lucide-react";
import { Bi } from "@/components/bi";
import { EASE } from "@/components/motion";
import type { Stats } from "@/lib/types";
import { cx } from "@/lib/utils";
import { IconButton } from "./ui";

type Day = Stats["trend"][number];

const HEIGHT = 172;
const GAP = 2;
const dayMonth = (date: string) => `${date.slice(8)}/${date.slice(5, 7)}`;
const weekday = (date: string) => new Intl.DateTimeFormat("ar", { weekday: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

/** A round number at or above the tallest bar, divisible by two so the middle line is whole as well. */
function ceiling(max: number) {
  const step = [2, 4, 10, 20, 40, 100, 200, 400, 1000].find((s) => max <= s * 4) ?? 2000;
  return Math.max(step, Math.ceil(max / step) * step);
}

/** Checks per day for the last two weeks, and how many of them had something out of range. */
export function Trend({ days }: { days?: Day[] }) {
  const [table, setTable] = useState(false);
  return (
    <section className="glass p-5 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="section-title">التشييكات في آخر 14 يومًا</h2>
          <p lang="en" className="en text-[14px] text-ink-2">
            Checks in the last 14 days
          </p>
        </div>
        <IconButton label={table ? "عرض الرسم" : "عرض الأرقام في جدول"} icon={table ? ChartColumn : Table2} onClick={() => setTable(!table)} />
      </div>
      {!days ? <div className="skeleton h-[236px]" /> : table ? <Numbers days={days} /> : <Bars days={days} />}
    </section>
  );
}

const Key = ({ color, ar, en }: { color: string; ar: string; en: string }) => (
  <span className="flex items-center gap-2 text-[14px] text-ink-2">
    <i className="h-3 w-3 rounded-[4px]" style={{ background: color }} />
    <Bi ar={ar} en={en} />
  </span>
);

function Bars({ days }: { days: Day[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.4 });
  const reduce = useReducedMotion();
  const [at, setAt] = useState<number | null>(null);
  const top = ceiling(Math.max(...days.map((d) => d.count)));
  const px = (n: number) => (n / top) * HEIGHT;
  const shown = at === null ? null : days[at];

  function onKeyDown(e: React.KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    setAt((i) => Math.min(days.length - 1, Math.max(0, (i ?? days.length) + step)));
  }

  return (
    <div ref={ref}>
      {/* Time runs left to right, as on every chart and paper sheet in the department. */}
      <div
        dir="ltr"
        role="group"
        tabIndex={0}
        aria-label="رسم التشييكات اليومية. استخدم السهمين لقراءة كل يوم"
        className="focus-ring relative rounded-2xl ps-8"
        onKeyDown={onKeyDown}
        onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}
        onBlur={() => setAt(null)}
      >
        {[1, 0.5, 0].map((f) => (
          <div key={f} className="pointer-events-none absolute inset-x-0 flex items-center gap-2" style={{ top: HEIGHT * (1 - f) + 22 }}>
            <span className="num w-6 -translate-y-px text-end text-[12px] text-ink-3">{top * f}</span>
            <span className="h-px flex-1 bg-line" />
          </div>
        ))}
        <div className="relative flex" style={{ height: HEIGHT + 30, paddingTop: 30 }}>
          {days.map((d, i) => {
            const flagged = px(d.flagged);
            const fine = px(d.count) - flagged;
            const grow = {
              initial: { scaleY: reduce ? 1 : 0 },
              animate: { scaleY: seen || reduce ? 1 : 0 },
              transition: { duration: 0.6, ease: EASE, delay: i * 0.03 },
            };
            return (
              <div key={d.date} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end" onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)}>
                <motion.div {...grow} className={cx("flex w-[62%] max-w-6 origin-bottom flex-col transition-opacity duration-150", at !== null && at !== i && "opacity-45")} style={{ gap: fine > 0 && flagged > 0 ? GAP : 0 }}>
                  {fine > 0 && <span className="rounded-t-[4px] bg-teal" style={{ height: Math.max(2, fine - (flagged > 0 ? GAP : 0)) }} />}
                  {flagged > 0 && <span className={cx("bg-danger", fine <= 0 && "rounded-t-[4px]")} style={{ height: Math.max(2, flagged) }} />}
                </motion.div>
              </div>
            );
          })}
        </div>
        {shown && at !== null && (
          <p
            dir="rtl"
            role="status"
            className={cx("glass-strong pointer-events-none absolute z-10 whitespace-nowrap px-3.5 py-2 text-[14px] leading-snug [--r:16px] [--tight:5px]", at > days.length / 2 ? "-translate-x-full" : "")}
            style={{ left: `calc(32px + (100% - 32px) * ${(at + (at > days.length / 2 ? 0 : 1)) / days.length})`, top: 30 }}
          >
            <span className="text-ink-2">
              {weekday(shown.date)} <span className="num">{dayMonth(shown.date)}</span>
            </span>
            <span className="block font-bold">
              <span className="num">{shown.count}</span> تشييك
            </span>
            {shown.flagged > 0 && (
              <span className="block font-semibold text-danger">
                <span className="num">{shown.flagged}</span> فيها ملاحظة
              </span>
            )}
          </p>
        )}
      </div>
      <div dir="ltr" className="mt-2 flex ps-8" aria-hidden>
        {days.map((d, i) => {
          const today = i === days.length - 1;
          return (
            <span key={d.date} className={cx("num min-w-0 flex-1 text-center text-[12px]", today ? "font-bold text-ink" : "text-ink-3")}>
              {today || i % 2 === 1 ? d.date.slice(8) : ""}
            </span>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1">
        <Key color="var(--teal)" ar="سليمة" en="In range" />
        <Key color="var(--danger)" ar="فيها ملاحظة" en="Flagged" />
      </div>
    </div>
  );
}

function Numbers({ days }: { days: Day[] }) {
  return (
    <div className="scroll-thin max-h-[262px] overflow-y-auto" tabIndex={0} role="group" aria-label="أرقام آخر 14 يومًا">
      <table className="w-full text-[15px]">
        <thead>
          <tr className="text-[14px] text-ink-2">
            <th className="pb-2 text-start font-semibold">
              <Bi ar="اليوم" en="Day" />
            </th>
            <th className="pb-2 text-end font-semibold">
              <Bi ar="التشييكات" en="Checks" />
            </th>
            <th className="pb-2 text-end font-semibold">
              <Bi ar="فيها ملاحظة" en="Flagged" />
            </th>
          </tr>
        </thead>
        <tbody>
          {days.toReversed().map((d) => (
            <tr key={d.date} className="border-t border-line">
              <td className="py-2">
                {weekday(d.date)} <span className="num text-ink-2">{dayMonth(d.date)}</span>
              </td>
              <td className="num py-2 text-end font-bold">{d.count}</td>
              <td className={cx("num py-2 text-end font-bold", d.flagged > 0 && "text-danger")}>{d.flagged}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
