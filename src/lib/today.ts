import { shiftStatuses, shiftsOf } from "./shifts";
import type { Checklist, Submission } from "./types";
import { zoned } from "./utils";

type Rec = Pick<Submission, "submitted_at" | "shift_code" | "shift_date" | "employee_name">;

/** Where one checklist stands right now. `until` is when its open shift closes. */
export function standing(c: Checklist, recs: Rec[], now: Date): { done: boolean; pending: boolean; until?: string } {
  const windows = shiftsOf(c);
  if (!windows) {
    const today = zoned(now).dayKey;
    const done = recs.some((r) => zoned(r.submitted_at).dayKey === today);
    return { done, pending: !done };
  }
  const shifts = shiftStatuses(windows, recs, now);
  const open = shifts.find((s) => s.state === "open");
  return { done: !open && shifts.some((s) => s.state === "done"), pending: !!open, until: open?.end };
}
