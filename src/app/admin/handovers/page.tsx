"use client";

import { useState } from "react";
import { ArrowLeft, Check, TriangleAlert } from "lucide-react";
import { Choice } from "@/components/choice";
import { Rise } from "@/components/motion";
import type { HandoverRecord } from "@/lib/handover";
import { currentMonth, cx, zoned } from "@/lib/utils";
import { Empty, LoadError, MonthStep, Page, SearchField } from "../ui";
import { useData } from "../use-data";

const SHOW = [
  { value: "all", ar: "الكل", en: "All" },
  { value: "complete", ar: "مكتمل", en: "Complete" },
  { value: "incomplete", ar: "لم يكتمل", en: "Not completed" },
] as const;

export default function HandoversPage() {
  const [month, setMonth] = useState(currentMonth());
  const [show, setShow] = useState<(typeof SHOW)[number]["value"]>("all");
  const [q, setQ] = useState("");
  const { data, error } = useData<HandoverRecord[]>(`/api/admin/handovers?month=${month}`, 15_000);
  const find = q.trim().toLowerCase();
  const rows = (data ?? []).filter((r) => (show === "all" || r.status === show) && (!find || `${r.out_name} ${r.in_name} ${r.department_name}`.toLowerCase().includes(find)));
  const complete = data?.filter((r) => r.status === "complete").length;

  return (
    <Page
      ar="تسليم الشفتات"
      en="Shift endorsements"
      status={
        complete !== undefined && (
          <p className="text-[16px] font-semibold text-ink-2" role="status">
            <span className="num text-[22px] font-bold text-ink">{complete}</span> تسليم مكتمل
          </p>
        )
      }
    >
      <div className="glass mb-5 grid items-center gap-2.5 p-3 sm:grid-cols-2 sm:p-4 xl:grid-cols-[1fr_1.2fr_1fr]">
        <MonthStep value={month} onChange={setMonth} />
        <Choice label="الحالة" options={[...SHOW]} value={show} onChange={setShow} className="max-xl:order-last max-xl:sm:col-span-2" />
        <SearchField value={q} onChange={setQ} placeholder="ابحث باسم ممرض أو غرفة" />
      </div>
      {error && !data && <LoadError>تعذّر تحميل التسليمات. إذا كانت الخدمة جديدة فقد يلزم تحديث قاعدة البيانات رقم 0009.</LoadError>}
      {!data && !error && <div className="skeleton h-64" />}
      {data && !rows.length && <Empty ar="لا توجد تسليمات هنا" en="No endorsements here yet" />}
      <ul className="grid gap-3 xl:grid-cols-2">
        {rows.map((r, i) => (
          <li key={r.id}>
            <Rise i={i}>
              <Handover r={r} />
            </Rise>
          </li>
        ))}
      </ul>
    </Page>
  );
}

function Handover({ r }: { r: HandoverRecord }) {
  const at = zoned(r.at);
  const ok = r.status === "complete";
  return (
    <article className="glass p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-[15.5px] font-bold">
          <bdi>{r.department_name}</bdi>
        </p>
        <span className={cx("tag shrink-0", ok ? "bg-green-soft text-green" : "bg-warn-soft text-warn")}>
          {ok ? <Check className="h-4 w-4" strokeWidth={2.6} /> : <TriangleAlert className="h-4 w-4" />}
          {ok ? "مكتمل" : "لم يكتمل"}
        </span>
      </div>
      {/* Two petals pointing at each other: who handed over, and who received. */}
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_28px_minmax(0,1fr)] items-center gap-1">
        <Person role="سلّم" name={r.out_name} no={r.out_no} shift={r.from} className="rounded-[24px] rounded-ee-[7px]" />
        <ArrowLeft className="mx-auto h-5 w-5 text-sky" strokeWidth={2.2} aria-hidden />
        <Person role="استلم" name={r.in_name} no={r.in_no} shift={r.to} className="rounded-[24px] rounded-es-[7px]" />
      </div>
      <p className="mt-3 text-[14.5px] text-ink-2">
        {at.dayAr}{" "}
        <span className="num">
          {at.date} {at.clock}
        </span>
      </p>
    </article>
  );
}

function Person({ role, name, no, shift, className }: { role: string; name: string; no: string; shift: string; className: string }) {
  return (
    <div className={cx("min-h-[92px] bg-white/20 px-4 py-3 leading-snug", className)}>
      <p className="text-[13.5px] text-ink-2">
        {role} <span className="num font-bold text-sky">{shift}</span>
      </p>
      <p className="text-[15.5px] font-bold">
        <bdi>{name || "—"}</bdi>
      </p>
      {no && <p className="num text-[13.5px] text-ink-2">{no}</p>}
    </div>
  );
}
