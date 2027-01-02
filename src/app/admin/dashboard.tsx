"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { Check, ChevronDown, X } from "lucide-react";
import { Bi } from "@/components/bi";
import { Counter } from "@/components/counter";
import { Drop } from "@/components/drop";
import { Icon } from "@/components/icon";
import { EASE, Rise } from "@/components/motion";
import { StarNav } from "@/components/star/star-nav";
import { DEPARTMENTS_URL, fullName, type Dep, type Departments } from "@/lib/departments";
import { counted } from "@/lib/arabic";
import type { Stats } from "@/lib/types";
import { cx, zoned } from "@/lib/utils";
import { EmployeeAccount } from "./employee-account";
import { Sparkline } from "./sparkline";
import { Trend } from "./trend";
import { LiveTag, Page } from "./ui";
import { useData } from "./use-data";

export function Dashboard() {
  const { data, error } = useData<Stats>("/api/admin/stats", 5_000);
  const { data: rooms } = useData<Departments>(DEPARTMENTS_URL, 15_000);
  const [slug, setSlug] = useState<string>();
  const departments = rooms?.departments ?? null;
  const picked = departments?.find((d) => d.slug === slug);

  return (
    <Page ar="الرئيسية" en="Dashboard" status={<LiveTag error={error} />}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-7">
        {/* First on phones, beside the numbers on large screens. */}
        <section className="lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start" aria-label="الأقسام اليوم">
          <StarNav
            departments={departments}
            current={slug}
            onPick={(s) => setSlug(s === slug ? undefined : s)}
            width="min(86vw, 480px)"
            className="mx-auto w-full max-w-[400px] lg:max-w-[480px]"
          />
          <p className="tag glass mx-auto mt-5 flex w-fit px-4 py-1.5 font-medium text-ink-2 [--r:20px] [--tight:6px] max-lg:hidden">
            <Bi ar="اضغط على قسم لعرض قوائمه" en="Pick a room to see its checklists" />
          </p>
        </section>

        <Totals data={data} />
        <Today rows={data?.per_checklist} picked={picked} onClear={() => setSlug(undefined)} />
      </div>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-5 lg:mt-7 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-7">
        <Trend days={data?.trend} />
        <TopStaff rows={data?.top_staff} />
        <Recent rows={data?.recent} />
        <EmployeeAccount />
      </div>
    </Page>
  );
}

/* ---------- Numbers ---------- */

function Totals({ data }: { data: Stats | null }) {
  const t = data?.totals;
  const day = data?.compliance_today;
  return (
    <Rise className="glass grid grid-cols-3 gap-y-5 p-5 sm:p-6 [--r:40px]">
      <div className="col-span-3 flex items-center gap-4 sm:gap-5">
        <Drop value={day?.expected ? day.done / day.expected : 0} size={68} />
        <div>
          <p className="num text-[46px] font-bold leading-none lg:text-[60px]">
            {day ? <Counter value={day.done} /> : "–"}
            <span className="text-[0.5em] text-ink-3">/{day?.expected ?? "–"}</span>
          </p>
          <p className="mt-1.5 text-[16px] font-bold leading-snug">
            <Bi ar="قائمة اكتملت اليوم" en="checklists done today" className="justify-start!" />
          </p>
        </div>
      </div>
      <Figure ar="اليوم" en="Today" value={t?.today} />
      <Figure ar="آخر 7 أيام" en="7 days" value={t?.week} />
      <Figure ar="هذا الشهر" en="Month" value={t?.month} />
      <p className={cx("cell col-span-3 flex min-h-12 items-center gap-2.5 px-4 py-2 text-[15px] font-semibold", t?.flagged_month ? "text-danger" : "text-green")}>
        {t?.flagged_month ? <X className="h-5 w-5 shrink-0" strokeWidth={2.4} /> : <Check className="h-5 w-5 shrink-0" strokeWidth={2.4} />}
        <Bi
          ar={t?.flagged_month ? `${counted(t.flagged_month, "تشييك واحد فيه ملاحظة", "تشييكان فيهما ملاحظة", "تشييكات فيها ملاحظة", "تشييكًا فيه ملاحظة")} هذا الشهر` : "لا ملاحظات هذا الشهر"}
          en={t?.flagged_month ? "flagged this month" : "Nothing flagged"}
          className="justify-start!"
        />
      </p>
    </Rise>
  );
}

