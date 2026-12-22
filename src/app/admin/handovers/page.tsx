"use client";

import { useState } from "react";
import { ArrowRight, CircleCheck, TriangleAlert } from "lucide-react";
import type { HandoverRecord } from "@/lib/handover";
import { currentMonth, cx, zoned } from "@/lib/utils";
import { PageTitle, useData } from "../use-data";

export default function HandoversPage() {
  const [month, setMonth] = useState(currentMonth());
  const [only, setOnly] = useState<"all" | "complete" | "incomplete">("all");
  const [q, setQ] = useState("");
  const { data, error } = useData<HandoverRecord[]>(`/api/admin/handovers?month=${month}`, 15000);
  const rows = (data ?? []).filter(
    (r) => (only === "all" || r.status === only) && (!q || `${r.out_name} ${r.in_name} ${r.department_name}`.toLowerCase().includes(q.toLowerCase())),
  );
  const complete = (data ?? []).filter((r) => r.status === "complete").length;

  return (
    <div>
      <PageTitle title="Endorsements" sub={data ? `${complete} complete this month · تسليم واستلام الشفتات` : "تسليم واستلام الشفتات"} />
      <div className="glass mb-4 grid gap-3 p-3 sm:grid-cols-[auto_auto_1fr]">
        <input type="month" className="field sm" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="Month" />
        <select className="field sm" value={only} onChange={(e) => setOnly(e.target.value as typeof only)} aria-label="Status">
          <option value="all">All</option>
          <option value="complete">Complete</option>
          <option value="incomplete">Not completed</option>
        </select>
        <input className="field sm" placeholder="Search nurse or room" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {error && <p className="glass mb-4 p-4 text-[14px] text-danger">Could not load endorsements. If this service is new, database update 0009 may still be needed.</p>}
      <div className="flex flex-col gap-2.5">
        {rows.map((r) => {
          const z = zoned(r.at);
          const ok = r.status === "complete";
          return (
            <article key={r.id} className="glass flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
              <span className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-2xl", ok ? "bg-green/12 text-green" : "bg-warn/15 text-warn")}>
                {ok ? <CircleCheck className="h-5 w-5" /> : <TriangleAlert className="h-5 w-5" />}
              </span>
              <div className="min-w-[200px] flex-1">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  <Person name={r.out_name} no={r.out_no} />
                  <ArrowRight className="h-4 w-4 shrink-0 text-ink-3" aria-label="to" />
                  <Person name={r.in_name} no={r.in_no} />
                </p>
                <p className="mt-0.5 text-[13px] text-ink-3">
                  {r.department_name}
                  {!ok && " · Not completed · لم يكتمل"}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="num text-[14px] font-medium">
                  {z.date} · {z.time}
                </p>
                <p className="num text-[12px] text-ink-3">
                  {z.dayShort} · {r.from} → {r.to}
                </p>
              </div>
            </article>
          );
        })}
        {data && !rows.length && <p className="glass p-10 text-center text-ink-3">No endorsements here yet.</p>}
        {!data && !error && <div className="glass h-24 animate-pulse" />}
      </div>
    </div>
  );
}

function Person({ name, no }: { name: string; no: string }) {
  if (!name) return <span className="font-normal text-ink-3">—</span>;
  return (
    <span>
      {name}
      {no && <span className="num ml-1.5 text-[12px] font-normal text-ink-3">#{no}</span>}
    </span>
  );
}
