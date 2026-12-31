import "server-only";
import { store } from "./store";
import type { CheckNote } from "./types";

/** Admin notes this employee has not confirmed reading yet, for one checklist, oldest first. */
export async function unreadNotes(employeeId: string, checklistId: string): Promise<CheckNote[]> {
  try {
    const all = await store().list("check_notes");
    return all.filter((n) => n.employee_id === employeeId && n.checklist_id === checklistId && !n.read_at).sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
  } catch (e) {
    // Database update 0010 not run yet: notes are off, checking must go on.
    console.error("check_notes", (e as Error).message);
    return [];
  }
}
