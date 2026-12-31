"use client";

import { useState } from "react";
import { ChevronDown, CircleCheck, CircleX, UserRoundCheck } from "lucide-react";
import type { EmployeeAccount as Account } from "@/lib/slots";
import type { Employee } from "@/lib/types";
import { currentMonth, cx, monthNames } from "@/lib/utils";
import { useData } from "./use-data";

/** Dashboard box: pick an employee, see what they checked and what they missed. */
export function EmployeeAccount() {
  const { data: staff } = useData<Employee[]>("/api/admin/employees");
  const [id, setId] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [open, setOpen] = useState("");
  const { data: loaded, error } = useData<Account>(id ? `/api/admin/account?employee=${encodeURIComponent(id)}&month=${month}` : null, 15000);
  // While another choice loads, never show the previous employee's numbers under the new name.
  const data = loaded?.employee_id === id && loaded.month === month ? loaded : null;
  const rows = data?.rows ?? [];
  const done = rows.reduce((s, r) => s + r.done, 0);
  const missed = rows.reduce((s, r) => s + (r.missed?.length ?? 0), 0);

  return (
    <section className="glass mt-4 p-4 sm:p-5" data-testid="account">
      <div className="mb-3 flex items-center gap-2">
        <UserRoundCheck className="h-5 w-5 text-sky" />
        <h2 className="text-[17px] font-semibold">إحصائية الموظف · Employee statistics</h2>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <select className="field sm" value={id} onChange={(e) => setId(e.target.value)} aria-label="Employee · الموظف">
          <option value="">اختر الموظف · Choose an employee</option>
          {staff?.filter((e) => e.active || e.id === id).map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
        <select className="field sm" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month · الشهر">
          {(loaded?.months ?? [currentMonth()]).toReversed().map((m) => (
            <option key={m} value={m}>
              {monthNames(m)}
            </option>
          ))}
          <option value="all">منذ بداية المنصة · Since the start</option>
        </select>
      </div>

      {error && id && <p className="mt-3 text-[14px] text-danger">تعذّر التحميل · Could not load</p>}
      {id && !data && !error && <div className="mt-4 h-28 animate-pulse rounded-2xl bg-white/[0.06]" />}
      {id && data && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Total icon={<CircleCheck className="h-5 w-5 text-green" />} label="شيّك · Checked" value={done} id="done" />
            <Total icon={<CircleX className="h-5 w-5 text-danger" />} label="ما شيّك · Not checked" value={missed} id="missed" />
          </div>
          <table className="mt-4 w-full text-[14px]">
            <thead>
              <tr className="text-[12px] text-ink-3">
                <th className="pb-2 text-left font-medium">القائمة · Checklist</th>
                <th className="w-16 pb-2 text-right font-medium">شيّك</th>
                <th className="w-20 pb-2 text-right font-medium">ما شيّك</th>
              </tr>
            </thead>
            {rows.map((r) => (
              <tbody key={r.id} className="border-t border-ink/10" data-testid="account-row">
                <tr>
                  <td className="py-2.5 pr-2 leading-snug">{r.title_en}</td>
                  <td className="num text-right font-semibold">{r.done}</td>
                  <td className="text-right">
                    {r.missed === null ? (
                      <span className="text-ink-3" title="Not a daily shift checklist">
                        —
                      </span>
                    ) : r.missed.length ? (
                      <button className="focus-ring num inline-flex items-center gap-1 rounded-lg px-1 py-1 font-semibold text-danger" onClick={() => setOpen(open === r.id ? "" : r.id)} aria-expanded={open === r.id}>
                        {r.missed.length} <ChevronDown className={cx("h-4 w-4 transition-transform", open === r.id && "rotate-180")} />
                      </button>
                    ) : (
                      <span className="num font-semibold">0</span>
                    )}
                  </td>
                </tr>
                {open === r.id && !!r.missed?.length && (
                  <tr>
                    <td colSpan={3} className="pb-3">
                      <span className="flex flex-wrap gap-1.5">
                        {r.missed.map((m) => (
                          <span key={m.date + m.code} className="num rounded-full bg-danger/10 px-2.5 py-1 text-[12px] font-semibold text-danger">
                            {m.date.slice(8)}/{m.date.slice(5, 7)} {m.code}
                          </span>
                        ))}
                      </span>
                    </td>
                  </tr>
                )}
              </tbody>
            ))}
          </table>
          {!rows.length && <p className="py-4 text-center text-[14px] text-ink-3">لا توجد تشييكات في هذه الفترة · Nothing in this period</p>}
          <p className="mt-3 text-[12px] leading-5 text-ink-3" dir="rtl">
            «ما شيّك» = شفت كان الموظف فيه على رأس العمل (سجّل فيه أي تشييك) ولم يشيّك أحد هذه القائمة.
            {!data.chosen && " لم تُحدَّد قوائم لهذا الموظف، فتظهر كلها. حدّدها من Staff ← تعديل."}
          </p>
        </>
      )}
    </section>
  );
}

function Total({ icon, label, value, id }: { icon: React.ReactNode; label: string; value: number; id: string }) {
  return (
    <div className="rounded-2xl bg-white/[0.06] p-3.5">
      <p className="flex items-center gap-2 text-[13px] text-ink-2">
        {icon} {label}
      </p>
      <p className="num mt-1.5 text-[30px] font-semibold leading-none" data-testid={`account-${id}`}>
        {value}
      </p>
    </div>
  );
}
