"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ChevronLeft, TriangleAlert } from "lucide-react";
import { HandoverLink } from "@/components/handover-link";
import { BACK } from "@/components/page-motion";
import { EASE } from "@/components/motion";
import { PETALS } from "@/components/star/layers";
import { Sculpture } from "@/components/star/sculpture";
import { DEPARTMENTS_URL, fullName, progress, type Departments } from "@/lib/departments";
import type { Checklist, Department, FieldValue } from "@/lib/types";
import { cx, formatValue, isOutOfRange, zoned } from "@/lib/utils";
import { remembered, useLive } from "@/lib/use-live";

/** The reward for a finished check: the department's petal fills up in front of you. */
export function Success({
  at,
  flagged,
  checklist,
  department,
  values,
}: {
  at: string;
  flagged: boolean;
  checklist: Checklist;
  department: Department;
  values: Record<string, FieldValue>;
}) {
  const reduce = useReducedMotion();
  // What the star showed before this check, then what it shows now.
  const [before] = useState(() => remembered<Departments>(DEPARTMENTS_URL));
  const { data: live } = useLive<Departments>(DEPARTMENTS_URL);
  const [poured, setPoured] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    const t = setTimeout(() => setPoured(true), 450);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      document.body.style.overflow = overflow;
    };
  }, []);

  const deps = (poured ? live : before)?.departments ?? live?.departments ?? [];
  const index = deps.findIndex((d) => d.id === department.id);
  const now = live?.departments.find((d) => d.id === department.id);
  const next = now?.next && now.next.id !== checklist.id ? now.next : null;
  const z = zoned(at);
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: reduce ? 0 : 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5, ease: EASE, delay },
  });

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="done"
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain"
      style={{ background: "linear-gradient(190deg, #e2fcff, #d3ebfb 46%, #b9d7ee)" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.28 }}
    >
      <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-4 pb-(--safe-b) pt-(--safe-t)">
        <motion.div initial={{ scale: reduce ? 1 : 0.9 }} animate={{ scale: 1 }} transition={{ duration: 0.8, ease: EASE }}>
          <Sculpture levels={deps.map(progress)} active={index >= 0 && index < PETALS.length ? index : undefined} width="300px" className="mx-auto w-[min(70vw,300px)]" />
        </motion.div>

        <motion.div {...rise(0.25)} className="text-center">
          <h1 id="done" ref={heading} tabIndex={-1} className="flex items-center justify-center gap-3 text-[32px] font-bold leading-tight outline-none">
            <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" aria-hidden>
              <circle cx="20" cy="20" r="20" fill="var(--green)" />
              <motion.path
                d="M11.5 20.8l6 6 11-12.6"
                fill="none"
                stroke="#fff"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: reduce ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.42, ease: EASE, delay: 0.55 }}
              />
            </svg>
            تم التشييك
          </h1>
          <p lang="en" className="en text-[16px] text-ink-2" style={{ textAlign: "center" }}>
            Successfully checked
          </p>
          <p className="mt-2 text-[16px] font-semibold leading-snug">{checklist.title_ar.trim() || checklist.title_en}</p>
          <p className="text-[15px] text-ink-2">
            {z.dayAr} <span className="num">{z.date}</span>، الساعة <span className="num">{z.clock}</span>
          </p>
          {now && (
            <p className="mt-1 text-[15px] text-ink-2">
              {fullName(department)}: اكتمل <span className="num font-bold text-sky">{now.done}</span> من <span className="num font-bold text-ink">{now.count}</span>
            </p>
          )}
        </motion.div>

        <motion.div {...rise(0.4)} className="mt-5">
          <Summary checklist={checklist} values={values} />
          {flagged && (
            <p className="cell mt-3 flex gap-3 bg-white/70 p-4 text-[15px] font-semibold leading-snug text-danger">
              <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" />
              <span>
                توجد قراءة خارج المدى أو صنف ناقص. أبلغ مسؤول الشفت.
                <span lang="en" className="en block text-[13px]">
                  Please inform the charge nurse.
                </span>
              </span>
            </p>
          )}
        </motion.div>

        <motion.div {...rise(0.52)} className="mt-5 grid gap-2.5">
          {next && (
            <Link href={`/d/${department.slug}/${next.id}`} replace className="btn btn-primary tap h-auto min-h-14 w-full py-2">
              <span className="min-w-0 truncate">التالي: {next.title_ar || next.title_en}</span>
              <ChevronLeft className="h-5 w-5 shrink-0" />
            </Link>
          )}
          <Link href={`/d/${department.slug}`} transitionTypes={BACK} className={cx("btn tap w-full", next ? "btn-ghost" : "btn-primary")}>
            العودة للقوائم
            <span lang="en" className="en text-[13.5px]">
              Back to checklists
            </span>
          </Link>
          <HandoverLink slug={department.slug} compact />
        </motion.div>
      </div>
    </motion.div>
  );
}

/** What was recorded: ticks as a total, missing items and readings by name. */
function Summary({ checklist, values }: { checklist: Checklist; values: Record<string, FieldValue> }) {
  const checks = checklist.fields.filter((f) => f.type === "check");
  const absent = checks.filter((f) => values[f.key] === false);
  const rest = checklist.fields.filter((f) => f.type !== "check" && f.type !== "heading" && values[f.key] !== undefined && values[f.key] !== null && values[f.key] !== "");
  const tag = "tag min-h-8 bg-white/70 text-[14px]";
  return (
    <ul className="flex flex-wrap justify-center gap-1.5">
      {checks.length > 0 && (
        <li className={cx(tag, "text-green")}>
          موجود{" "}
          <span className="num" dir="ltr">
            {checks.length - absent.length}/{checks.length}
          </span>
        </li>
      )}
      {absent.map((f) => (
        <li key={f.key} className={cx(tag, "text-danger")}>
          ناقص: <bdi>{f.label_ar.trim() || f.label_en}</bdi>
        </li>
      ))}
      {rest.map((f) => (
        <li key={f.key} className={cx(tag, isOutOfRange(f, values[f.key]) && "text-danger")}>
          <bdi>{f.label_ar.trim() || f.label_en}</bdi>
          <bdi className="num font-bold" dir="auto">
            {f.type === "yesno" ? (values[f.key] ? "نعم" : "لا") : formatValue(f, values[f.key])}
          </bdi>
        </li>
      ))}
    </ul>
  );
}
