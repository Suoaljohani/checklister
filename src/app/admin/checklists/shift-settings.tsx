"use client";

import { AnimatePresence, motion } from "motion/react";
import { Bi } from "@/components/bi";
import { EASE } from "@/components/motion";
import { DEFAULT_SHIFTS, frequencyLabel, SHIFT_CODES, SHIFT_NAMES } from "@/lib/shifts";
import { requiredDays } from "@/lib/slots";
import type { ShiftCode, ShiftWindow } from "@/lib/types";
import { MultiPick } from "../pickers";
import { Group, Toggle } from "../ui";
import type { Draft } from "./draft";

const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"].map((label, value) => ({ value, label }));
const EVERY_DAY = DAYS.map((d) => d.value);

/** Which shifts must be checked, when each one is open, and on which days. */
export function ShiftSettings({ d, onChange }: { d: Draft; onChange: (patch: Partial<Draft>) => void }) {
  const windows = d.shifts ?? [];
  const on = windows.length > 0;

  function setWindow(code: ShiftCode, next: ShiftWindow | null) {
    const shifts = SHIFT_CODES.flatMap((c) => (c === code ? (next ?? []) : windows.filter((w) => w.code === c)));
    onChange({ shifts: shifts.length ? shifts : null });
  }

  return (
    <div className="cell bg-white/70 px-4 py-3">
      <Toggle
        ar="التشييك حسب الشفتات"
        en="Check by shifts"
        hint="يُقبل التشييك داخل وقت الشفت فقط، مرة واحدة لكل شفت. بدونها يُقبل في أي وقت."
        checked={on}
        onChange={(yes) => onChange({ shifts: yes ? DEFAULT_SHIFTS.map((w) => ({ ...w })) : null })}
      />
      <AnimatePresence initial={false}>
        {on && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: EASE }}
            className="-mx-2 overflow-hidden px-2"
          >
            <ul className="mt-3">
              {SHIFT_CODES.map((code) => (
                <ShiftRow key={code} code={code} window={windows.find((w) => w.code === code)} onChange={(w) => setWindow(code, w)} />
              ))}
            </ul>
            <p className="hint mt-2">
              {frequencyLabel(windows.length).ar}، بتوقيت السعودية. نافذة الليل تقدر تتعدى منتصف الليل، والتشييك بعده يُحسب لليلة السابقة.
            </p>
            <Group
              ar="أيام التشييك المطلوبة"
              en="Required days"
              hint="الشفت الذي لا يُشيَّك في هذه الأيام يظهر N/C بالأحمر في الملف. إذا لم تحدد أي يوم فلا يظهر N/C، مثل القوائم الأسبوعية."
              className="mb-2 mt-4"
            >
              <MultiPick className="grid-cols-4 sm:grid-cols-7" options={DAYS} value={requiredDays(d) ?? EVERY_DAY} onChange={(required_days) => onChange({ required_days })} />
            </Group>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ShiftRow({ code, window: w, onChange }: { code: ShiftCode; window?: ShiftWindow; onChange: (w: ShiftWindow | null) => void }) {
  return (
    <li className="grid items-center gap-x-3 gap-y-1 border-t border-line py-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      <Toggle
        ar={
          <>
            <span className="num">{code}</span> {SHIFT_NAMES[code].ar}
          </>
        }
        en={SHIFT_NAMES[code].en}
        checked={!!w}
        onChange={(yes) => onChange(yes ? { ...DEFAULT_SHIFTS.find((x) => x.code === code)! } : null)}
      />
      {w ? (
        <div className="grid grid-cols-2 gap-2">
          <label>
            <span className="hint">يفتح</span>
            <input type="time" className="field sm num" value={w.start} onChange={(e) => onChange({ ...w, start: e.target.value })} />
          </label>
          <label>
            <span className="hint">يقفل{w.end <= w.start && <b className="text-sky"> اليوم التالي</b>}</span>
            <input type="time" className="field sm num" value={w.end} onChange={(e) => onChange({ ...w, end: e.target.value })} />
          </label>
        </div>
      ) : (
        <p className="hint">
          <Bi ar="غير مطلوب" en="Not required" className="justify-start!" />
        </p>
      )}
    </li>
  );
}
