"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, CircleCheck, CircleX } from "lucide-react";
import { Bi } from "@/components/bi";
import { Counter } from "@/components/counter";
import { Drop } from "@/components/drop";
import { EASE } from "@/components/motion";
import type { EmployeeAccount as Account } from "@/lib/slots";
import type { Employee } from "@/lib/types";
import { currentMonth, cx, monthNames } from "@/lib/utils";
import { useData } from "./use-data";

type Row = Account["rows"][number];

/** Pick an employee, see what they checked and what was missed while they were on duty. */
export function EmployeeAccount() {
  const { data: staff } = useData<Employee[]>("/api/admin/employees");
  const [id, setId] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const { data: loaded, error } = useData<Account>(id ? `/api/admin/account?employee=${encodeURIComponent(id)}&month=${month}` : null, 15_000);
  // While another choice loads, never show the previous employee's numbers under the new name.
  const data = loaded?.employee_id === id && loaded.month === month ? loaded : null;

  return (
    <section className="glass self-start p-5 sm:p-6" data-testid="account">
      <h2 className="section-title">إحصائية الموظف</h2>
      <p lang="en" className="en text-[14px] text-ink-2">
        Employee statistics
      </p>
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
        <select className="field sm" value={id} onChange={(e) => setId(e.target.value)} aria-label="الموظف · Employee">
          <option value="">اختر الموظف · Choose an employee</option>
          {staff
            ?.filter((e) => e.active || e.id === id)
            .map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
        </select>
        <select className="field sm" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="الشهر · Month">
          {(loaded?.months ?? [currentMonth()]).toReversed().map((m) => (
            <option key={m} value={m}>
              {monthNames(m)}
            </option>
          ))}
          <option value="all">منذ بداية المنصة · Since the start</option>
        </select>
      </div>

      {!id && (
        <p className="hint mt-4">
          <Bi ar="اختر موظفًا لعرض ما شيّكه وما فاته" en="Pick someone to see their checks" className="justify-start!" />
        </p>
      )}
      {id && error && !data && (
        <p role="alert" className="mt-4 text-[15px] font-semibold text-danger">
          <Bi ar="تعذّر التحميل" en="Could not load" />
        </p>
      )}
      {id && !data && !error && <div className="skeleton mt-4 h-40" />}
      {data && <Summary data={data} />}
    </section>
  );
}

function Summary({ data }: { data: Account }) {
  const done = data.rows.reduce((n, r) => n + r.done, 0);
  const missed = data.rows.reduce((n, r) => n + (r.missed?.length ?? 0), 0);
  return (
    <>
      <div className="mt-5 flex items-center gap-4 sm:gap-6">
        <Drop value={done + missed ? done / (done + missed) : 0} size={58} />
        <dl className="grid flex-1 grid-cols-2 gap-3">
          <Total icon={<CircleCheck className="text-green" />} ar="شيّك" en="Checked" value={done} id="done" />
          <Total icon={<CircleX className="text-danger" />} ar="ما شيّك" en="Not checked" value={missed} id="missed" />
        </dl>
      </div>
      {data.rows.length > 0 ? (
        <ul className="mt-5">
          {data.rows.map((r) => (
            <AccountRow key={r.id} row={r} />
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-[15px] text-ink-2">
          <Bi ar="لا توجد تشييكات في هذه الفترة" en="Nothing in this period" />
        </p>
      )}
      <p className="hint mt-4">
        «ما شيّك» يعني شفتًا كان فيه الموظف على رأس العمل ولم يشيّك أحد هذه القائمة.
        {!data.chosen && " لم تُحدَّد قوائم لهذا الموظف، فتظهر كلها. تحدَّد من صفحة الموظفين."}
      </p>
    </>
  );
}

function Total({ icon, ar, en, value, id }: { icon: React.ReactNode; ar: string; en: string; value: number; id: string }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-[14px] text-ink-2 [&>svg]:h-[18px] [&>svg]:w-[18px]">
        {icon}
        <Bi ar={ar} en={en} className="justify-start!" />
      </dt>
      <dd className="num text-[34px] font-bold leading-tight" data-testid={`account-${id}`}>
        <Counter value={value} />
      </dd>
    </div>
  );
}

function AccountRow({ row }: { row: Row }) {
  const [open, setOpen] = useState(false);
  const missed = row.missed ?? [];
  return (
    <li className="border-t border-line" data-testid="account-row">
      <div className="flex min-h-[56px] items-center gap-3 py-2">
        <p className="min-w-0 flex-1 leading-snug">
          <span className="block text-[15px] font-semibold">{row.title_ar || row.title_en}</span>
          {row.title_ar && (
            <span lang="en" className="en block text-[13px] text-ink-2">
              {row.title_en}
            </span>
          )}
        </p>
        <span className="num w-9 shrink-0 text-center text-[17px] font-bold" aria-label={`شيّك ${row.done}`}>
          {row.done}
        </span>
        <span className="flex w-[68px] shrink-0 justify-end">
          {row.missed === null ? (
            <span className="w-full text-center text-ink-3" title="ليست قائمة يومية بالشفتات">
              —
            </span>
          ) : missed.length ? (
            <button
              className="chip tap focus-ring num w-full px-2! text-[16px]! text-danger!"
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              aria-label={`ما شيّك ${missed.length}، عرض الأيام`}
            >
              {missed.length}
              <ChevronDown className={cx("h-4 w-4 transition-transform duration-200", open && "rotate-180")} />
            </button>
          ) : (
            <span className="num w-full text-center text-[17px] font-bold text-ink-3">0</span>
          )}
        </span>
      </div>
      <AnimatePresence initial={false}>
        {open && missed.length > 0 && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.26, ease: EASE }}
            className="flex flex-wrap gap-1.5 overflow-hidden"
          >
            {missed.map((m) => (
              <li key={m.date + m.code} className="tag num mb-3 bg-danger-soft text-danger">
                {m.date.slice(8)}/{m.date.slice(5, 7)} {m.code}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  );
}