function Figure({ ar, en, value }: { ar: string; en: string; value?: number }) {
  return (
    <div className="not-first:border-s not-first:border-line not-first:ps-4 [&:nth-child(2)]:border-s-0 [&:nth-child(2)]:ps-0">
      <p className="num text-[28px] font-bold leading-none sm:text-[32px]">{value === undefined ? "–" : <Counter value={value} />}</p>
      <p className="mt-1.5 text-[14px] leading-snug text-ink-2">
        <span className="block font-semibold">{ar}</span>
        <span lang="en" className="en block text-[13px]">
          {en}
        </span>
      </p>
    </div>
  );
}

const SHORT = 6;

/* ---------- Checklists, for the whole department or for the petal that was picked ---------- */

function Today({ rows, picked, onClear }: { rows?: Stats["per_checklist"]; picked?: Dep; onClear: () => void }) {
  const [all, setAll] = useState(false);
  // What is still open comes first.
  const list = rows?.filter((r) => !picked || r.department_id === picked.id).sort((a, b) => Number(a.done_today) - Number(b.done_today));
  const shown = all || picked ? list : list?.slice(0, SHORT);
  return (
    <section className="glass p-5 sm:p-6">
      <div className="mb-2 flex min-h-11 items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="section-title truncate">{picked ? fullName(picked) : "قوائم اليوم"}</h2>
          <p lang="en" className="en truncate text-[14px] text-ink-2">
            {picked ? picked.name_en : "Today's checklists"}
          </p>
        </div>
        {picked && (
          <button className="btn btn-ghost btn-sm tap shrink-0" onClick={onClear}>
            <Bi ar="كل الأقسام" en="All" />
          </button>
        )}
      </div>
      {!shown && <div className="skeleton h-64" />}
      <ul>
        <AnimatePresence initial={false} mode="popLayout">
          {shown?.map((r) => (
            <motion.li
              key={r.id}
              layout="position"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={{ duration: 0.3, ease: EASE }}
              className="flex items-center gap-3 border-t border-line py-3 first:border-t-0"
            >
              <Drop value={r.done_today ? 1 : 0} size={26} />
              <div className="min-w-0 flex-1 leading-snug">
                <p className="text-[15.5px] font-semibold">{r.title_ar || r.title_en}</p>
                {r.title_ar && (
                  <p lang="en" className="en text-[13px] text-ink-2">
                    {r.title_en}
                  </p>
                )}
                <p className="mt-0.5 text-[13.5px] text-ink-2">
                  {r.done_today ? <span className="font-semibold text-green">اكتملت اليوم</span> : <span className="font-semibold text-warn">لم تُشيَّك اليوم</span>}
                  {r.last_at && (
                    <>
                      ، آخرها <span className="num">{lastTime(r.last_at)}</span>
                    </>
                  )}
                </p>
              </div>
              <Sparkline row={r} className="max-sm:[&>svg]:w-16" />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {list?.length === 0 && <p className="py-8 text-center text-ink-2">لا توجد قوائم في هذا القسم</p>}
      {list && !picked && list.length > SHORT && (
        <button className="btn btn-ghost btn-sm tap mt-2 w-full" onClick={() => setAll(!all)} aria-expanded={all}>
          <Bi ar={all ? "عرض أقل" : `عرض كل القوائم (${list.length})`} en={all ? "Show less" : "Show all"} />
          <ChevronDown className={cx("h-4 w-4 transition-transform duration-200", all && "rotate-180")} />
        </button>
      )}
    </section>
  );
}

function lastTime(iso: string) {
  const at = zoned(iso);
  return at.dayKey === zoned(new Date()).dayKey ? at.clock : `${at.date.slice(0, 5)} ${at.clock}`;
}

/* ---------- People ---------- */

function TopStaff({ rows }: { rows?: Stats["top_staff"] }) {
  const ref = useRef<HTMLElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.4 });
  const most = rows?.[0]?.count ?? 1;
  return (
    <section ref={ref} className="glass p-5 sm:p-6">
      <h2 className="section-title">الأكثر تشييكًا هذا الشهر</h2>
      <p lang="en" className="en mb-5 text-[14px] text-ink-2">
        Most active this month
      </p>
      {!rows && <div className="skeleton h-48" />}
      <ol className="flex flex-col gap-4">
        {rows?.map((s, i) => (
          <li key={s.name}>
            <p className="flex items-baseline justify-between gap-3 text-[15.5px]">
              <bdi className="min-w-0 truncate font-semibold">{s.name}</bdi>
              <span className="num font-bold">{s.count}</span>
            </p>
            <span className="mt-1.5 block h-2.5 overflow-hidden rounded-full bg-white/45">
              <motion.span
                className="block h-full origin-right rounded-e-[4px] bg-teal"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: seen ? 1 : 0 }}
                transition={{ duration: 0.7, ease: EASE, delay: i * 0.06 }}
                style={{ width: `${(s.count / most) * 100}%` }}
              />
            </span>
          </li>
        ))}
      </ol>
      {rows?.length === 0 && <p className="py-8 text-center text-ink-2">لا توجد بيانات بعد</p>}
    </section>
  );
}

