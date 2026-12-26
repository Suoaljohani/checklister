import type { Checklist, Employee, Submission } from "./types";
import { zoned } from "./utils";

/** Checks per nurse. "months" and "checklists" are keyed by YYYY-MM (hospital time). */
export type NurseStats = {
  id: string;
  name: string;
  name_ar: string;
  no: string;
  active: boolean;
  total: number;
  last_at: string | null;
  months: Record<string, number>;
  checklists: Record<string, Record<string, number>>;
};

export type Statistics = {
  generated_at: string;
  /** Every month from the first check to now, oldest first. */
  months: string[];
  nurses: NurseStats[];
  /** Names on checks that match no staff account (mostly from before accounts existed). */
  unlinked: NurseStats[];
  checklist_names: Record<string, { en: string; ar: string }>;
};

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

export function monthsBetween(first: string, last: string) {
  const out: string[] = [];
  let [y, m] = first.split("-").map(Number);
  for (let k = first; k <= last; ) {
    out.push(k);
    if (++m > 12) [y, m] = [y + 1, 1];
    k = `${y}-${String(m).padStart(2, "0")}`;
  }
  return out;
}

/** subs: newest first. */
export function buildStatistics(employees: Employee[], checklists: Checklist[], subs: Submission[], now: Date): Statistics {
  const blank = (id: string, name: string, name_ar: string, no: string, active: boolean): NurseStats => ({
    id, name, name_ar, no, active, total: 0, last_at: null, months: {}, checklists: {},
  });
  const nurses = employees.map((e) => blank(e.id, e.name, e.name_ar ?? "", e.employee_no, e.active));
  const byNo = new Map(nurses.filter((n) => n.no).map((n) => [n.no, n]));

  // By full name, for checks without a known employee number. A name two accounts share links to neither.
  const byName = new Map<string, NurseStats | null>();
  for (const n of nurses)
    for (const k of new Set([norm(n.name), norm(n.name_ar)])) if (k) byName.set(k, byName.has(k) ? null : n);

  const unlinked = new Map<string, NurseStats>();
  let first = zoned(now).dayKey.slice(0, 7);
  const last = first;
  for (const s of subs) {
    const name = norm(s.employee_name);
    let n = byNo.get(s.employee_no) ?? byName.get(name);
    if (!n) {
      const key = `${name}#${s.employee_no}`;
      n = unlinked.get(key) ?? blank(key, s.employee_name, "", s.employee_no, false);
      unlinked.set(key, n);
    }
    const month = zoned(s.submitted_at).dayKey.slice(0, 7);
    if (month < first) first = month;
    n.total++;
    if (!n.last_at || s.submitted_at > n.last_at) n.last_at = s.submitted_at;
    n.months[month] = (n.months[month] ?? 0) + 1;
    const c = (n.checklists[month] ??= {});
    c[s.checklist_id] = (c[s.checklist_id] ?? 0) + 1;
  }
  return {
    generated_at: now.toISOString(),
    months: monthsBetween(first, last),
    nurses: nurses.filter((n) => n.active || n.total > 0),
    unlinked: [...unlinked.values()],
    checklist_names: Object.fromEntries(checklists.map((c) => [c.id, { en: c.title_en, ar: c.title_ar }])),
  };
}
