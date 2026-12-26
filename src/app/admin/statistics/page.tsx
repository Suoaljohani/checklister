"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, CircleCheck, CircleMinus, ClipboardCheck } from "lucide-react";
import { EASE } from "@/components/motion";
import { Counter } from "@/components/ring";
import type { NurseStats, Statistics } from "@/lib/statistics";
import { currentMonth, cx, zoned } from "@/lib/utils";
import { PageTitle, useData } from "../use-data";

const ALL = "all";
type Show = "all" | "checked" | "none";

const monthName = (m: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}-01T00:00:00Z`));
const monthAr = (m: string) => monthName(m, "ar-u-ca-gregory-nu-latn");
const monthEn = (m: string) => monthName(m, "en-GB");

const countIn = (n: NurseStats, period: string) => (period === ALL ? n.total : (n.months[period] ?? 0));

export default function StatisticsPage() {
  const { data, error } = useData<Statistics>("/api/admin/statistics", 5000);
  const [period, setPeriod] = useState(currentMonth());
  const [show, setShow] = useState<Show>("all");
  const [open, setOpen] = useState<string | null>(null);

  const ranked = (data?.nurses ?? [])
    .map((n) => ({ n, count: countIn(n, period) }))
    // A closed account is listed only for periods in which it has checks.
    .filter((r) => r.n.active || r.count > 0)
    .sort((a, b) => b.count - a.count || a.n.name.localeCompare(b.n.name));
  const checked = ranked.filter((r) => r.count > 0).length;
  const none = ranked.length - checked;
  const unlinked = (data?.unlinked ?? []).map((n) => ({ n, count: countIn(n, period) })).filter((r) => r.count > 0);
  const total = [...ranked, ...unlinked].reduce((s, r) => s + r.count, 0);
  const max = Math.max(1, ...ranked.map((r) => r.count));
  const rows = ranked.filter((r) => show === "all" || (show === "checked") === r.count > 0);

  return (
    <div>
      <PageTitle title="Statistics · الإحصائيات" sub="عدد التشييكات لكل ممرض/ة · Checks by each nurse">
        <span className="glass flex items-center gap-2 px-3.5 py-2 text-[12px] font-semibold text-ink-2" style={{ borderRadius: 999 }}>
          <span className={cx("pulse-dot", error && "!bg-danger")} />
          {error ? "RECONNECTING" : "LIVE · مباشر"}
        </span>
      </PageTitle>

      <div className="glass mb-4 grid gap-3 p-3 sm:grid-cols-2">
        <select className="field sm" value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Month · الشهر">
          {(data?.months ?? [period]).toReversed().map((m) => (
            <option key={m} value={m}>
              {monthAr(m)} · {monthEn(m)}
            </option>
          ))}
          <option value={ALL}>منذ بداية المنصة · Since the start</option>
        </select>
        <select className="field sm" value={show} onChange={(e) => setShow(e.target.value as Show)} aria-label="Show · عرض">
          <option value="all">كل الموظفين · All staff</option>
          <option value="checked">شيّك · Checked</option>
          <option value="none">لم يشيّك · Not checked</option>
        </select>
      </div>

      <div className="mb-4 grid grid-cols-3 gap-2.5 sm:gap-4">
        <Tile icon={<ClipboardCheck className="text-sky" />} ar="التشييكات" en="Checks" value={data && total} id="total" />
        <Tile icon={<CircleCheck className="text-green" />} ar="شيّكوا" en="Checked" value={data && checked} id="checked" />
        <Tile icon={<CircleMinus className="text-warn" />} ar="لم يشيّكوا" en="Not checked" value={data && none} id="none" />
      </div>

      {!data && <div className="glass h-64 animate-pulse" />}
      {data && (
        <ul className="glass overflow-hidden p-1.5">
          {rows.map((r) => (
            <Row key={r.n.id} n={r.n} count={r.count} max={max} data={data} period={period} open={open === r.n.id} onToggle={() => setOpen(open === r.n.id ? null : r.n.id)} />
          ))}
          {!rows.length && <li className="p-8 text-center text-ink-3">لا يوجد أحد هنا · Nobody here</li>}
        </ul>
      )}

      {data && unlinked.length > 0 && show !== "none" && (
        <section className="mt-5">
          <h2 className="px-1 text-[15px] font-semibold">بدون حساب موظف · No staff account</h2>
          <p className="mb-2 px-1 text-[13px] text-ink-3" dir="rtl">
            تشييكات كُتب فيها الاسم يدوياً ولا تطابق أي حساب، فلم تُحسب لأي موظف.
          </p>
          <ul className="glass p-1.5">
            {unlinked.map((r) => (
              <li key={r.n.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-[14px]">
                <span className="min-w-0 truncate">{r.n.name || "—"}</span>
                <span className="num font-semibold">{r.count}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Tile({ icon, ar, en, value, id }: { icon: React.ReactNode; ar: string; en: string; value: number | null; id: string }) {
  return (
    <div className="glass p-3.5 sm:p-5">
      <span className="[&>svg]:h-5 [&>svg]:w-5">{icon}</span>
      <p className="num mt-2 text-[28px] font-semibold leading-none sm:text-[34px]" data-testid={`tile-${id}`}>
        {value === null ? "…" : <Counter value={value} />}
      </p>
      <p className="mt-2 text-[13px] font-medium leading-tight text-ink-2">{ar}</p>
      <p className="text-[12px] text-ink-3">{en}</p>
    </div>
  );
}

function Row({ n, count, max, data, period, open, onToggle }: { n: NurseStats; count: number; max: number; data: Statistics; period: string; open: boolean; onToggle: () => void }) {
  return (
    <motion.li layout="position" transition={{ duration: 0.4, ease: EASE }} className="border-b border-ink/5 last:border-0" data-testid="nurse">
      <button onClick={onToggle} aria-expanded={open} className="focus-ring w-full rounded-xl px-3 py-3 text-left transition-colors hover:bg-white/[0.05]">
        <span className="flex items-center gap-3">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold">{n.name}</span>
            <span className="block truncate text-[12px] text-ink-3">
              <span className="num">#{n.no}</span>
              {n.name_ar && ` · ${n.name_ar}`}
              {!n.active && " · حساب موقوف"}
            </span>
          </span>
          {count === 0 && (
            <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-warn/15 px-2.5 py-1 text-[12px] font-semibold text-warn">
              <CircleMinus className="h-3.5 w-3.5" /> لم يشيّك
            </span>
          )}
          {/* Remounts when the number changes, so a new check is noticed. */}
          <motion.span key={`${period}-${count}`} initial={{ scale: 1.35 }} animate={{ scale: 1 }} transition={{ duration: 0.5, ease: EASE }} className="num w-11 shrink-0 text-right text-[22px] font-semibold" data-testid="count">
            {count}
          </motion.span>
          <ChevronDown className={cx("h-4 w-4 shrink-0 text-ink-3 transition-transform", open && "rotate-180")} />
        </span>
        <span className="mt-2 block h-2 rounded-r bg-white/[0.07]" aria-hidden>
          <span className="block h-full rounded-r bg-sky transition-[width] duration-700" style={{ width: `${(count / max) * 100}%` }} />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="overflow-hidden">
            <Details n={n} data={data} period={period} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

function Details({ n, data, period }: { n: NurseStats; data: Statistics; period: string }) {
  const sums: Record<string, number> = {};
  for (const [m, c] of Object.entries(n.checklists)) if (period === ALL || m === period) for (const [id, k] of Object.entries(c)) sums[id] = (sums[id] ?? 0) + k;
  const lists = Object.entries(sums).sort((a, b) => b[1] - a[1]);
  const last = n.last_at ? zoned(n.last_at) : null;
  return (
    <div className="grid gap-4 px-3 pb-4 pt-1 sm:grid-cols-2">
      <Table title="كل شهر · By month" rows={data.months.toReversed().map((m) => [m, `${monthAr(m)} · ${monthEn(m)}`, n.months[m] ?? 0])} total={n.total} />
      <div>
        {lists.length > 0 ? (
          <Table
            title={`القوائم · Checklists (${period === ALL ? "منذ البداية" : monthAr(period)})`}
            rows={lists.map(([id, k]) => [id, data.checklist_names[id]?.en ?? "Deleted checklist · قائمة محذوفة", k])}
          />
        ) : (
          <p className="text-[13px] text-ink-3">لا توجد تشييكات في هذه الفترة · No checks in this period</p>
        )}
        <p className="mt-3 text-[13px] text-ink-3">
          آخر تشييك · Last check: <span className="num text-ink-2">{last ? `${last.date} · ${last.time}` : "—"}</span>
        </p>
      </div>
    </div>
  );
}

function Table({ title, rows, total }: { title: string; rows: [string, string, number][]; total?: number }) {
  return (
    <table className="w-full text-[13px]">
      <caption className="pb-1.5 text-left font-semibold text-ink-2">{title}</caption>
      <tbody>
        {rows.map(([k, label, v]) => (
          <tr key={k} className="border-t border-ink/5">
            <td className="py-1.5 pr-3 text-ink-2">{label}</td>
            <td className="num py-1.5 text-right font-semibold">{v}</td>
          </tr>
        ))}
        {total !== undefined && (
          <tr className="border-t border-ink/15">
            <td className="py-1.5 pr-3 font-semibold">المجموع · Total</td>
            <td className="num py-1.5 text-right font-semibold">{total}</td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
