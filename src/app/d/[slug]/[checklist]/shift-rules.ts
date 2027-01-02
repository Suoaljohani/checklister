import { SHIFT_NAMES, type ShiftStatus } from "@/lib/shifts";
import type { Checklist, Department, ShiftCode, ShiftWindow } from "@/lib/types";
import { zoned } from "@/lib/utils";

export type ShiftInfo = { statuses: ShiftStatus[]; open: { code: ShiftCode; date: string } | null; next: ShiftWindow | null };
export type FormData = { checklist: Checklist; department: Department; shift?: ShiftInfo | null };
export type Block = { short: string; ar: string; en: string };

/** Why this checklist can't be submitted right now, or null. The server checks the same rules again. */
export function shiftBlock(shift: ShiftInfo | null | undefined, allowed: ShiftCode[] | null | undefined): Block | null {
  if (!shift) return null;
  if (!shift.open) {
    const nx = shift.next;
    return {
      short: "خارج وقت التشييك",
      ar: nx ? `خارج وقت التشييك. الموعد التالي: ${SHIFT_NAMES[nx.code].ar} الساعة ${nx.start}` : "خارج وقت التشييك",
      en: nx ? `Outside check time. Next: ${SHIFT_NAMES[nx.code].en} at ${nx.start}` : "Outside check time",
    };
  }
  const current = shift.statuses.find((x) => x.code === shift.open!.code);
  if (current?.state === "done") {
    const at = current.at ? zoned(current.at).clock : "";
    return {
      short: "تم تشييك هذا الشفت",
      ar: `تم التشييك بواسطة ${current.by ?? "موظف آخر"} الساعة ${at}`,
      en: `Checked by ${current.by ?? "another nurse"} at ${at}`,
    };
  }
  if (allowed && !allowed.includes(shift.open.code))
    return { short: "شفت غير مسموح", ar: "هذا الشفت غير مسموح لحسابك", en: "This shift is not allowed for your account" };
  return null;
}
