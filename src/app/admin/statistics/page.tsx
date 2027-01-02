"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { Bi } from "@/components/bi";
import { Choice } from "@/components/choice";
import { Counter } from "@/components/counter";
import { EASE, Rise } from "@/components/motion";
import type { NurseStats, Statistics } from "@/lib/statistics";
import { currentMonth, cx, monthName, monthNames, zoned } from "@/lib/utils";
import { Empty, LiveTag, LoadError, Page } from "../ui";
import { useData } from "../use-data";

const ALL = "all";
const SHOW = [
  { value: "all", ar: "الكل", en: "All staff" },
  { value: "checked", ar: "شيّكوا", en: "Checked" },
  { value: "none", ar: "لم يشيّكوا", en: "Not checked" },
] as const;
type Show = (typeof SHOW)[number]["value"];

const countIn = (n: NurseStats, period: string) => (period === ALL ? n.total : (n.months[period] ?? 0));

export default function StatisticsPage() {
  const { data, error } = useData<Statistics>("/api/admin/statistics", 5_000);
  const [period, setPeriod] = useState(currentMonth());
  const [show, setShow] = useState<Show>("all");

  const ranked = (data?.nurses ?? [])
    .map((n) => ({ n, count: countIn(n, period) }))
    // A closed account is listed only for periods in which it has checks.
    .filter((r) => r.n.active || r.count > 0)
    .sort((a, b) => b.count - a.count || a.n.name.localeCompare(b.n.name));
  const checked = ranked.filter((r) => r.count > 0).length;
  const unlinked = (data?.unlinked ?? []).map((n) => ({ n, count: countIn(n, period) })).filter((r) => r.count > 0);
  const total = [...ranked, ...unlinked].reduce((s, r) => s + r.count, 0);
  const most = Math.max(1, ...ranked.map((r) => r.count));
  const rows = ranked.filter((r) => show === "all" || (show === "checked") === r.count > 0);

  return (
    <Page ar="الإحصائيات" en="Checks by each nurse" status={<LiveTag error={error} />}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-7">
        {/* Filters and totals stay in view while the names scroll past. */}
        <Rise className="glass grid gap-4 self-start p-5 lg:sticky lg:top-24">
          <select className="field sm" value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="الشهر · Month">
            {(data?.months ?? [period]).toReversed().map((m) => (
              <option key={m} value={m}>
                {monthNames(m)}
              </option>
            ))}
            <option value={ALL}>منذ بداية المنصة · Since the start</option>
          </select>
          <dl className="grid grid-cols-3 gap-x-3 gap-y-5 lg:grid-cols-2">
            <Total ar="التشييكات" en="Checks" value={data && total} id="total" large />
            <Total ar="شيّكوا" en="Checked" value={data && checked} id="checked" />
            <Total ar="لم يشيّكوا" en="Not checked" value={data && ranked.length - checked} id="none" />
          </dl>
          <Choice label="عرض" options={[...SHOW]} value={show} onChange={setShow} />
        </Rise>

        <div>
          {error && !data && <LoadError />}
          {!data && !error && <div className="skeleton h-96" />}
          {data && rows.length === 0 && <Empty ar="لا يوجد أحد هنا" en="Nobody here" />}
          {data && rows.length > 0 && (
            <ul className="glass px-3 py-1.5 sm:px-4">
              {rows.map((r) => (
                <Nurse key={r.n.id} n={r.n} count={r.count} most={most} data={data} period={period} />
              ))}
            </ul>
          )}

          {unlinked.length > 0 && show !== "none" && (
            <section className="mt-8">
              <h2 className="section-title">
                <Bi ar="بدون حساب موظف" en="No staff account" />
              </h2>
              <p className="hint mb-3">تشييكات كُتب فيها الاسم يدويًا ولا تطابق أي حساب، فلم تُحسب لأي موظف.</p>
              <ul className="glass px-5 py-1.5">
                {unlinked.map((r) => (
                  <li key={r.n.id} className="flex min-h-12 items-center justify-between gap-3 border-t border-line text-[15.5px] first:border-t-0">
                    <bdi className="min-w-0 truncate">{r.n.name || "—"}</bdi>
                    <span className="num font-bold">{r.count}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </Page>
  );
}

function Total({ ar, en, value, id, large }: { ar: string; en: string; value: number | null; id: string; large?: boolean }) {
  return (
    <div className={cx("flex flex-col-reverse justify-end", large && "lg:col-span-2")}>
      <dt className="mt-1 text-[14px] leading-snug text-ink-2">
        <span className="block font-semibold">{ar}</span>
        <span lang="en" className="en block text-[13px]">
          {en}
        </span>
      </dt>
      <dd className={cx("num text-[32px] font-bold leading-none", large && "lg:text-[60px]")} data-testid={`tile-${id}`}>
        {value === null ? "–" : <Counter value={value} />}
      </dd>
    </div>
  );
}

function Nurse({ n, count, most, data, period }: { n: NurseStats; count: number; most: number; data: Statistics; period: string }) {
  const [open, setOpen] = useState(false);
  return (
    <motion.li layout="position" transition={{ duration: 0.36, ease: EASE }} className="border-t border-line first:border-t-0" data-testid="nurse">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="tap focus-ring w-full rounded-[18px] px-2 py-3 text-start">
        <span className="flex items-center gap-3">
          <span className="min-w-0 flex-1 leading-snug">
            <bdi className="block truncate text-[16px] font-bold">{n.name}</bdi>
            <span className="block truncate text-[14px] text-ink-2">
              <span className="num">{n.no}</span>
              {n.name_ar && <span className="ms-2">{n.name_ar}</span>}
              {!n.active && <span className="ms-2 font-semibold text-warn">حساب موقوف</span>}
            </span>
          </span>
          {count === 0 && <span className="tag shrink-0 bg-[#fff0cf] text-warn">لم يشيّك</span>}
          {/* Remounts when the number changes, so a new check is noticed. */}
          <motion.span
            key={`${period}-${count}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="num min-w-9 shrink-0 text-center text-[22px] font-bold"
            data-testid="count"
          >
            {count}
          </motion.span>
          <ChevronDown className={cx("h-5 w-5 shrink-0 text-ink-3 transition-transform duration-200", open && "rotate-180")} />
        </span>
        <span className="mt-2.5 block h-2 rounded-full bg-blue/10" aria-hidden>
          <span className="block h-full origin-right rounded-e-[4px] bg-teal transition-transform duration-500 ease-(--ease-out)" style={{ transform: `scaleX(${count / most})` }} />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: EASE }}
            className="overflow-hidden"
          >
            <Details n={n} data={data} period={period} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

function Details({ n, data, period }: { n: NurseStats; data: Statistics; period: string }) {
  const sums: Record<string, number> = {};
  for (const [m, counts] of Object.entries(n.checklists))
    if (period === ALL || m === period) for (const [id, k] of Object.entries(counts)) sums[id] = (sums[id] ?? 0) + k;
  const lists = Object.entries(sums).sort((a, b) => b[1] - a[1]);
  const last = n.last_at ? zoned(n.last_at) : null;
  const nameOf = (id: string) => data.checklist_names[id];
  return (
    <div className="cell mx-1 mb-4 grid gap-6 bg-white/70 p-4 sm:grid-cols-2">
      <Table
        title={<Bi ar="كل شهر" en="By month" />}
        rows={data.months.toReversed().map((m) => ({ id: m, ar: monthName(m, "ar"), en: monthName(m, "en"), value: n.months[m] ?? 0 }))}
        total={n.total}
      />
      <div>
        {lists.length > 0 ? (
          <Table
            title={<Bi ar={period === ALL ? "القوائم منذ البداية" : `القوائم في ${monthName(period, "ar")}`} en="Checklists" />}
            rows={lists.map(([id, value]) => ({ id, ar: nameOf(id) ? nameOf(id).ar || nameOf(id).en : "قائمة محذوفة", en: nameOf(id)?.ar ? nameOf(id).en : "", value }))}
          />
        ) : (
          <p className="text-[15px] text-ink-2">
            <Bi ar="لا توجد تشييكات في هذه الفترة" en="No checks in this period" className="justify-start!" />
          </p>
        )}
        <p className="mt-4 text-[14px] text-ink-2">
          آخر تشييك <span className="num font-bold text-ink">{last ? `${last.date} ${last.clock}` : "—"}</span>
        </p>
      </div>
    </div>
  );
}

function Table({ title, rows, total }: { title: React.ReactNode; rows: { id: string; ar: string; en: string; value: number }[]; total?: number }) {
  return (
    <table className="w-full self-start text-[14.5px]">
      <caption className="pb-1.5 text-start font-bold">{title}</caption>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id} className="border-t border-line">
            <th scope="row" className="py-1.5 pe-3 text-start font-normal leading-snug">
              {r.ar}
              {r.en && (
                <span lang="en" className="en block text-[13px] text-ink-2">
                  {r.en}
                </span>
              )}
            </th>
            <td className="num py-1.5 text-end font-bold">{r.value}</td>
          </tr>
        ))}
        {total !== undefined && (
          <tr className="border-t-2 border-line">
            <th scope="row" className="py-2 pe-3 text-start font-bold">
              <Bi ar="المجموع" en="Total" />
            </th>
            <td className="num py-2 text-end text-[16px] font-bold">{total}</td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