function ago(iso: string) {
  const minutes = Math.floor((Date.now() - Date.parse(iso)) / 60_000);
  if (minutes < 1) return "الآن";
  if (minutes < 60) return `قبل ${minutes} د`;
  if (minutes < 24 * 60) return `قبل ${Math.floor(minutes / 60)} س`;
  return zoned(iso).date.slice(0, 5);
}

/** New checks slide in at the top as they are sent. */
function Recent({ rows }: { rows?: Stats["recent"] }) {
  return (
    <section className="glass p-5 sm:p-6">
      <h2 className="section-title">آخر التشييكات</h2>
      <p lang="en" className="en mb-2 text-[14px] text-ink-2">
        Recent activity
      </p>
      {!rows && <div className="skeleton h-80" />}
      <ul aria-live="off">
        <AnimatePresence initial={false} mode="popLayout">
          {rows?.map((r) => (
            <motion.li
              key={r.id}
              layout="position"
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={{ duration: 0.4, ease: EASE }}
              className="flex items-center gap-3.5 border-t border-line py-3 first:border-t-0"
            >
              <span className={cx("petal-shape grid h-11 w-11 shrink-0 place-items-center lens [--r:18px] [--tight:6px]", r.flagged ? "text-danger" : "text-blue")}>
                <Icon name={r.icon} className="h-5 w-5" strokeWidth={1.8} />
              </span>
              <div className="min-w-0 flex-1 leading-snug">
                <p className="truncate text-[15.5px] font-semibold">
                  <bdi>{r.employee_name}</bdi>
                </p>
                <p className="truncate text-[13.5px] text-ink-2">
                  <bdi lang="en">{r.checklist}</bdi>
                </p>
              </div>
              <p className="shrink-0 text-end text-[13.5px] leading-snug text-ink-2">
                {ago(r.submitted_at)}
                {r.flagged && <span className="block font-bold text-danger">ملاحظة</span>}
              </p>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {rows?.length === 0 && <p className="py-8 text-center text-ink-2">لا توجد تشييكات بعد، وستظهر هنا مباشرة</p>}
    </section>
  );
}
