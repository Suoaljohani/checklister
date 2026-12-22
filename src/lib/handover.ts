import type { Handover, HandoverRole, ShiftCode } from "./types";
import { addDays, hospitalClock } from "./shifts";

/*
 * Shift endorsement: the nurse finishing and the nurse starting each hold their own random code,
 * tell it to each other, and type the other's code on their own phone.
 *
 * Each nurse has one row and only ever writes to that row (peer_id = whose code I typed). The
 * endorsement is complete when the two rows point at each other, so there is no shared "done" flag
 * that two phones could race on, and neither nurse can complete it alone.
 */

export const CODE_MINUTES = 10;
/** An unfinished endorsement is dropped after this long. */
export const LIVE_MINUTES = 60;
export const MAX_WRONG = 8;
const WRONG_WINDOW_MINUTES = 15;

const ago = (iso: string, now: Date) => (now.getTime() - new Date(iso).getTime()) / 60_000;

export const other = (r: HandoverRole): HandoverRole => (r === "out" ? "in" : "out");

const peerOf = (rows: Handover[], h: Handover) => (h.peer_id ? rows.find((x) => x.id === h.peer_id) : undefined);

/** The other nurse, once both have typed each other's code. */
export function partner(rows: Handover[], h: Handover): Handover | null {
  const p = peerOf(rows, h);
  return p && p.peer_id === h.id && !p.cancelled && !h.cancelled ? p : null;
}

/** The person's current endorsement: their newest, unless it was cancelled or abandoned. */
export function current(rows: Handover[], employeeId: string, now: Date): Handover | null {
  const mine = rows
    .filter((h) => h.employee_id === employeeId)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  const h = mine[0];
  return h && !h.cancelled && ago(h.created_at, now) < LIVE_MINUTES ? h : null;
}

/** Someone who already typed this person's code. */
function claimant(rows: Handover[], h: Handover) {
  return rows.find((x) => x.peer_id === h.id && !x.cancelled) ?? null;
}

/** updated_at is the time of the last wrong code. */
export function tooManyWrong(rows: Handover[], employeeId: string, now: Date) {
  const n = rows.filter((h) => h.employee_id === employeeId && ago(h.updated_at, now) < WRONG_WINDOW_MINUTES).reduce((s, h) => s + h.attempts, 0);
  return n >= MAX_WRONG;
}

export type HandoverError = { error: string; error_ar: string; wrong?: boolean };

/** Whose code was typed, or why it can't be accepted. */
export function matchCode(rows: Handover[], me: Handover, code: string, now: Date): { peer: Handover } | HandoverError {
  if (code === me.code) return { error: "That is your own code. Type the other nurse's code.", error_ar: "هذا رمزك أنت. اكتب رمز الزميل." };
  const hits = rows.filter((h) => h.code === code && !h.cancelled && h.employee_id !== me.employee_id && new Date(h.expires_at) > now);
  if (hits.length !== 1) return { error: "Wrong or expired code", error_ar: "الرمز غير صحيح أو انتهت صلاحيته", wrong: true };
  const p = hits[0];
  if (p.role === me.role)
    return {
      error: `You both chose "${me.role === "out" ? "finishing" : "starting"}". One of you must cancel and choose the other.`,
      error_ar: `كلاكما اختار «${me.role === "out" ? "أسلّم" : "أستلم"}». على أحدكما الإلغاء واختيار الآخر.`,
    };
  if (p.department_id !== me.department_id)
    return { error: `${p.employee_name} opened it from ${p.department_name}. Open it from the same place.`, error_ar: `${p.employee_name} فتحه من ${p.department_name}. افتحاه من نفس المكان.` };
  const mineBy = claimant(rows, me);
  const theirsBy = claimant(rows, p);
  if ((p.peer_id && p.peer_id !== me.id) || (mineBy && mineBy.id !== p.id) || (theirsBy && theirsBy.id !== me.id))
    return { error: "This endorsement is already with someone else. Cancel and start again.", error_ar: "هذا التسليم مرتبط بشخص آخر. ألغِ وابدأ من جديد." };
  return { peer: p };
}

/** What one nurse's phone may see. The other nurse's code is never included. */
export function viewFor(rows: Handover[], h: Handover) {
  const p = partner(rows, h);
  const typed = peerOf(rows, h);
  const c = claimant(rows, h);
  return {
    id: h.id,
    role: h.role,
    department_id: h.department_id,
    code: p ? "" : h.code,
    expires_at: h.expires_at,
    /** I typed their code. */
    i_confirmed: !!h.peer_id,
    /** They typed my code. */
    they_confirmed: !!c,
    peer_name: (typed ?? c)?.employee_name ?? "",
    peer_cancelled: !p && !!typed?.cancelled,
    completed_at: p ? later(h.peer_at, p.peer_at) : null,
  };
}
export type HandoverView = ReturnType<typeof viewFor>;

const later = (a: string | null, b: string | null) => ((a ?? "") > (b ?? "") ? a : b);

/** Which change of shift a time belongs to: the nearest of 07:00 (N→M), 15:00 (M→A) and 23:00 (A→N), hospital time. */
export function shiftChange(iso: string): { from: ShiftCode; to: ShiftCode; date: string } {
  const { day, minute } = hospitalClock(new Date(iso));
  if (minute < 3 * 60) return { from: "A", to: "N", date: addDays(day, -1) };
  if (minute < 11 * 60) return { from: "N", to: "M", date: day };
  if (minute < 19 * 60) return { from: "M", to: "A", date: day };
  return { from: "A", to: "N", date: day };
}

export type HandoverRecord = {
  id: string;
  department_name: string;
  status: "complete" | "incomplete";
  out_name: string;
  out_no: string;
  in_name: string;
  in_no: string;
  at: string;
  from: ShiftCode;
  to: ShiftCode;
  date: string;
};

/** One line per endorsement for the admin list, newest first. Attempts still in progress are left out. */
export function records(rows: Handover[], now: Date): HandoverRecord[] {
  const out: HandoverRecord[] = [];
  for (const h of rows) {
    const p = partner(rows, h);
    if (p && h.role !== "out") continue; // the pair is listed once, from the finishing nurse's row
    if (!p && (h.cancelled || ago(h.created_at, now) < LIVE_MINUTES)) continue;
    const o = h.role === "out" ? h : null;
    const i = h.role === "in" ? h : p;
    const at = p ? later(h.peer_at, p.peer_at)! : h.created_at;
    out.push({
      id: h.id,
      department_name: h.department_name,
      status: p ? "complete" : "incomplete",
      out_name: o?.employee_name ?? "",
      out_no: o?.employee_no ?? "",
      in_name: i?.employee_name ?? "",
      in_no: i?.employee_no ?? "",
      at,
      ...shiftChange(at),
    });
  }
  return out.sort((a, b) => (a.at < b.at ? 1 : -1));
}
