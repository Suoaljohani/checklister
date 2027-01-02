import { Drop } from "@/components/drop";
import { SHIFT_NAMES, type ShiftStatus } from "@/lib/shifts";
import { cx, zoned } from "@/lib/utils";
import type { Block } from "./shift-rules";

const STATE = {
  done: { ar: "مكتمل", en: "Done", cls: "text-green" },
  open: { ar: "متاح الآن", en: "Open now", cls: "text-sky" },
  upcoming: { ar: "لم يبدأ", en: "Not started", cls: "text-ink-2" },
  missed: { ar: "فات وقته", en: "Missed", cls: "text-danger" },
} as const;

/** The day's shifts side by side, and the reason when nothing can be sent now. */
export function ShiftStrip({ statuses, block }: { statuses: ShiftStatus[]; block: Block | null }) {
  return (
    <section aria-label="الشفتات" className="glass p-3 sm:p-4">
      <ul className="flex gap-2">
        {statuses.map((s) => (
          <li
            key={s.code}
            aria-current={s.state === "open" ? "true" : undefined}
            className={cx("petal-shape flex min-w-0 flex-1 flex-col items-center px-1 pb-2.5 pt-3 text-center leading-tight [--r:22px] [--tight:7px]", s.state === "open" ? "bg-white shadow-[0_12px_22px_-14px_rgba(15,76,124,.6)]" : "bg-white/35")}
          >
            <Drop value={s.state === "done" ? 1 : 0} tone={s.state === "missed" ? "danger" : "blue"} size={22} />
            <span className="mt-1.5 text-[15px] font-bold">{SHIFT_NAMES[s.code].ar}</span>
            <span dir="ltr" className="num text-[12.5px] text-ink-2">
              {s.start}–{s.end}
            </span>
            <span className={cx("mt-1 text-[13px] font-semibold", STATE[s.state].cls)}>{STATE[s.state].ar}</span>
            <span lang="en" className="en text-[11.5px]">
              {STATE[s.state].en}
            </span>
            {s.by && (
              <span className="mt-0.5 max-w-full text-[12.5px] text-ink-2">
                <bdi className="block truncate">{s.by}</bdi>
                {s.at && <span className="num">{zoned(s.at).clock}</span>}
              </span>
            )}
          </li>
        ))}
      </ul>
      {block && (
        <p role="status" className="px-2 pb-1 pt-3 text-[15px] font-semibold leading-snug text-warn">
          {block.ar}
          <span lang="en" className="en block text-[13px]">
            {block.en}
          </span>
        </p>
      )}
    </section>
  );
}
