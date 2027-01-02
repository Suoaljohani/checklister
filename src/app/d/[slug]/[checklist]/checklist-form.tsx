"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCheck, Lock, PenLine, UserRound } from "lucide-react";
import { AdminNotes } from "@/components/admin-notes";
import { Bi } from "@/components/bi";
import { useNow } from "@/components/clock";
import { Drop } from "@/components/drop";
import { Icon } from "@/components/icon";
import { EASE } from "@/components/motion";
import { BACK, PageMotion } from "@/components/page-motion";
import { SignatureSheet } from "@/components/signature-sheet";
import { hasStoredStaff, useStaff } from "@/components/staff";
import { StaffHeader } from "@/components/staff-header";
import { SHIFT_NAMES } from "@/lib/shifts";
import type { Field } from "@/lib/types";
import { cx, shiftOf, zoned } from "@/lib/utils";
import { CheckRow, CountCard, FieldInput, groupFields } from "./fields";
import { LockScreen } from "./lock-screen";
import { shiftBlock } from "./shift-rules";
import { ShiftStrip } from "./shift-strip";
import { Success } from "./success";
import { useChecklist } from "./use-checklist";

/**
 * Next.js keeps a page in memory after it is left. Unsent answers should survive that;
 * a sent form or an opened lock should not, so those start over on the next visit.
 */
export function ChecklistForm() {
  const [visit, setVisit] = useState(0);
  const spent = useRef(false);
  useLayoutEffect(
    () => () => {
      if (!spent.current) return;
      spent.current = false;
      setVisit((n) => n + 1);
    },
    [],
  );
  const spend = useCallback(() => {
    spent.current = true;
  }, []);
  return <Visit key={visit} onSpent={spend} />;
}

function Visit({ onSpent }: { onSpent: () => void }) {
  const { slug, checklist: id } = useParams<{ slug: string; checklist: string }>();
  const { staff, ready, setStaff } = useStaff();
  const now = useNow(5_000);
  const form = useChecklist({ id, slug, staff, signOut: () => setStaff(null) });
  const { data, askToSignIn, done, unlocked } = form;
  const back = `/d/${slug}`;

  useEffect(() => {
    if (ready && !staff && !hasStoredStaff()) askToSignIn();
  }, [ready, staff, askToSignIn]);
  useEffect(() => {
    if (done || unlocked) onSpent();
  }, [done, unlocked, onSpent]);

  const c = data?.checklist;
  const title = c && (c.title_ar.trim() || c.title_en);
  const block = shiftBlock(data?.shift, staff?.allowed_shifts);
  const ticks = c?.fields.filter((f) => f.type === "check") ?? [];
  const unticked = ticks.filter((f) => !f.photo && form.values[f.key] === undefined).length;
  const props = (f: Field) => ({
    f,
    value: form.values[f.key],
    error: form.errors[f.key],
    photo: form.photos[f.key],
    onChange: (v: Parameters<typeof form.answer>[1]) => form.answer(f.key, v),
    onPhoto: (jpeg: string) => form.attach(f.key, jpeg),
  });

  return (
    <PageMotion>
      <div className="mx-auto w-full max-w-2xl px-4 sm:px-6">
        <StaffHeader back={back} title={title} />
        {staff && data && !done && <AdminNotes checklistId={id} slug={slug} refresh={form.noteCheck} />}
        {form.missing ? (
          <NotAvailable back={back} />
        ) : form.locked ? (
          <LockScreen
            id={id}
            locked={form.locked}
            staffName={staff?.name}
            onUnlocked={form.load}
            onSignIn={() => {
              setStaff(null);
              askToSignIn();
            }}
          />
        ) : !c ? (
          <main role="status" aria-label="جارٍ التحميل" className="grid gap-4 pt-2">
            <div className="skeleton h-24" />
            <div className="skeleton h-96" />
          </main>
        ) : (
          <main>
            <div className="flex items-start gap-4 pb-5 pt-2">
              <span className="petal-shape glass grid h-16 w-16 shrink-0 place-items-center text-blue [--r:25px] [--tight:8px]">
                <Icon name={c.icon} className="h-8 w-8" />
              </span>
              <div className="min-w-0">
                <h1 className="text-[clamp(22px,6vw,30px)] font-bold leading-[1.35] [text-wrap:balance]">{title}</h1>
                {c.title_ar.trim() && (
                  <p lang="en" className="en text-[15px] leading-snug text-ink-2">
                    {c.title_en}
                  </p>
                )}
              </div>
            </div>

            <form
              noValidate
              className="grid gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                form.review();
              }}
            >
              <Stamp name={staff?.name} now={now} shift={data.shift ? data.shift.open?.code : now ? shiftOf(now) : undefined} />
              {data.shift && <ShiftStrip statuses={data.shift.statuses} block={block} />}

              <section aria-label="بنود القائمة" className="glass grid gap-5 p-4 sm:p-6">
                {ticks.length >= 3 && (
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[15.5px] text-ink-2">
                      <span className="num font-bold text-ink">{ticks.filter((f) => form.values[f.key] !== undefined).length}</span> من{" "}
                      <span className="num font-bold text-ink">{ticks.length}</span>
                    </p>
                    <button type="button" className="btn btn-ghost btn-sm tap" onClick={form.markAllOk} disabled={!unticked}>
                      <CheckCheck className="h-5 w-5 text-green" /> <Bi ar="الكل موجود" en="Mark all OK" />
                    </button>
                  </div>
                )}
                {groupFields(c.fields).map((g) => {
                  if (g.kind === "checks")
                    return (
                      <ul key={g.fields[0].key} className="-my-2.5 divide-y divide-line">
                        {g.fields.map((f) => (
                          <CheckRow key={f.key} {...props(f)} />
                        ))}
                      </ul>
                    );
                  if (g.kind === "counts")
                    return (
                      <div key={g.fields[0].key} className="-mx-1 grid grid-cols-2 gap-2.5">
                        {g.fields.map((f) => (
                          <CountCard key={f.key} {...props(f)} />
                        ))}
                      </div>
                    );
                  const f = g.field;
                  return f.type === "heading" ? (
                    <h2 key={f.key} className="section-title flex flex-wrap items-baseline gap-x-2.5 border-b border-line pb-2 text-sky">
                      {f.label_ar.trim() || f.label_en}
                      {f.label_ar.trim() && (
                        <span lang="en" className="en text-[14px]">
                          {f.label_en}
                        </span>
                      )}
                    </h2>
                  ) : (
                    <FieldInput key={f.key} {...props(f)} />
                  );
                })}
                <div>
                  <label htmlFor="note" className="label">
                    <Bi ar="ملاحظة (اختياري)" en="Note" />
                  </label>
                  <textarea id="note" rows={2} dir="auto" className="field resize-none" value={form.note} onChange={(e) => form.setNote(e.target.value)} />
                </div>
                {c.range_note && (
                  <p dir="auto" className="text-[14px] leading-relaxed text-ink-2">
                    {c.range_note}
                  </p>
                )}
              </section>

              <SendBar remaining={form.remaining} progress={form.progress} failure={form.failure} block={block?.short} />
            </form>
          </main>
        )}

        <SignatureSheet open={form.signing} busy={form.busy} name={staff?.name ?? ""} onClose={form.closeSignature} onConfirm={form.submit} />
        <AnimatePresence>{done && data && <Success {...done} checklist={data.checklist} department={data.department} values={form.values} />}</AnimatePresence>
      </div>
    </PageMotion>
  );
}

