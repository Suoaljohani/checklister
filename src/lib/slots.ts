import { addDays, hospitalClock, openShift, SHIFT_CODES, shiftsOf } from "./shifts";
import type { Checklist, Employee, ShiftCode, ShiftWindow, Submission } from "./types";
import { monthRange, shiftOf, zoned } from "./utils";

/*
 * Missed checks (N/C) for shift-controlled checklists.
 * A "slot" is one required check: an operating date and a shift. It is missed when its window has
 * closed and nobody checked. Counting starts at the checklist's first ever record.
 */

type Slot = { code: ShiftCode; date: string; start: number; end: number };
type Rec = Pick<Submission, "submitted_at" | "shift_code" | "shift_date">;

const key = (s: { code: string; date: string }) => `${s.date}|${s.code}`;
const at = (date: string, time: string) => Date.parse(`${date}T${time}:00+03:00`);

/** Weekdays (0 = Sunday) on which every shift must be checked. Null = every day, [] = never marked N/C. */
export function requiredDays(c: Pick<Checklist, "required_days" | "title_en">): number[] | null {
  // Before database update 0010 the column does not exist: don't mark weekly sheets daily.
  if (c.required_days === undefined) return /weekly/i.test(c.title_en) ? [] : null;
  return c.required_days;
}

/** The working shift a moment belongs to: 01:00 is the previous date's night. */
function workShift(iso: string) {
  const { day, minute } = hospitalClock(new Date(iso));
  const code = shiftOf(iso) as ShiftCode;
  return { code, date: code === "N" && minute < 7 * 60 ? addDays(day, -1) : day };
}

/** The slot a record fills. Records from before shift control was switched on are placed by their time. */
export function recordSlot(windows: ShiftWindow[], r: Rec): { code: ShiftCode; date: string } {
  if (r.shift_code && r.shift_date) return { code: r.shift_code, date: r.shift_date };
  const open = openShift(windows, new Date(r.submitted_at));
  if (open) return { code: open.window.code, date: open.date };
  const w = workShift(r.submitted_at);
  if (windows.some((x) => x.code === w.code)) return w;
  // Not a shift of this checklist: count it for the shift before it (else the first one).
  const before = windows.filter((x) => SHIFT_CODES.indexOf(x.code) < SHIFT_CODES.indexOf(w.code)).at(-1);
  return { code: (before ?? windows[0]).code, date: w.date };
}

/** Required checks from first to last (dates, inclusive) whose window has closed. */
function closedSlots(c: Checklist, windows: ShiftWindow[], first: string, last: string, now: Date): Slot[] {
  const days = requiredDays(c);
  const out: Slot[] = [];
  for (let date = first; date <= last; date = addDays(date, 1)) {
    if (days && !days.includes(new Date(`${date}T12:00:00Z`).getUTCDay())) continue;
    for (const w of windows) {
      const start = at(date, w.start);
      const end = at(w.end <= w.start ? addDays(date, 1) : date, w.end);
      if (end <= now.getTime()) out.push({ code: w.code, date, start, end });
    }
  }
  return out;
}

/** Month (YYYY-MM) a record is printed under: a 01:00 night check on the 1st belongs to the month before. */
export const recordMonth = (r: Rec) => (r.shift_date ?? zoned(r.submitted_at).dayKey).slice(0, 7);

/** What to load for a month's report: a night shift of the last day may be checked the next morning. */
export function reportRange(month: string) {
  const r = monthRange(month);
  return { from: r.from, to: new Date(Date.parse(r.to) + 12 * 3600e3).toISOString() };
}

/**
 * A month's records, oldest first, with an N/C row for every missed check.
 * loaded: records of reportRange(month). earlier: the checklist has records from before the month.
 */
export function withMissed(c: Checklist, loaded: Submission[], month: string, earlier: boolean, now: Date): Submission[] {
  const rows = loaded.filter((r) => recordMonth(r) === month);
  const windows = shiftsOf(c);
  const missed: Submission[] = [];
  if (windows && c.active) {
    const filled = new Set(loaded.map((r) => key(recordSlot(windows, r))));
    const from = `${month}-01`;
    const starts = rows.map((r) => recordSlot(windows, r).date).sort();
    const first = earlier ? from : starts[0] && (starts[0] > from ? starts[0] : from);
    const last = `${month}-${String(monthRange(month).days).padStart(2, "0")}`;
    if (first)
      for (const s of closedSlots(c, windows, first, last, now))
        if (!filled.has(key(s)))
          missed.push({
            id: `nc-${key(s)}`,
            missed: true,
            checklist_id: c.id,
            department_id: c.department_id,
            employee_name: "",
            employee_no: "",
            submitted_at: new Date(s.start).toISOString(),
            shift_code: s.code,
            shift_date: s.date,
            values: {},
            signature: "",
            flagged: false,
            note: "",
          });
  }
  return [...rows, ...missed].sort((a, b) => (a.submitted_at < b.submitted_at ? -1 : 1));
}

/* ---------------- One employee's account ---------------- */

export type EmployeeAccount = {
  employee_id: string;
  month: string;
  months: string[];
  /** The admin chose specific checklists for this employee. */
  chosen: boolean;
  rows: {
    id: string;
    title_en: string;
    title_ar: string;
    /** Checks made by this employee. */
    done: number;
    /** Shifts the employee worked where nobody did this check. Null = not a shift checklist. */
    missed: { date: string; code: ShiftCode }[] | null;
  }[];
};

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/**
 * Checks done and missed by one employee. There is no duty roster, so the employee counts as working a
 * shift when they submitted any checklist in it. A shift a colleague checked is not held against them.
 * month: YYYY-MM or "all".
 */
export function employeeAccount(e: Employee, checklists: Checklist[], subs: Submission[], month: string, months: string[], now: Date): EmployeeAccount {
  const names = [norm(e.name), norm(e.name_ar ?? "")].filter(Boolean);
  const mine = subs.filter((s) => (s.employee_no ? s.employee_no === e.employee_no : names.includes(norm(s.employee_name))));
  const worked = new Set(mine.map((s) => key(workShift(s.submitted_at))));
  const times = mine.map((s) => Date.parse(s.submitted_at));
  const today = hospitalClock(now).day;
  const chosen = !!e.tracked_checklists?.length;
  const inMonth = (m: string) => month === "all" || m === month;

  const rows = checklists
    .filter((c) => (chosen ? e.tracked_checklists!.includes(c.id) : c.active))
    .map((c) => {
      const all = subs.filter((s) => s.checklist_id === c.id);
      const windows = shiftsOf(c);
      let missed: { date: string; code: ShiftCode }[] | null = null;
      if (windows && c.active && requiredDays(c)?.length !== 0) {
        const slots = all.map((s) => recordSlot(windows, s));
        const filled = new Set(slots.map(key));
        const first = slots.map((s) => s.date).sort()[0];
        missed = first
          ? closedSlots(c, windows, first, today, now)
              .filter((s) => inMonth(s.date.slice(0, 7)) && !filled.has(key(s)) && (worked.has(key(s)) || times.some((t) => t >= s.start && t < s.end)))
              .map(({ date, code }) => ({ date, code }))
          : [];
      }
      return { id: c.id, title_en: c.title_en, title_ar: c.title_ar, done: mine.filter((s) => s.checklist_id === c.id && inMonth(recordMonth(s))).length, missed };
    })
    .filter((r) => chosen || r.done > 0 || (r.missed?.length ?? 0) > 0);
  return { employee_id: e.id, month, months, chosen, rows };
}
