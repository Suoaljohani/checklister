"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronLeft, Lock } from "lucide-react";
import { Choice } from "@/components/choice";
import { Drop } from "@/components/drop";
import { FORWARD } from "@/components/page-motion";
import { SHIFT_CODES, SHIFT_NAMES, type ShiftStatus } from "@/lib/shifts";
import type { Checklist, Department, ShiftCode } from "@/lib/types";
import { cx, zoned } from "@/lib/utils";

export type DepartmentData = {
  department: Department;
  checklists: (Checklist & { shift_status?: ShiftStatus[] | null })[];
  doneToday: Record<string, number>;
};

type Row = { c: DepartmentData["checklists"][number]; state: ShiftStatus["state"] | "due"; ar: React.ReactNode; en: string };

/** Each checklist as it stands in one shift. Checklists without shifts count once a day, in every shift. */
function rowsFor(data: DepartmentData, code: ShiftCode | null): Row[] {
  return data.checklists.flatMap((c): Row[] => {
    if (!c.shift_status) {
      const done = (data.doneToday[c.id] ?? 0) > 0;
      return [{ c, state: done ? "done" : "due", ar: done ? "تم اليوم" : "لم يتم اليوم", en: done ? "Done today" : "Not done today" }];
    }
    const s = c.shift_status.find((x) => x.code === code);
    if (!s) return [];
    const at = s.at ? zoned(s.at).clock : "";
    const time = (t: string) => <span className="num font-semibold">{t}</span>;
    const text = {
      done: { ar: <><bdi>{s.by}</bdi>، {time(at)}</>, en: `Done ${at}` },
      open: { ar: <>متاح حتى {time(s.end)}</>, en: `Open until ${s.end}` },
      upcoming: { ar: <>يبدأ {time(s.start)}</>, en: `Starts ${s.start}` },
      missed: { ar: <>فات وقته، انتهى {time(s.end)}</>, en: `Missed, closed ${s.end}` },
    }[s.state];
    return [{ c, state: s.state, ...text }];
  });
}

/** The shift to open on: the one running now, otherwise the next one to start. */
function currentShift(data: DepartmentData): ShiftCode | null {
  const all = data.checklists.flatMap((c) => c.shift_status ?? []);
  return (all.find((s) => s.state === "open") ?? all.find((s) => s.state === "upcoming") ?? all.at(-1))?.code ?? null;
}

export function CheckList({ data }: { data: DepartmentData }) {
  const codes = useMemo(() => SHIFT_CODES.filter((k) => data.checklists.some((c) => c.shift_status?.some((s) => s.code === k))), [data]);
  const [picked, setPicked] = useState<ShiftCode | null>(null);
  const now = currentShift(data);
  const code = picked && codes.includes(picked) ? picked : now;
  const rows = rowsFor(data, code);
  const done = rows.filter((r) => r.state === "done").length;
  const { slug, name_ar, name_en } = data.department;

  return (
    <section className="glass p-4 sm:p-6" aria-labelledby="dept">
      <h1 id="dept" className="text-[clamp(22px,6.2vw,34px)] font-bold leading-[1.35]">
        {name_ar.trim() || name_en}
      </h1>
      {name_ar.trim() && (
        <p lang="en" className="en text-[14px] text-ink-2 sm:text-[16px]">
          {name_en}
        </p>
      )}
      {rows.length > 0 && (
        <p className="mt-1.5 text-[15px] text-ink-2">
          اكتمل <span className="num font-bold text-sky">{done}</span> من <span className="num font-bold text-ink">{rows.length}</span>
          {code && ` في شفت ${SHIFT_NAMES[code].ar}`}
        </p>
      )}

      {codes.length > 1 && code && (
        <Choice
          label="الشفت"
          className="mt-4"
          value={code}
          onChange={setPicked}
          options={codes.map((k) => ({
            value: k,
            ar: SHIFT_NAMES[k].ar,
            en: SHIFT_NAMES[k].en,
            mark: k === now && <span className={cx("h-1.5 w-1.5 rounded-full", k === code ? "bg-white" : "bg-blue")} title="الشفت الحالي" />,
          }))}
        />
      )}

      <ul className="mt-3 divide-y divide-line">
        {rows.map(({ c, state, ar, en }) => (
          <li key={c.id}>
            <Link
              href={`/d/${slug}/${c.id}`}
              transitionTypes={FORWARD}
              className="tap focus-ring -mx-2 flex min-h-[76px] items-center gap-3.5 rounded-[20px] rounded-ss-[6px] px-2 py-3"
            >
              <Drop value={state === "done" ? 1 : 0} tone={state === "missed" ? "danger" : "blue"} size={26} />
              <span className="min-w-0 flex-1 leading-snug">
                <span className="block text-[16px] font-bold sm:text-[17px]">{c.title_ar.trim() || c.title_en}</span>
                {c.title_ar.trim() && (
                  <span lang="en" className="en block text-[13px] text-ink-2">
                    {c.title_en}
                  </span>
                )}
                <span className={cx("mt-1 flex flex-wrap items-baseline gap-x-2 text-[14px]", state === "missed" ? "text-danger" : state === "open" ? "font-semibold text-sky" : "text-ink-2")}>
                  <span>{ar}</span>
                  <span lang="en" className="en text-[12.5px]">
                    {en}
                  </span>
                </span>
              </span>
              {c.locked && <Lock className="h-4 w-4 shrink-0 text-ink-3" aria-label="تحتاج كلمة مرورك" />}
              <ChevronLeft className="h-5 w-5 shrink-0 text-ink-3" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      {data.checklists.length === 0 && <p className="py-6 text-ink-2">لا توجد قوائم في هذا القسم بعد.</p>}
    </section>
  );
}