/** What the system records by itself: who, when and which shift. */
function Stamp({ name, now, shift }: { name?: string; now: Date | null; shift?: keyof typeof SHIFT_NAMES }) {
  const z = now ? zoned(now) : null;
  return (
    <div className="glass flex items-center gap-3 px-4 py-3">
      <UserRound className="h-6 w-6 shrink-0 text-blue" strokeWidth={1.8} aria-hidden />
      <p className="min-w-0 flex-1 leading-snug">
        <bdi className="block truncate text-[16px] font-bold">{name ?? "…"}</bdi>
        <span className="block text-[14px] text-ink-2">
          {z ? (
            <>
              {z.dayAr} <span className="num">{z.date}</span>
            </>
          ) : (
            "…"
          )}
        </span>
      </p>
      <p className="shrink-0 text-end leading-tight">
        <span className="num block text-[22px] font-bold">{z?.clock ?? "--:--"}</span>
        {shift && <span className="block text-[14px] text-ink-2">شفت {SHIFT_NAMES[shift].ar}</span>}
      </p>
    </div>
  );
}

/** Stays under the thumb: how much is left, and the way to sign and send. */
function SendBar({ remaining, progress, failure, block }: { remaining: Field[]; progress: number; failure: string; block?: string }) {
  const left = remaining.length;
  return (
    <div className="glass glass-live sticky bottom-(--safe-b) z-20 p-2.5 [--r:34px] [--tight:10px]">
      <AnimatePresence initial={false}>
        {failure && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: EASE }}
            className="px-3 pb-2.5 pt-1 text-[14.5px] font-semibold leading-snug text-danger"
          >
            {failure}
          </motion.p>
        )}
      </AnimatePresence>
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 ps-2">
          <Drop value={progress} size={26} />
          <p className="min-w-0 text-[14.5px] font-semibold leading-tight" aria-live="polite">
            {left === 0 ? (
              "جاهزة للتوقيع"
            ) : left === 1 ? (
              <span className="line-clamp-2">
                باقي <bdi>{remaining[0].label_ar.trim() || remaining[0].label_en}</bdi>
              </span>
            ) : (
              <>
                باقي <span className="num text-[17px] font-bold text-sky">{left}</span>
              </>
            )}
          </p>
        </div>
        <button className={cx("btn tap min-h-[54px] px-5", block ? "btn-ghost" : "btn-primary")} disabled={!!block}>
          {block ? <Lock className="h-5 w-5" /> : <PenLine className="h-5 w-5" />}
          {block ?? <Bi ar="وقّع وأرسل" en="Sign & submit" />}
        </button>
      </div>
    </div>
  );
}

function NotAvailable({ back }: { back: string }) {
  return (
    <main className="glass mx-auto mt-10 max-w-md p-7">
      <h1 className="text-[22px] font-bold">هذه القائمة غير متاحة</h1>
      <p lang="en" className="en text-ink-2">
        This checklist isn’t available
      </p>
      <p className="mt-3 text-ink-2">قد تكون الإدارة أوقفتها، أو انقطع الاتصال.</p>
      <Link href={back} transitionTypes={BACK} className="btn btn-primary tap mt-5 w-full">
        العودة للقوائم
      </Link>
    </main>
  );
}
